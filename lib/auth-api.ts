/**
 * Django 백엔드 인증 클라이언트.
 * - 백엔드 베이스 URL: NEXT_PUBLIC_API_URL (기본 http://localhost:8000)
 * - dj-rest-auth + django-allauth 기반
 * - JWT (access/refresh)를 localStorage에 저장
 */

import { getLang } from "@/lib/i18n";
import { trackEvent } from "./analytics";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const ACCESS_KEY = "vpg.auth.access";
const REFRESH_KEY = "vpg.auth.refresh";
const USER_KEY = "vpg.auth.user";

// ───────────────────── 토큰 저장소 ─────────────────────

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
}
export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
}
export function setAuthTokens(access: string | null, refresh?: string | null): void {
  if (typeof window === "undefined") return;
  if (access) localStorage.setItem(ACCESS_KEY, access);
  else localStorage.removeItem(ACCESS_KEY);
  if (refresh !== undefined) {
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    else localStorage.removeItem(REFRESH_KEY);
  }
  // 같은 탭의 SessionGuard 등이 토큰 변경을 즉시 알 수 있게 알림.
  // (브라우저는 같은 탭 내 localStorage 변경에 storage 이벤트를 발생시키지 않음.)
  window.dispatchEvent(new Event("vpg-auth-changed"));
}

/**
 * JWT의 payload를 base64 디코드해 exp(만료 시각, epoch seconds)를 추출.
 * 서명 검증은 하지 않음 — 클라이언트 타이머 표시용일 뿐, 실 인증은 백엔드가 수행.
 */
export function parseJwtExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString();
    const payload = JSON.parse(json);
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}
export function setCachedUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("vpg-auth-changed"));
}
export function getCachedUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}
export function clearAuth(): void {
  setAuthTokens(null, null);
  setCachedUser(null);
}

// ───────────────────── 타입 ─────────────────────

export interface AuthUser {
  pk?: number;
  id?: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  /** 성별: "M" | "F" | "O" | "" (미설정) */
  gender?: string;
  /** 연령 — 정수 0~120 또는 null */
  age?: number | null;
  /** 소속 (회사·기관·학교) */
  organization?: string;
  /** 직급/직책 */
  position?: string;
  /** 연락처 */
  phone?: string;
  is_active?: boolean;
  /** 비밀번호가 있는 계정인지 — 소셜 로그인 전용 계정은 false (탈퇴 확인 방식이 다름) */
  has_password?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
  /** 서버에서 판정한 Atlas 전용 이용 권한. 관리자 권한과 별개. */
  can_access_atlas?: boolean;
  date_joined?: string | null;
  last_login?: string | null;
}

export interface LoginResponse {
  access?: string;
  refresh?: string;
  access_token?: string;
  refresh_token?: string;
  user?: AuthUser;
  key?: string; // 토큰 인증 호환
}

// ───────────────────── 내부 HTTP ─────────────────────

async function request<T>(
  path: string,
  init: RequestInit = {},
  opts: { auth?: boolean } = {},
): Promise<T> {
  const { auth = true } = opts;
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body && typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const tok = getAccessToken();
    if (tok && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${tok}`);
    }
  }
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...init,
    headers,
  });
  // 응답 본문은 스트림이라 한 번만 읽을 수 있음 — 텍스트로 먼저 받아두고
  // 필요 시 JSON 파싱을 시도합니다 ("body stream already read" 회피).
  const text = await res.text();

  if (!res.ok) {
    let detail = text;
    try {
      const data = JSON.parse(text);
      detail = typeof data === "string" ? data : JSON.stringify(data);
    } catch {
      // not JSON — 원문 텍스트 그대로 사용
    }
    throw new ApiError(res.status, detail);
  }

  // 204 No Content 또는 비-JSON 응답
  const ct = res.headers.get("Content-Type") || "";
  if (!text) return undefined as T;
  if (!ct.includes("application/json")) {
    return text as unknown as T;
  }
  return JSON.parse(text) as T;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  constructor(status: number, detail: string) {
    super(`HTTP ${status}: ${detail}`);
    this.status = status;
    this.detail = detail;
  }
}

function extractKoreanMessage(detail: string): string {
  // dj-rest-auth 응답 예: {"non_field_errors":["..."]} 또는 {"username":["..."]}
  // SimpleJWT 응답 예: {"detail":"...","code":"token_not_valid","messages":[{...}]}
  try {
    const obj = JSON.parse(detail);
    return flatten(obj).join("\n") || detail;
  } catch {
    return detail;
  }
}

function flatten(v: unknown): string[] {
  if (v == null) return [];
  if (typeof v === "string") return [v];
  if (typeof v === "number" || typeof v === "boolean") return [String(v)];
  if (Array.isArray(v)) return v.flatMap(flatten);
  if (typeof v === "object") {
    // SimpleJWT의 nested 객체는 사람에게 보일 메시지만 추출 (token_class 등은 버린다)
    const o = v as Record<string, unknown>;
    if (typeof o.detail === "string") return [o.detail];
    if (typeof o.message === "string") return [o.message];
    return Object.values(o).flatMap(flatten);
  }
  return [];
}

// ───────────────────── 인증 API ─────────────────────

/** 이메일 또는 사용자명 + 비밀번호 로그인. JWT를 자동 저장. */
export async function authLogin(input: {
  username?: string;
  email?: string;
  password: string;
}): Promise<LoginResponse> {
  // 이전 세션의 (만료/무효) 토큰이 Authorization 헤더로 같이 가면
  // SimpleJWT가 먼저 그걸 검증해서 401 token_not_valid를 돌려준다. 미리 비운다.
  clearAuth();
  // 백엔드가 username/email 어느 쪽 기반이든 동작하도록 두 필드를 함께 보낸다.
  // (dj-rest-auth LoginSerializer는 사용하지 않는 필드를 무시한다.)
  const payload = {
    ...input,
    username: input.username ?? input.email,
    email: input.email ?? input.username,
  };
  try {
    const res = await request<LoginResponse>(
      "/api/auth/login/",
      { method: "POST", body: JSON.stringify(payload) },
      { auth: false },
    );
    const access = res.access ?? res.access_token ?? res.key ?? null;
    const refresh = res.refresh ?? res.refresh_token ?? null;
    if (access) setAuthTokens(access, refresh);
    if (res.user) setCachedUser(res.user);
    if (access) trackEvent("로그인완료", { 방식: "이메일" });
    return res;
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

/** 회원가입 (dj-rest-auth registration).
 *  - 이메일 검증이 mandatory면 토큰 없이 {"detail":"Verification e-mail sent."} 반환
 *  - 검증 비활성/optional이면 access/refresh 즉시 발급
 */
/**
 * 회원가입. `coupon`(무료 열람 링크 토큰)을 함께 보내면 서버가 계정 생성 직후
 * 그 계정에 귀속시킨다 — 인증 메일을 다른 기기/브라우저에서 열어도 쿠폰이 살아남는다.
 * (localStorage 는 기기별로 따로 놀기 때문에 로그인 후 리딤만으로는 유실될 수 있다.)
 * 쿠폰이 만료·소진·무효여도 가입 자체는 정상 진행된다.
 */
export async function authRegister(input: {
  email: string;
  password1: string;
  password2: string;
  coupon?: string;
}): Promise<LoginResponse & { detail?: string }> {
  clearAuth();
  try {
    const res = await request<LoginResponse & { detail?: string }>(
      "/api/auth/registration/",
      { method: "POST", body: JSON.stringify(input) },
      { auth: false },
    );
    const access = res.access ?? res.access_token ?? res.key ?? null;
    const refresh = res.refresh ?? res.refresh_token ?? null;
    if (access) setAuthTokens(access, refresh);
    if (res.user) setCachedUser(res.user);
    return res;
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

/** 로그아웃 — 서버 측 토큰 무효화 시도 + 로컬 토큰 제거. */
export async function authLogout(): Promise<void> {
  try {
    await request("/api/auth/logout/", { method: "POST", body: "{}" });
  } catch {
    // 서버 실패해도 로컬은 정리
  } finally {
    clearAuth();
  }
}

/** 현재 사용자 조회 (인증 필요). 미인증이면 null 반환. */
export async function authGetMe(): Promise<AuthUser | null> {
  if (!getAccessToken()) return null;
  try {
    const res = await request<{ authenticated: boolean; user?: AuthUser }>(
      "/api/auth/me",
      { method: "GET" }
    );
    if (!res.authenticated || !res.user) return null;
    setCachedUser(res.user);
    return res.user;
  } catch {
    return null;
  }
}

/** 소셜 로그인 시작 URL. 브라우저를 이 URL로 이동시키면 백엔드 → OAuth → 프론트 콜백 흐름이 시작됩니다. */
export function authSocialLoginUrl(
  provider: "google" | "kakao" | "naver",
  /** 무료 열람 쿠폰 토큰 — 주면 백엔드가 세션에 담아 뒀다가 가입/로그인 시 계정에 귀속한다. */
  coupon?: string,
): string {
  const base = API_BASE.replace(/\/$/, "");
  // 쿠폰이 있을 때만 시작 브릿지를 경유한다. 없으면 기존 경로 그대로 —
  // 소셜로그인 진입 경로를 바꾸는 범위를 쿠폰 사용자로 한정하기 위함.
  if (coupon) {
    return `${base}/api/auth/social-start/${provider}?coupon=${encodeURIComponent(coupon)}`;
  }
  return `${base}/accounts/${provider}/login/?process=login`;
}

/** Access 토큰을 refresh로 갱신. SimpleJWT 표준 /api/auth/token/refresh/. 성공 시 새 access 반환, 실패 시 null. */
export async function authRefreshToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await request<{ access?: string; refresh?: string }>(
      "/api/auth/token/refresh/",
      { method: "POST", body: JSON.stringify({ refresh }) },
      { auth: false },
    );
    if (res.access) {
      setAuthTokens(res.access, res.refresh ?? refresh);
      return res.access;
    }
    return null;
  } catch {
    return null;
  }
}

/** 비밀번호 찾기 — 이메일로 재설정 링크를 발송합니다. */
export async function authPasswordResetRequest(email: string): Promise<{ detail: string }> {
  try {
    return await request<{ detail: string }>(
      "/api/auth/password/reset/",
      { method: "POST", body: JSON.stringify({ email }) },
      { auth: false },
    );
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

/** 현재 사용자 프로필 조회 (이름·성별 포함). 인증 필수. */
export async function authGetProfile(): Promise<AuthUser> {
  try {
    const res = await request<{ user: AuthUser }>(
      "/api/auth/profile",
      { method: "GET" },
    );
    if (res.user) setCachedUser(res.user);
    return res.user;
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

/** 프로필 수정 — 지정한 필드만 PATCH. */
export async function authUpdateProfile(input: {
  first_name?: string;
  last_name?: string;
  gender?: string;
  age?: number | null;
  organization?: string;
  position?: string;
  phone?: string;
}): Promise<AuthUser> {
  try {
    const res = await request<{ user: AuthUser }>(
      "/api/auth/profile",
      { method: "PATCH", body: JSON.stringify(input) },
    );
    if (res.user) setCachedUser(res.user);
    return res.user;
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

/** 로그인 상태에서 비밀번호 변경. dj-rest-auth 표준 endpoint 사용. */
export async function authChangePassword(input: {
  old_password: string;
  new_password1: string;
  new_password2: string;
}): Promise<{ detail: string }> {
  try {
    return await request<{ detail: string }>(
      "/api/auth/password/change/",
      { method: "POST", body: JSON.stringify(input) },
    );
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

/** 탈퇴 확인 문구 — 백엔드 api/auth_views.py WITHDRAW_CONFIRM_TEXT 와 같아야 한다. */
export const WITHDRAW_CONFIRM_TEXT = "탈퇴";

/**
 * 회원 탈퇴. 비밀번호 계정은 password 가 필요하고, 소셜 전용 계정은 확인 문구만 보낸다.
 * 성공하면 이 기기의 로그인 정보도 지운다.
 */
export async function authDeleteAccount(input: { confirm: string; password?: string }): Promise<void> {
  try {
    await request("/api/auth/account/delete", { method: "POST", body: JSON.stringify(input) });
    clearAuth();
  } catch (e) {
    if (e instanceof ApiError) {
      const ko = extractKoreanMessage(e.detail);
      if (getLang() !== "en") throw new Error(ko || "탈퇴 처리 중 오류가 발생했습니다.");
      if (/비밀번호/.test(ko)) throw new Error("Incorrect password.");
      if (/확인 문구/.test(ko)) throw new Error(`Type "${WITHDRAW_CONFIRM_TEXT}" exactly to confirm.`);
      throw new Error("Something went wrong while deleting your account. Please try again or contact support.");
    }
    throw e;
  }
}

/** 비밀번호 재설정 — 이메일 링크에서 받은 uid/token + 새 비밀번호. */
export async function authPasswordResetConfirm(input: {
  uid: string;
  token: string;
  new_password1: string;
  new_password2: string;
}): Promise<{ detail: string }> {
  try {
    return await request<{ detail: string }>(
      "/api/auth/password/reset/confirm/",
      { method: "POST", body: JSON.stringify(input) },
      { auth: false },
    );
  } catch (e) {
    if (e instanceof ApiError) {
      throw new Error(translateAuthError(extractKoreanMessage(e.detail)));
    }
    throw e;
  }
}

// ───────────────────── 에러 메시지 한글화 ─────────────────────

function translateAuthError(raw: string): string {
  const s = raw || "";
  if (getLang() === "en") return translateAuthErrorEn(s);
  if (/token_not_valid|Given token not valid|Token is invalid or expired/i.test(s)) {
    return "세션이 만료되었습니다. 페이지를 새로고침한 뒤 다시 로그인해주세요.";
  }
  if (/E-mail is not verified|not verified/i.test(s)) {
    return "이메일 인증이 완료되지 않았습니다. 가입 시 받은 메일의 링크를 클릭해주세요.";
  }
  if (
    /Unable to log in with provided credentials/i.test(s) ||
    /no active account/i.test(s) ||
    /제공된 인증 데이터로는 로그인\s*할 수 없습니다/.test(s) ||
    /제공된 자격으로 로그인\s*할 수 없습니다/.test(s)
  ) {
    return "등록되지 않은 이메일이거나 비밀번호가 일치하지 않습니다. 입력 내용을 다시 확인해주세요.";
  }
  if (/This password is too short/i.test(s) || /this password is too common/i.test(s)) {
    return "비밀번호가 너무 단순합니다. 영문·숫자 포함 8자 이상을 사용해주세요.";
  }
  if (/이미 존재합니다/.test(s) || /already exists/i.test(s)) {
    return "이미 사용 중인 이메일입니다.";
  }
  if (/two password fields didn't match/i.test(s)) {
    return "비밀번호가 일치하지 않습니다.";
  }
  if (/Enter a valid email/i.test(s)) {
    return "올바른 이메일을 입력해주세요.";
  }
  return s || "요청을 처리하지 못했습니다.";
}

// ───────────────────── 에러 메시지 영문화 (영어 UI) ─────────────────────
// 백엔드는 LANGUAGE_CODE=ko-kr 이라 dj-rest-auth·allauth·SimpleJWT·Django 검증 메시지가
// 한국어 번역문으로 오기도 하고(번역이 없는 문구는) 영어 원문으로 오기도 한다.
// 영어 화면에서는 두 경우 모두 다듬은 영어 문장으로 바꾸고, 못 알아본 한국어 원문은
// 그대로 노출하지 않고 일반 안내로 대체한다. (한국어 화면 동작은 위 함수 그대로.)

const HANGUL_RE = /[\uAC00-\uD7A3]/;

function translateAuthErrorEn(s: string): string {
  if (
    /token_not_valid|Given token not valid|Token is invalid or expired|Token is (invalid|expired|blacklisted)/i.test(s) ||
    /유효하지 않거나 만료된 토큰|모든 타입의 토큰에 대해 유효하지 않습니다|블랙리스트에 추가된 토큰|토큰이 유효하지 않습니다/.test(s)
  ) {
    return "Your session has expired. Please refresh the page and log in again.";
  }
  if (/E-mail is not verified|not verified/i.test(s) || /이메일 주소가 확인되지 않았습니다/.test(s)) {
    return "Your email hasn't been verified yet. Please click the link in the verification email we sent when you signed up.";
  }
  if (
    /Unable to log in with provided credentials/i.test(s) ||
    /no active account/i.test(s) ||
    /제공된 인증 데이터로는 로그인\s*할 수 없습니다/.test(s) ||
    /제공된 자격으로 로그인\s*할 수 없습니다/.test(s) ||
    /주어진 자격 증명으로 로그인이 불가능합니다/.test(s) ||
    /활성화된 사용자를 찾을 수 없습니다/.test(s)
  ) {
    return "This email isn't registered or the password is incorrect. Please check and try again.";
  }
  if (/User account is disabled|User is inactive/i.test(s) || /사용자 계정이 비활성화|비활성화된 사용자/.test(s)) {
    return "This account has been deactivated. Please contact support.";
  }
  if (/password is too similar/i.test(s) || /비밀번호가 .*너무 유사합니다/.test(s)) {
    return "This password is too similar to your email address. Please choose a different one.";
  }
  if (
    /This password is too short|this password is too common|password is entirely numeric/i.test(s) ||
    /비밀번호는 너무 짧습니다|너무 흔히 사용되는 비밀번호|비밀번호가 전부 숫자로/.test(s)
  ) {
    return "This password is too weak. Use at least 8 characters, including letters and numbers.";
  }
  if (
    /already exists|already registered/i.test(s) ||
    /이미 존재합니다|이미 가입된 이메일|이미 사용되고 있습니다|이미 이 이메일 주소로 등록된/.test(s)
  ) {
    return "This email is already in use.";
  }
  if (/two password fields didn't match/i.test(s) || /패스워드 필드가 서로 맞지 않습니다/.test(s)) {
    return "Passwords do not match.";
  }
  if (/Enter a valid email/i.test(s) || /(올바른|유효한) 이메일 주소를 입력/.test(s)) {
    return "Please enter a valid email address.";
  }
  if (/old password was entered incorrectly/i.test(s) || /이전 패스워드를 잘못 입력/.test(s)) {
    return "Your current password is incorrect. Please try again.";
  }
  if (/Invalid value|Incorrect value/i.test(s) || /올바르지 않은 값|값이 유효하지 않습니다/.test(s)) {
    // dj-rest-auth 는 비밀번호 재설정 링크의 uid/token 이 틀렸을 때만 이 문구를 쓴다.
    return "This reset link is invalid or has expired. Please request a new one.";
  }
  if (/Must include/i.test(s) || /반드시 포함해야 합니다/.test(s)) {
    return "Please enter your email and password.";
  }
  if (
    /This field is required|may not be blank/i.test(s) ||
    /필수 항목입니다|blank일 수 없습니다/.test(s)
  ) {
    return "Please fill in all required fields.";
  }
  if (/throttled/i.test(s) || /요청이 제한되었습니다/.test(s)) {
    return "Too many requests. Please wait a moment and try again.";
  }
  if (
    /Authentication credentials were not provided|Incorrect authentication credentials/i.test(s) ||
    /자격 인증 데이터가/.test(s)
  ) {
    return "Please log in and try again.";
  }
  // 프로필 수정(PATCH /api/auth/profile) 검증 메시지
  if (/age는 정수/.test(s)) return "Age must be a whole number.";
  if (/age는 0~120/.test(s)) return "Age must be between 0 and 120.";
  if (/gender는/.test(s)) return "Please select a valid gender.";

  if (!s || HANGUL_RE.test(s) || /<html|<!doctype/i.test(s)) {
    return "We couldn't process your request. Please try again.";
  }
  return s;
}
