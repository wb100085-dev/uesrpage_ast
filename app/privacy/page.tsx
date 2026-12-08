import type { ReactNode } from "react";
import LegalLayout from "@/components/LegalLayout";

export const metadata = {
  title: "개인정보처리방침 · SocialTwin",
  description: "SocialTwin 개인정보처리방침입니다.",
};

// 시행일은 게시일로부터 7일 이후(정보주체 권리에 중요한 변경이면 30일 이후)로 잡는다 — 제16조.
const EFFECTIVE_DATE = "2026년 12월 15일";
const PREVIOUS_DATE = "2026년 5월 22일";

// 넓은 표는 모바일에서 가로 스크롤로 본다.
function Wide({ children, min = 760 }: { children: ReactNode; min?: number }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ minWidth: min }}>{children}</div>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <LegalLayout title="SocialTwin 개인정보처리방침" updatedAt={EFFECTIVE_DATE}>
      <p>
        주식회사 옴니노드(이하 &ldquo;회사&rdquo;)는 정보주체의 자유와 권리 보호를 위해 「개인정보 보호법」 및 관계
        법령이 정한 바를 준수하여, 적법하게 개인정보를 처리하고 안전하게 관리하고 있습니다.
      </p>
      <p>
        본 방침은 회사가 제공하는 상용 서비스 <strong>SocialTwin</strong> (도메인: www.socialtwin.site, 이하
        &ldquo;서비스&rdquo;)에 적용되며, 회사가 별도로 운영하는 기업 홈페이지(omninode.kr)의 개인정보처리방침과는
        별개입니다.
      </p>
      <p>
        서비스가 생성하는 <strong>가상 페르소나(가상인구)</strong>는 공공 통계를 바탕으로 만든 합성 데이터로, 실존하는
        개인의 정보가 아닙니다.
      </p>

      <h2>제1조 (개인정보의 처리 목적)</h2>
      <p>
        회사는 다음의 목적을 위하여 개인정보를 처리합니다. 처리하고 있는 개인정보는 다음의 목적 이외의
        용도로는 이용되지 않으며, 이용 목적이 변경될 시에는 「개인정보 보호법」 제18조에 따라 별도의 동의를
        받는 등 필요한 조치를 이행합니다.
      </p>
      <ol>
        <li><strong>회원가입 및 관리</strong>: 회원제 서비스 제공, 본인 식별·인증, 회원자격 유지·관리, 부정이용 방지</li>
        <li><strong>서비스 제공</strong>: 가상 페르소나 기반 설문 시뮬레이션 실행, AI 기반 응답 생성, 분석 리포트 제공</li>
        <li><strong>유료서비스 결제 및 정산</strong>: 구매 및 요금 결제, 환불 처리, 영수증 발급</li>
        <li><strong>고객 지원</strong>: 민원사항 처리, 공지사항 전달, 문의 응대</li>
        <li><strong>서비스 개선</strong>: 서비스 이용 통계 분석, 오류 확인, 신규 서비스 개발</li>
      </ol>
      <p>
        회사는 현재 광고성 정보를 전송하지 않습니다. 향후 전송하게 될 경우 「정보통신망 이용촉진 및 정보보호
        등에 관한 법률」에 따라 별도의 수신 동의를 받습니다.
      </p>

      <h2>제2조 (수집하는 개인정보의 항목)</h2>
      <h3>1. 회원가입 및 회원 정보</h3>
      <table>
        <thead>
          <tr>
            <th>구분</th>
            <th>필수 / 선택</th>
            <th>항목</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>이메일 가입</td>
            <td>필수</td>
            <td>이메일 주소, 비밀번호(일방향 암호화 저장)</td>
          </tr>
          <tr>
            <td>소셜 로그인 (구글·카카오·네이버)</td>
            <td>필수</td>
            <td>소셜 계정 식별자, 이메일 주소, 이름(닉네임), 해당 소셜 서비스가 제공하는 프로필 정보(프로필 사진 등)</td>
          </tr>
          <tr>
            <td>마이페이지 입력</td>
            <td>선택</td>
            <td>성별, 연령, 소속(회사·기관), 직위, 휴대전화번호</td>
          </tr>
        </tbody>
      </table>

      <h3>2. 유료서비스 결제 시 수집 항목</h3>
      <table>
        <thead>
          <tr>
            <th>항목</th>
            <th>비고</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>결제 수단 정보(카드번호 등)</td>
            <td>결제대행사(㈜토스페이먼츠)가 직접 수집·처리하며, 회사는 카드번호 전체·비밀번호·CVC 등을 수집하지 않음</td>
          </tr>
          <tr>
            <td>
              결제 결과 정보: 주문번호, 상품명, 결제금액, 결제수단 종류, 카드사·마스킹된 카드번호·할부개월 등
              결제대행사가 회신한 승인 결과, 승인일시, 영수증 정보
            </td>
            <td>결제 확인·환불·분쟁 처리를 위해 회사가 보관</td>
          </tr>
          <tr>
            <td>세금계산서/현금영수증 발급 시: 사업자등록번호 또는 휴대전화번호, 주소</td>
            <td>발급 신청 시에 한함</td>
          </tr>
        </tbody>
      </table>

      <h3>3. 서비스 이용 과정에서 자동 생성·수집되는 정보</h3>
      <ul>
        <li>IP 주소, 쿠키, 접속 일시, 접속 기기·브라우저·OS 정보(User-Agent), 로그인 기록(로그인 방식·성공 여부), 서비스 이용 기록, 불량 이용 기록</li>
      </ul>

      <h3>4. 회원이 서비스 내에서 직접 입력·생성하는 정보</h3>
      <ul>
        <li>설문 문항, 조사 대상 조건, 질의 내용, 업로드 파일, 생성 결과물</li>
        <li>
          이 정보는 AI 응답 생성을 위해 제7조의 AI 모델 제공자에게 전송됩니다. 입력·업로드 자료에는 본인 또는
          타인의 개인정보를 포함하지 않도록 권장합니다.
        </li>
      </ul>

      <h3>5. 개인정보의 수집 방법</h3>
      <ul>
        <li>회원가입 화면 및 마이페이지 입력</li>
        <li>소셜 로그인 시 해당 소셜 서비스로부터 정보주체가 동의한 범위의 정보를 제공받음</li>
        <li>서비스 이용 중 자동 수집</li>
        <li>고객지원 문의 시 수집</li>
        <li>결제대행사로부터 결제 결과 정보를 제공받음</li>
      </ul>

      <h2>제3조 (만 14세 미만 아동의 개인정보 처리)</h2>
      <ol>
        <li>서비스는 기업·기관 등의 조사 업무를 위한 서비스로, 만 14세 미만 아동을 대상으로 하지 않으며 만 14세 미만 아동의 회원가입을 받지 않습니다.</li>
        <li>만 14세 미만 아동의 개인정보가 수집된 사실을 알게 된 경우, 회사는 해당 개인정보를 지체 없이 파기합니다.</li>
      </ol>

      <h2>제4조 (개인정보의 처리 및 보유 기간)</h2>
      <ol>
        <li>회사는 법령에 따른 개인정보 보유·이용기간 또는 정보주체로부터 개인정보 수집 시 동의받은 보유·이용기간 내에서 개인정보를 처리·보유합니다.</li>
        <li>
          보유 기간
          <table style={{ marginTop: "0.5rem" }}>
            <thead>
              <tr>
                <th>구분</th>
                <th>보유 기간</th>
                <th>근거</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>회원가입 정보</td><td>회원 탈퇴 시까지</td><td>서비스 이용계약</td></tr>
              <tr><td>부정 이용 기록</td><td>탈퇴 후 <strong>1년</strong></td><td>부정 이용 방지</td></tr>
              <tr><td>계약 또는 청약철회 등에 관한 기록</td><td><strong>5년</strong></td><td>전자상거래법</td></tr>
              <tr><td>대금결제 및 재화 등의 공급에 관한 기록</td><td><strong>5년</strong></td><td>전자상거래법</td></tr>
              <tr><td>소비자의 불만 또는 분쟁처리에 관한 기록</td><td><strong>3년</strong></td><td>전자상거래법</td></tr>
              <tr><td>표시·광고에 관한 기록</td><td><strong>6개월</strong></td><td>전자상거래법</td></tr>
              <tr><td>전자금융 거래에 관한 기록</td><td><strong>5년</strong></td><td>전자금융거래법</td></tr>
              <tr><td>로그인 기록(일시·IP·기기 정보·성공 여부)</td><td><strong>1년</strong></td><td>부정 이용 방지·보안 사고 대응</td></tr>
              <tr><td>웹사이트 방문 기록</td><td><strong>3개월</strong></td><td>통신비밀보호법</td></tr>
              <tr><td>회원이 입력·생성한 콘텐츠(설문·리포트)</td><td>회원 탈퇴 시까지 (또는 회원이 별도 삭제 시 즉시)</td><td>서비스 이용계약</td></tr>
            </tbody>
          </table>
        </li>
        <li><strong>장기 미이용 회원</strong>: 회사는 <strong>1년간</strong> 서비스를 이용하지 아니한 회원의 개인정보를 별도로 분리 보관할 수 있으며, 분리 보관 시 사전에 이메일 등으로 통지합니다.</li>
      </ol>

      <h2>제5조 (개인정보의 제3자 제공)</h2>
      <ol>
        <li>회사는 정보주체의 개인정보를 제1조에서 명시한 범위 내에서만 처리하며, 정보주체의 동의, 법률의 특별한 규정 등 「개인정보 보호법」 제17조 및 제18조에 해당하는 경우에만 개인정보를 제3자에게 제공합니다.</li>
        <li>현재 회사는 회원의 개인정보를 제3자에게 제공하지 않습니다. 향후 제공 사유가 발생할 경우 사전에 회원에게 동의를 받습니다.</li>
      </ol>

      <h2>제6조 (개인정보 처리업무의 위탁)</h2>
      <p>회사는 원활한 서비스 제공을 위하여 다음과 같이 개인정보 처리업무를 위탁하고 있습니다.</p>
      <table>
        <thead>
          <tr>
            <th>수탁자</th>
            <th>위탁 업무</th>
            <th>개인정보 보유·이용기간</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><strong>㈜토스페이먼츠</strong></td><td>결제 처리, 결제 도용 방지</td><td>관련 법령에 따른 보유기간</td></tr>
          <tr><td><strong>네이버클라우드㈜</strong> (네이버웍스)</td><td>가입 인증·안내 이메일 발송</td><td>위탁계약 종료 시까지</td></tr>
          <tr><td><strong>Supabase Inc.</strong></td><td>회원정보·서비스 데이터 저장(데이터베이스·파일 저장소, 서울 리전)</td><td>위탁계약 종료 시까지</td></tr>
          <tr><td><strong>Render Inc.</strong></td><td>백엔드 서버 운영</td><td>위탁계약 종료 시까지</td></tr>
          <tr><td><strong>Vercel Inc.</strong></td><td>웹사이트 호스팅, CDN</td><td>위탁계약 종료 시까지</td></tr>
          <tr><td><strong>OpenAI, L.L.C.</strong></td><td>AI 응답 생성, 문장 임베딩</td><td>제7조 참조</td></tr>
          <tr><td><strong>Google LLC</strong></td><td>AI 응답 생성(대체 모델), 서비스 이용 통계 분석(Google Analytics)</td><td>제7조 참조</td></tr>
          <tr><td><strong>Anthropic, PBC</strong></td><td>AI 응답 생성(교차 검증·분석 기능)</td><td>제7조 참조</td></tr>
        </tbody>
      </table>
      <p>
        회사는 위탁계약 체결 시 「개인정보 보호법」 제26조에 따라 위탁업무 수행 목적 외 개인정보 처리 금지,
        기술적·관리적 보호조치, 재위탁 제한, 수탁자에 대한 관리·감독, 손해배상 등 책임에 관한 사항을
        계약서 등 문서에 명시하고, 수탁자가 개인정보를 안전하게 처리하는지를 감독합니다.
      </p>

      <h2>제7조 (개인정보의 국외 이전)</h2>
      <p>
        회사는 정보주체와의 계약 체결·이행을 위하여 필요한 개인정보 처리위탁·보관을 위해, 「개인정보 보호법」
        제28조의8 제1항 제3호에 따라 아래와 같이 개인정보를 국외로 이전하며 그 사항을 본 방침으로 공개합니다.
      </p>
      <Wide min={900}>
        <table>
          <thead>
            <tr>
              <th>이전받는 자 (연락처)</th>
              <th>이전 국가</th>
              <th>이전 일시 및 방법</th>
              <th>이전 항목</th>
              <th>이용 목적</th>
              <th>보유·이용 기간</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Render Inc.<br />(privacy@render.com)</td>
              <td>싱가포르</td>
              <td>서비스 이용 시 수시, 네트워크를 통한 전송</td>
              <td>회원 식별자, 이메일, 로그인 기록(IP·기기 정보), 회원 입력 정보, 결제 결과 정보</td>
              <td>백엔드 서버 운영</td>
              <td>위탁계약 종료 시까지</td>
            </tr>
            <tr>
              <td>Vercel Inc.<br />(privacy@vercel.com)</td>
              <td>미국 등 (전 세계 CDN)</td>
              <td>웹사이트 접속 시, 네트워크를 통한 전송</td>
              <td>접속 IP, 쿠키, 접속 로그</td>
              <td>웹사이트 호스팅, CDN</td>
              <td>위탁계약 종료 시까지</td>
            </tr>
            <tr>
              <td>Supabase Inc.<br />(privacy@supabase.com)</td>
              <td>대한민국(서울 리전)에 저장. 수탁자의 유지보수·장애 대응 시 미국 등에서 접근 가능</td>
              <td>서비스 이용 시 수시, 네트워크를 통한 전송·저장</td>
              <td>회원정보, 로그인 기록, 회원 입력 정보, 결제 결과 정보</td>
              <td>데이터베이스·파일 저장소 운영</td>
              <td>위탁계약 종료 시까지</td>
            </tr>
            <tr>
              <td>OpenAI, L.L.C.<br />(dsar@openai.com)</td>
              <td>미국</td>
              <td>설문 시뮬레이션·분석 실행 시, API를 통한 전송</td>
              <td>회원이 입력한 설문 문항·질의 내용·업로드 파일 내용 (개인정보가 포함된 경우에 한함)</td>
              <td>AI 응답 생성, 문장 임베딩</td>
              <td>처리 후 제공자의 기업용 API 약관에 따라 최대 30일 이내 삭제</td>
            </tr>
            <tr>
              <td>Google LLC<br />(policies.google.com/privacy)</td>
              <td>미국</td>
              <td>AI: 기본 모델 장애 시 대체 실행 시, API를 통한 전송<br />통계: 웹사이트 이용 시, 네트워크를 통한 전송</td>
              <td>AI: 위 OpenAI와 같음<br />통계: 쿠키 식별자, 접속 기기·브라우저 정보, 페이지 이용 기록</td>
              <td>AI 응답 생성(대체), 서비스 이용 통계 분석</td>
              <td>AI: 처리 후 최대 30일 이내 삭제<br />통계: Google Analytics 데이터 보존 설정 기간</td>
            </tr>
            <tr>
              <td>Anthropic, PBC<br />(privacy@anthropic.com)</td>
              <td>미국</td>
              <td>교차 검증·분석 기능 실행 시, API를 통한 전송</td>
              <td>위 OpenAI와 같음</td>
              <td>AI 응답 생성</td>
              <td>처리 후 최대 30일 이내 삭제</td>
            </tr>
          </tbody>
        </table>
      </Wide>
      <ol>
        <li>회사는 AI 모델 제공자의 기업용 API를 이용하며, 전송된 정보는 제공자의 AI 모델 학습에 이용되지 않습니다.</li>
        <li>
          <strong>국외 이전 거부 방법·절차</strong>: 정보주체는 개인정보의 국외 이전을 거부할 수 있으며, 제13조의
          개인정보 보호책임자에게 이메일로 요청할 수 있습니다.
        </li>
        <li>
          <strong>거부 시 효과</strong>: 국외 이전은 서비스 제공에 필요한 처리이므로, 거부 시 서비스 이용이 제한될 수
          있으며 회원 탈퇴 절차로 안내될 수 있습니다. AI 기능으로 전송되는 정보는 회원이 입력·업로드 자료에서
          개인정보를 빼는 방법으로 이전을 피할 수 있습니다.
        </li>
      </ol>

      <h2>제8조 (정보주체의 권리·의무 및 행사 방법)</h2>
      <ol>
        <li>정보주체는 회사에 대하여 언제든지 다음 각 호의 권리를 행사할 수 있습니다.
          <ul>
            <li>개인정보 열람 요구</li>
            <li>오류 등이 있을 경우 정정 요구</li>
            <li>삭제 요구</li>
            <li>처리 정지 요구</li>
          </ul>
        </li>
        <li>위 권리 행사는 회사에 대해 서면, 전자우편 등을 통하여 하실 수 있으며, 회사는 이에 대해 지체 없이 조치하겠습니다.</li>
        <li>정보주체가 개인정보의 오류 등에 대한 정정 또는 삭제를 요구한 경우에는 회사는 정정 또는 삭제를 완료할 때까지 당해 개인정보를 이용하거나 제공하지 않습니다.</li>
        <li>권리 행사는 정보주체의 법정대리인이나 위임을 받은 자 등 대리인을 통하여 하실 수 있습니다.</li>
      </ol>

      <h2>제9조 (개인정보의 파기 절차 및 방법)</h2>
      <ol>
        <li>회사는 개인정보 보유기간의 경과, 처리목적 달성 등 개인정보가 불필요하게 되었을 때에는 지체 없이 해당 개인정보를 파기합니다.</li>
        <li>보유기간이 경과한 개인정보를 법령에 따라 보존하여야 하는 경우, 해당 개인정보를 별도의 데이터베이스(DB)로 옮기거나 보관장소를 달리하여 보존합니다.</li>
        <li>파기 방법
          <ul>
            <li>전자적 파일 형태의 정보: 복구 및 재생할 수 없는 방법으로 영구 삭제</li>
            <li>종이에 출력된 개인정보: 분쇄기로 분쇄하거나 소각하여 파기</li>
          </ul>
        </li>
      </ol>

      <h2>제10조 (개인정보의 안전성 확보 조치)</h2>
      <p>회사는 개인정보의 안전성 확보를 위해 다음과 같은 조치를 취하고 있습니다.</p>
      <ol>
        <li><strong>관리적 조치</strong>: 내부관리계획 수립·시행, 정기적 직원 교육, 개인정보취급자 최소화</li>
        <li><strong>기술적 조치</strong>: 전 구간 암호화 통신(HTTPS), 비밀번호 일방향 암호화, 데이터베이스 접근권한 통제(행 단위 접근 정책), 개인정보 처리시스템 접근권한 관리, 접속기록의 보관</li>
        <li><strong>물리적 조치</strong>: 개인정보는 클라우드 서비스 제공자의 데이터센터에 저장되며, 해당 제공자의 물리적 접근통제를 적용받습니다.</li>
      </ol>

      <h2>제11조 (쿠키 등 자동 수집 장치의 운용 및 거부)</h2>
      <ol>
        <li>회사는 서비스 제공을 위해 쿠키 및 브라우저 저장소(localStorage)를 사용합니다.</li>
        <li>사용 목적
          <ul>
            <li>로그인 상태 유지(인증 토큰은 브라우저 저장소에 저장)</li>
            <li>언어 설정 등 이용 환경 유지</li>
            <li>서비스 이용 통계 분석(Google Analytics)</li>
          </ul>
        </li>
        <li>거부 방법
          <ul>
            <li>웹브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있습니다.</li>
            <li>
              Google Analytics 수집은 Google이 제공하는 차단 부가기능(
              <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noreferrer">tools.google.com/dlpage/gaoptout</a>
              )으로 거부할 수 있습니다.
            </li>
            <li>단, 쿠키 저장을 거부할 경우 로그인 등 일부 서비스 이용에 어려움이 발생할 수 있습니다.</li>
          </ul>
        </li>
      </ol>

      <h2>제12조 (행태정보의 수집·이용·제공 및 거부 등에 관한 사항)</h2>
      <ol>
        <li>회사는 온라인 맞춤형 광고를 위한 행태정보를 수집·이용·제공하지 않습니다.</li>
        <li>서비스 이용 통계 분석을 위해 Google Analytics를 이용하나, 이를 광고 목적으로 이용하지 않습니다.</li>
        <li>향후 맞춤형 광고 목적의 행태정보를 수집하게 될 경우 본 방침을 개정하여 사전에 고지합니다.</li>
      </ol>

      <h2>제13조 (개인정보 보호책임자)</h2>
      <p>
        회사는 개인정보 처리에 관한 업무를 총괄해서 책임지고, 개인정보 처리와 관련한 정보주체의 불만처리
        및 피해구제 등을 위하여 아래와 같이 개인정보 보호책임자를 지정하고 있습니다.
      </p>
      <table>
        <thead>
          <tr><th>항목</th><th>내용</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>성명</strong></td><td>천왕봉</td></tr>
          <tr><td><strong>직책</strong></td><td>연구소장</td></tr>
          <tr><td><strong>연락처</strong></td><td><a href="mailto:cwb@omninode.kr">cwb@omninode.kr</a></td></tr>
        </tbody>
      </table>

      <h2>제14조 (개인정보 열람청구)</h2>
      <p>
        정보주체는 「개인정보 보호법」 제35조에 따른 개인정보의 열람청구를 아래의 부서에 할 수 있습니다.
        회사는 정보주체의 개인정보 열람청구가 신속하게 처리되도록 노력하겠습니다.
      </p>
      <table>
        <thead>
          <tr><th>항목</th><th>내용</th></tr>
        </thead>
        <tbody>
          <tr><td>부서</td><td>옴니노드 고객지원</td></tr>
          <tr><td>이메일</td><td><a href="mailto:hys@omninode.kr">hys@omninode.kr</a>, <a href="mailto:cwb@omninode.kr">cwb@omninode.kr</a></td></tr>
        </tbody>
      </table>

      <h2>제15조 (권익침해 구제방법)</h2>
      <p>정보주체는 아래의 기관에 대해 개인정보 침해에 대한 피해구제, 상담 등을 문의하실 수 있습니다.</p>
      <ul>
        <li><strong>개인정보분쟁조정위원회</strong>: (국번없이) 1833-6972 / <a href="https://www.kopico.go.kr" target="_blank" rel="noreferrer">www.kopico.go.kr</a></li>
        <li><strong>개인정보침해신고센터</strong>: (국번없이) 118 / <a href="https://privacy.kisa.or.kr" target="_blank" rel="noreferrer">privacy.kisa.or.kr</a></li>
        <li><strong>대검찰청 사이버범죄수사단</strong>: (국번없이) 1301 / <a href="https://www.spo.go.kr" target="_blank" rel="noreferrer">www.spo.go.kr</a></li>
        <li><strong>경찰청 사이버수사국</strong>: (국번없이) 182 / <a href="https://ecrm.police.go.kr" target="_blank" rel="noreferrer">ecrm.police.go.kr</a></li>
      </ul>

      <h2>제16조 (개인정보처리방침의 변경)</h2>
      <p>
        본 개인정보처리방침은 시행일로부터 적용되며, 법령 및 방침에 따른 변경내용의 추가, 삭제 및 정정이
        있는 경우에는 변경사항의 시행 <strong>7일 전부터</strong> 공지사항을 통하여 고지합니다. 다만 정보주체의
        권리에 중요한 변경이 있는 경우 <strong>최소 30일 전</strong>에 고지합니다.
      </p>

      <hr />
      <p>
        <strong>시행일자</strong>: {EFFECTIVE_DATE}
      </p>

      <h2>부칙: 개정 이력</h2>
      <ul>
        <li>
          {EFFECTIVE_DATE}: 국외 이전 사항(이전 국가·AI 모델 제공자·이용 통계 분석 도구) 정정 및 추가, 수집 항목
          정정, 만 14세 미만 가입 제한, 위탁 업체 명시
        </li>
        <li>
          {PREVIOUS_DATE}: 제정 (<a href="/privacy/20260522">이전 버전 전문 보기</a>)
        </li>
      </ul>
    </LegalLayout>
  );
}
