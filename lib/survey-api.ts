import { getAccessToken } from "./auth-api";
import { getMySubscription } from "./payments-api";
import { getLang } from "./i18n";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// 기본 AI 모델 — 관리자 설정(/api/settings) 조회에 실패했을 때만 쓰는 폴백이다.
// 백엔드 utils/openai_client.DEFAULT_MODEL·api/settings_views._DEFAULTS 와 같은 값을 둔다.
export const DEFAULT_AI_MODEL = "gpt-6.2-sol";
// 가상인구 추출 기본 표본 수 (설정 API 실패 시 폴백 — 평소엔 관리자 대시보드 값을 따름)
export const DEFAULT_SAMPLE_SIZE = 100;
// 조사 실행 기본 지역 (설정 API 실패 시 폴백)
export const DEFAULT_SIDO = "전국";

export interface SurveyQuestion {
  type: string;
  title: string;
  question: string;
  options: string[];
}

export interface DistItem {
  선택지: string;
  응답자수: number;
  "비율(%)": number;
}

export interface SurveyResult {
  문항번호: number;
  제목: string;
  질문: string;
  유형: string;
  응답자수: number;
  분포: DistItem[];
  평균점수: number | null;
  /** 객관식 선택 근거 샘플 — 가상 응답자가 보기를 고르기 전 쓴 이유 (응답자 = "여·40대·성남시" 요약) */
  객관식근거샘플?: { 선택: string; 근거: string; 응답자?: string }[];
}

export interface SurveyReport {
  상세분석: string;
  결과및전략: string;
  // on-demand 상세 분석(POST /detail)으로 채워지는 추가 섹션들 (관리자 7단계와 동일)
  executive_summary?: string;
  segment_analysis?: string;
  pain_points?: string;
  market_competitive?: string;
  strategy?: string;
  limitations?: string;
}

export interface RunResponse {
  job_id: string;
}

export interface StatusResponse {
  status: "running" | "done" | "error";
  /** 백엔드 잡 진행 상황 — 패널 로드(1/4) → AI 응답 생성(2/4) → 결과 집계(3/4) → 인포그래픽(4/4) */
  progress?: { done?: number; total?: number; stage?: string };
  error?: string | null;
}

/** 조사 결과 1슬라이드 요약 (관리자 프론트 InfographicSummary 와 동일 형태) */
export interface InfographicSummary {
  headline: string;
  subheadline?: string;
  kpi_cards: { label: string; value: string; sub?: string }[];
  key_findings: string[];
  next_actions: string[];
  hypothesis_validation?: { hypothesis: string; verdict: string; evidence: string }[];
  target_segments?: { segment: string; insight: string }[];
  risks?: string[];
  opportunities?: string[];
  key_quote?: { text: string; source: string };
  key_quotes?: { text: string; source: string }[];
}

export interface ResultsResponse {
  status: string;
  results?: SurveyResult[];
  report?: SurveyReport;
  infographic?: InfographicSummary;
  n_respondents?: number;
  sido?: string;
  error?: string | null;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (typeof window !== "undefined") {
    const tok = getAccessToken();
    if (tok && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${tok}`);
    }
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API 오류 ${res.status}: ${err}`);
  }
  return res.json() as Promise<T>;
}

/**
 * 설문지 PDF → 문항 추출 (백엔드 /api/survey/questions/from-pdf, multipart 'file').
 * apiFetch 는 Content-Type 을 JSON 으로 박으므로 쓰지 않는다 — FormData 는 브라우저가
 * boundary 를 붙인 Content-Type 을 직접 정해야 한다. 인증 헤더는 같은 방식으로 붙인다.
 */
export async function extractQuestionsFromPdf(file: File): Promise<{ questions: SurveyQuestion[]; page_count?: number }> {
  const fd = new FormData();
  fd.append("file", file);
  const headers = new Headers();
  const tok = typeof window !== "undefined" ? getAccessToken() : null;
  if (tok) headers.set("Authorization", `Bearer ${tok}`);
  const res = await fetch(`${API_BASE}/api/survey/questions/from-pdf`, { method: "POST", body: fd, headers });
  const body = await res.json().catch(() => ({} as Record<string, unknown>));
  if (!res.ok) {
    const msg = typeof body?.error === "string" ? body.error : "";
    throw new Error(msg || `문항 인식 실패 (${res.status})`);
  }
  return body as { questions: SurveyQuestion[]; page_count?: number };
}

// ─── 전역 앱 설정 (관리자가 대시보드에서 지정) ────────────────
// 관리자 페이지에서 저장한 기본 AI 모델/표본 수를 백엔드에서 조회해 따른다.
// 세션당 1회만 호출하고 캐싱 (실패 시 하드코드 기본값으로 폴백).

export interface AppSettings {
  default_ai_model: string;
  analysis_sample_size: number;
  analysis_sido: string;
}

/** 설문 문항 상한 기본값 — 백엔드 설정을 못 읽었거나 값이 없을 때 */
export const DEFAULT_USER_MAX_QUESTIONS = 30;

/**
 * 로그인 사용자의 설문 문항 상한. 관리자 전역 설정(기본 30)을 따르고, 관리자가 등록한
 * 확대 계정이면 시스템 최대치(100). 서버가 null 을 주면 상한 없음. 조회 실패 시 기본값.
 */
export async function getMyQuestionLimit(): Promise<number | null> {
  try {
    const r = await apiFetch<{ max_questions: number | null; unlimited?: boolean }>("/api/settings/question-limit");
    if (r.max_questions === null) return null;
    const n = Number(r.max_questions);
    return Number.isInteger(n) && n >= 1 ? n : DEFAULT_USER_MAX_QUESTIONS;
  } catch {
    return DEFAULT_USER_MAX_QUESTIONS;
  }
}

let _settingsPromise: Promise<AppSettings> | null = null;

export function getAppSettings(): Promise<AppSettings> {
  if (!_settingsPromise) {
    _settingsPromise = apiFetch<AppSettings>("/api/settings").catch(() => ({
      default_ai_model: DEFAULT_AI_MODEL,
      analysis_sample_size: DEFAULT_SAMPLE_SIZE,
      analysis_sido: DEFAULT_SIDO,
    }));
  }
  return _settingsPromise;
}

/**
 * 무료 열람 링크(토큰) 리딤 — 성공 시 현재 로그인 계정에 결제 생략 권한이 부여된다.
 * 실패 시 백엔드 에러 메시지(만료/소진/무효)를 그대로 throw.
 */
/** 쿠폰 종류 — "report"=상세보고서 무료 열람, "pass_30d"=적용일부터 30일간 30일권. */
export type CouponGrant = "report" | "pass_30d";

export function redeemReportToken(
  token: string,
): Promise<{ ok: boolean; exempt: boolean; note?: string; grant?: CouponGrant }> {
  return apiFetch("/api/report-token/redeem", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

/** 비로그인 상태로 무료 열람 링크에 진입했을 때 토큰을 보관하는 localStorage 키. */
export const FREE_REPORT_PASS_KEY = "vpg.free_report.pass";

/**
 * 보관 중인 무료 열람 토큰이 있으면 리딤 시도 (로그인 이후 호출).
 * 성공/이미사용 → 토큰 제거 후 true. 만료·소진·무효 → 토큰 제거 후 false.
 * 네트워크 오류 → 토큰 유지(다음 기회에 재시도) false.
 */
export async function redeemPendingReportToken(): Promise<boolean> {
  return (await redeemPendingReportTokenDetail()) !== null;
}

/** redeemPendingReportToken 과 같되, 성공 시 쿠폰 종류를 돌려준다(실패·토큰 없음 → null).
 * 안내 문구를 쿠폰 종류에 맞춰야 하는 곳(랜딩 쿠폰 배너)에서 쓴다. */
export async function redeemPendingReportTokenDetail(): Promise<{ grant: CouponGrant } | null> {
  let token = "";
  try {
    token = localStorage.getItem(FREE_REPORT_PASS_KEY) || "";
  } catch {
    return null;
  }
  if (!token) return null;
  try {
    const r = await redeemReportToken(token);
    localStorage.removeItem(FREE_REPORT_PASS_KEY);
    return r?.exempt ? { grant: r.grant ?? "report" } : null;
  } catch (e) {
    // 4xx(만료/소진/무효)는 재시도 무의미 → 제거. 그 외(네트워크)는 유지.
    const msg = e instanceof Error ? e.message : "";
    if (/API 오류 4\d\d/.test(msg)) {
      try { localStorage.removeItem(FREE_REPORT_PASS_KEY); } catch { /* noop */ }
    }
    return null;
  }
}

/**
 * 로그인 사용자가 상세보고서 무료 제공(결제 생략) 대상인지 확인.
 * jobId 를 주면 '그 설문에 대해' 무료인지 판정 (계정당 설문 1건 링크는 다른 설문에
 * 이미 썼으면 false). 실패·비로그인 시 false.
 */
export async function getReportExempt(jobId?: string): Promise<boolean> {
  try {
    const qs = jobId ? `?job_id=${encodeURIComponent(jobId)}` : "";
    const r = await apiFetch<{ exempt: boolean }>(`/api/settings/report-exempt${qs}`);
    return Boolean(r?.exempt);
  } catch {
    return false;
  }
}

/**
 * 계정당 설문 1건 무료 권한을 이 설문(jobId)에 확정(claim) — 상세보고서 열람 직전 호출.
 * 무제한 권한이면 no-op 성공. 남은 무료 건이 없으면 throw.
 */
export function claimReportJob(jobId: string): Promise<{ ok: boolean; scope: string }> {
  return apiFetch("/api/report-token/claim", {
    method: "POST",
    body: JSON.stringify({ job_id: jobId }),
  });
}

/** 관리자가 지정한 기본 AI 모델 (실패 시 DEFAULT_AI_MODEL). */
export async function getEffectiveModel(): Promise<string> {
  const s = await getAppSettings();
  return s.default_ai_model || DEFAULT_AI_MODEL;
}

/** 1단계: 가설만 생성 (설문 문항은 만들지 않음 — AI 호출 절약 + 가설 수정 후 재생성 가능) */
export async function generateHypotheses(body: {
  definition: string;
  needs: string;
  trade_type?: string;
  attachments?: { data: string; mime?: string; description?: string }[];
}): Promise<{ hypotheses: string[]; attachment_analysis?: string; design_id?: number | null }> {
  const model = await getEffectiveModel();
  return apiFetch("/api/survey/hypotheses", {
    method: "POST",
    // lang — 영어 화면이면 백엔드가 가설을 영어로 생성한다 (backend utils/lang.py)
    body: JSON.stringify({ ...body, model, lang: getLang() }),
  });
}

/** 2단계: 검토·수정한 가설로 설문 문항 생성 */
export async function generateQuestions(body: {
  hypotheses: string[];
  definition?: string;
  design_id?: number | null;
}): Promise<{ questions: SurveyQuestion[] }> {
  const model = await getEffectiveModel();
  return apiFetch("/api/survey/questions", {
    method: "POST",
    body: JSON.stringify({ ...body, model, lang: getLang() }),
  });
}

/**
 * 가상인구 대상 조사 실행 (8단계 결과).
 * 지역·표본 수·모델은 관리자 대시보드의 전역 설정(analysis_sido / analysis_sample_size /
 * default_ai_model)을 따른다. 즉시 job_id 를 반환하며 getSurveyStatus 로 폴링한다.
 */
export async function runSurvey(body: {
  hypotheses: string[];
  questions: SurveyQuestion[];
  definition?: string;
  needs?: string;
  design_id?: number | null;
  /** 거래방식 — B2B/B2G면 백엔드가 패널에서 비경제활동·미성년(10대 이하)을 하드 제외 */
  trade_type?: string;
  /** 패널 설정 화면에서 고른 시도. 미지정이면 전역 설정을 따른다. */
  sido?: string;
  /** 패널 설정 화면에서 고른 패널 수. 미지정이면 30일권/전역 설정을 따른다. */
  sample_size?: number;
  /**
   * 가상인구 특성 필터(축→라벨→비율%). ⚠️ 이 키를 보내는 순간 백엔드의
   * AI 자동 타겟팅·지역 자동 전환이 꺼진다(survey_design_views.py). 사용자가
   * 실제로 조건을 좁혔을 때만 전달할 것 — 빈 객체면 아래에서 제외한다.
   */
  target_filters?: Record<string, Record<string, number>>;
  /** 조사 실행 전 결제한 주문번호 — 서버가 이 조사에 결제를 묶어 유료 기능을 연다. */
  order_id?: string;
}): Promise<RunResponse> {
  const { sido, sample_size, target_filters, order_id, ...rest } = body;
  const s = await getAppSettings();
  // 30일권 이용자는 전역 설정 대신 이용권 요금제의 표본 수(100명)로 조사한다.
  const sub = await getMySubscription();
  const size = sample_size ?? (sub.active ? sub.sample_size : (s.analysis_sample_size || DEFAULT_SAMPLE_SIZE));
  const narrowed = target_filters && Object.keys(target_filters).length > 0;
  return apiFetch("/api/survey/run", {
    method: "POST",
    body: JSON.stringify({
      ...rest,
      sido: sido || s.analysis_sido || DEFAULT_SIDO,
      // 백엔드 RunRequestSerializer 상한(10000)에 맞춰 클램프
      sample_size: Math.max(1, Math.min(10000, size)),
      model: s.default_ai_model || DEFAULT_AI_MODEL,
      // 조사 언어 — 응답·요약·상세보고서·PDF 가 이 언어로 만들어진다(잡에 저장됨)
      lang: getLang(),
      ...(narrowed ? { target_filters } : {}),
      ...(order_id ? { order_id } : {}),
    }),
  });
}

export function getSurveyStatus(jobId: string): Promise<StatusResponse> {
  return apiFetch(`/api/survey/${jobId}/status`);
}

export function getSurveyResults(jobId: string): Promise<ResultsResponse> {
  return apiFetch(`/api/survey/${jobId}/results`);
}

// ─── 상세 분석 (on-demand) ────────────────────────────────────
// 결제 후 사용자가 상세분석 결과를 볼 때 트리거. POST /detail 로 시작하고
// GET /detail-status 로 폴링하여 report(상세 보고서)를 받는다.

export interface DetailStatusResponse {
  detail_status: "idle" | "running" | "done" | "error";
  detail_progress?: { done?: number; total?: number; stage?: string };
  detail_error?: string | null;
  report?: SurveyReport | null;
}

export function startDetail(jobId: string): Promise<DetailStatusResponse> {
  // 상세보고서 언어는 백엔드가 조사 실행 때 정한 언어를 따른다(lang 은 잡 언어가 없을 때의 보조값)
  return apiFetch(`/api/survey/${jobId}/detail`, { method: "POST", body: JSON.stringify({ lang: getLang() }) });
}

export function getDetailStatus(jobId: string): Promise<DetailStatusResponse> {
  return apiFetch(`/api/survey/${jobId}/detail-status`);
}

// ─── 가상인구 패널에게 질문 (패널 챗) ─────────────────────────
// 완료된 설문의 결과 컨텍스트로 AI가 가상패널 입장에서 자유 질문에 답한다.
export function askPanel(jobId: string, question: string): Promise<{ answer: string }> {
  return apiFetch(`/api/survey/${jobId}/chat`, {
    method: "POST",
    body: JSON.stringify({ question, lang: getLang() }),
  });
}

// ─── 가상인구 패널 심층 인터뷰 (개인 응답자 1:N) ──────────────
// askPanel(집계 요약)과 달리, 설문에 실제 참여한 개인 가상인구가 1인칭으로 답한다.
// 성별×연령 층화로 뽑은 최대 5명이 한 질문에 각자 답변 (FGI 형태). 유료 전용.

export interface InterviewMember {
  id: string;
  name: string;
  /** "여 · 30대 · 서울특별시 강남구" */
  label: string;
  gender: string;
  age: string;
  region: string;
  job: string;
  education: string;
  income: string;
  n_answers: number;
}

export interface InterviewAnswer {
  id: string;
  name: string;
  label: string;
  answer: string;
  ok: boolean;
}

/** 인터뷰 대화 1턴 — 질문 1개 + 패널 각자의 답변 (다음 질문에 맥락으로 되돌려 보낸다) */
export interface InterviewTurn {
  question: string;
  answers: InterviewAnswer[];
}

export function getInterviewPanel(
  jobId: string,
): Promise<{ members: InterviewMember[]; n_respondents: number; sido: string }> {
  return apiFetch(`/api/survey/${jobId}/interview-panel`);
}

export function askInterviewPanel(
  jobId: string,
  question: string,
  history: InterviewTurn[] = [],
  memberIds?: string[],
): Promise<{ question: string; answers: InterviewAnswer[] }> {
  return apiFetch(`/api/survey/${jobId}/interview`, {
    method: "POST",
    body: JSON.stringify({
      question,
      // 각 패널이 자기 앞선 발언만 기억하도록 턴 단위로 되돌려 보낸다 (서버는 무상태)
      history: history.slice(-4),
      lang: getLang(),
      ...(memberIds && memberIds.length ? { member_ids: memberIds } : {}),
    }),
  });
}

// ─── 파일 다운로드 (Blob, Bearer 첨부) ────────────────────────

async function apiBlob(path: string): Promise<Blob> {
  const headers = new Headers();
  if (typeof window !== "undefined") {
    const tok = getAccessToken();
    if (tok) headers.set("Authorization", `Bearer ${tok}`);
  }
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`다운로드 오류 ${res.status}: ${t}`);
  }
  return res.blob();
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, "");
}

/** 가설 및 설문 문항 (설계서 PDF) */
export async function downloadDesignPdf(jobId: string): Promise<void> {
  saveBlob(await apiBlob(`/api/survey/${jobId}/design.pdf`), `${getLang() === "en" ? "Socialtwin_Hypotheses_Questions" : "가설_설문문항"}_${stamp()}.pdf`);
}

/** 요약보고서 (설계서 + 조사결과 요약 PDF) */
export async function downloadSummaryPdf(jobId: string): Promise<void> {
  saveBlob(await apiBlob(`/api/survey/${jobId}/summary.pdf`), `${getLang() === "en" ? "Socialtwin_Summary_Report" : "요약보고서"}_${stamp()}.pdf`);
}

// ─── 리뷰 이벤트 설문 응답 ────────────────────────────────────
export interface ReviewSubmitPayload {
  survey_key: "service_review" | "report_quality";
  job_id?: string | null;
  answers: Record<string, unknown>;
  /**
   * 제출 출처. 공개 설문 링크(/feedback)에서 온 응답은 "public_link".
   * 백엔드는 이 값이 "public_link"일 때 로그인 요구·아이디당 1회 제한을 건너뛰고
   * 비로그인 저장을 허용해야 합니다(user_email NULL 가능). 기존 체험후기
   * 다이얼로그는 이 필드를 보내지 않으므로 로그인 필수 동작이 그대로 유지됩니다.
   */
  source?: "public_link";
}

/** 리뷰 설문 응답 저장 */
export function submitReviewResponse(payload: ReviewSubmitPayload): Promise<{ ok: boolean; id?: number }> {
  return apiFetch("/api/survey/review", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface ReviewResponseRow {
  id: number;
  created_at: string;
  user_email?: string | null;
  job_id?: string | null;
  survey_key: string;
  answers: Record<string, unknown>;
}

/** (관리자) 리뷰 설문 응답 전체 조회 */
export function listReviewResponses(): Promise<{ responses: ReviewResponseRow[] }> {
  return apiFetch("/api/survey/review");
}

/** 현재 사용자의 체험후기(설문1) 작성 여부 — 아이디당 1회 제한 UX용 */
export function getMyReviewStatus(): Promise<{ submitted: boolean; exempt: boolean; email: string | null }> {
  return apiFetch("/api/survey/review/me");
}

/** (관리자) 리뷰 설문 응답 CSV 다운로드 */
export async function downloadReviewCsv(): Promise<void> {
  saveBlob(await apiBlob(`/api/survey/review.csv`), `리뷰설문응답_${stamp()}.csv`);
}

/** 가상인구 Raw Data (CSV) */
export async function downloadRawCsv(jobId: string): Promise<void> {
  saveBlob(await apiBlob(`/api/survey/${jobId}/raw-csv`), `${getLang() === "en" ? "Socialtwin_RawData" : "가상인구_RawData"}_${stamp()}.csv`);
}

/** 상세보고서 (전체 보고서 PDF) */
export async function downloadReportPdf(jobId: string): Promise<void> {
  saveBlob(await apiBlob(`/api/survey/${jobId}/report.pdf`), `${getLang() === "en" ? "Socialtwin_Detailed_Report" : "상세보고서"}_${stamp()}.pdf`);
}

export interface DesignHistoryItem {
  id: number;
  created_at: string;
  updated_at?: string;
  user_id?: string | null;
  user_email?: string | null;
  job_id?: string | null;
  model?: string | null;
  sido?: string | null;
  sample_size?: number | null;
  n_respondents?: number | null;
  // 백엔드 status: "hypotheses" | "questions" | "running" | "completed" | "error"
  status: string;
  trade_type?: string | null;
  definition?: string | null;
  needs?: string | null;
  hypotheses?: string[] | null;
}

export function getMyDesigns(): Promise<{ designs: DesignHistoryItem[] }> {
  return apiFetch("/api/survey/my-designs");
}

/** /design ?design=<id> 로드용 — 단건 전체(questions 포함). */
export interface DesignFull extends DesignHistoryItem {
  questions?: SurveyQuestion[] | null;
}

export function getMyDesign(id: number): Promise<{ design: DesignFull }> {
  return apiFetch(`/api/survey/my-designs/${id}`);
}

/** 내 분석 히스토리에서 설계 1건 삭제 (본인 것만 — 서버가 소유권을 검사한다). */
export function deleteMyDesign(id: number): Promise<{ ok: boolean }> {
  return apiFetch(`/api/survey/my-designs/${id}`, { method: "DELETE" });
}

/**
 * 비로그인으로 만든 설계기록(user_email NULL)을 현재 로그인 사용자에게 귀속.
 * 체험후기→회원가입 흐름에서 가입 직후 호출. 멱등(already)·충돌(conflict) 모두
 * 백엔드가 처리하므로 실패해도 흐름을 막지 않도록 호출부에서 try/catch 권장.
 */
export function claimDesign(id: number): Promise<{ ok: boolean; result: string; error?: string }> {
  return apiFetch(`/api/survey/my-designs/${id}/claim`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

// ─── 설문 설계 임시저장 (drafts) ─────────────────────────────

export interface SurveyDraft {
  id: number;
  created_at: string;
  updated_at: string;
  user_id?: string | null;
  user_email: string;
  title?: string | null;
  step: string; // "input" | "hyp_review" | "survey_review" | "result" ...
  input_data: Record<string, unknown>;
  hypotheses: string[];
  selected_hypotheses: number[];
  questions: SurveyQuestion[];
}

export type SurveyDraftPatch = Partial<Omit<SurveyDraft, "id" | "created_at" | "updated_at" | "user_id" | "user_email">>;

export function listDrafts(): Promise<{ drafts: SurveyDraft[]; count: number }> {
  return apiFetch("/api/survey/drafts");
}

export function createDraft(data: SurveyDraftPatch): Promise<{ draft: SurveyDraft }> {
  return apiFetch("/api/survey/drafts", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getDraft(id: number): Promise<{ draft: SurveyDraft }> {
  return apiFetch(`/api/survey/drafts/${id}`);
}

export function updateDraft(id: number, patch: SurveyDraftPatch): Promise<{ draft: SurveyDraft }> {
  return apiFetch(`/api/survey/drafts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteDraft(id: number): Promise<{ ok: boolean }> {
  return apiFetch(`/api/survey/drafts/${id}`, { method: "DELETE" });
}
