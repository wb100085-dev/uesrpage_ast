"use client";

// 토스페이먼츠 결제창(API 개별 연동) — 1회성 상세보고서 결제 (직접 링크용 폴백 페이지).
// 평소 진입은 설문 결과 페이지의 결제 모달(CheckoutDialog). 흐름:
//   createOrder(서버가 orderId·금액 확정) → 결제수단 선택 → payment.requestPayment(결제창)
//   → successUrl(/checkout/success)에서 서버 승인(confirm).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, CreditCard, Landmark, Loader2 } from "lucide-react";
import { loadTossPayments, ANONYMOUS } from "@tosspayments/tosspayments-sdk";
import { createOrder, type CreateOrderResponse } from "@/lib/payments-api";
import PaymentPendingDialog, { canOpenCheckout } from "@/components/PaymentPendingDialog";
import { getLang, useLang, useT } from "@/lib/i18n";

// 표시용 — 금액은 백엔드 PRODUCTS가 최종 확정(여기 값은 안내용).
const PRODUCT = {
  key: "detailed_report",
  name: "상세보고서",
  amount: 99000,
  desc: "AI 가상패널 설문 상세분석 보고서",
  features: [
    "가상패널에게 질문하기",
    "가상인구 패널 인구통계 정보",
    "문항별 응답 분포",
    "상세분석 및 시사점 보고서",
    "Raw Data 포함",
  ],
};

// 영어 화면 표시용 (key·금액은 위 PRODUCT 와 동일)
const PRODUCT_EN = {
  name: "Detailed report",
  desc: "In-depth analysis report for your AI virtual panel survey",
  features: [
    "Ask the virtual panel follow-up questions",
    "Virtual panel demographics",
    "Response distribution by question",
    "In-depth analysis and implications report",
    "Raw data included",
  ],
};

// 간편결제(토스페이·카카오페이 등)는 별도 method가 아니라 카드 결제창 안에서 선택됨.
// 가상계좌는 받지 않는다 — 발급 시점엔 입금 전(WAITING_FOR_DEPOSIT)인데 입금 확인 경로가 없어
// 미입금 주문이 결제완료로 처리됐다(2026-10-09). 서버도 DONE 이 아니면 승인하지 않는다.
const METHODS = [
  { key: "CARD", label: "카드·간편결제", labelEn: "Card / easy pay", icon: CreditCard },
  { key: "TRANSFER", label: "계좌이체", labelEn: "Bank transfer", icon: Landmark },
] as const;
type MethodKey = (typeof METHODS)[number]["key"];

const won = (n: number, lang: "ko" | "en") =>
  lang === "en" ? "₩" + n.toLocaleString("en-US") : n.toLocaleString("ko-KR") + "원";

export default function CheckoutPage() {
  const t = useT();
  const lang = useLang();
  const product = t(PRODUCT, { ...PRODUCT, ...PRODUCT_EN });
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<CreateOrderResponse | null>(null);
  const [method, setMethod] = useState<MethodKey>("CARD");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const paymentRef = useRef<any>(null);
  const initRef = useRef(false);
  // 토스 라이브 키 발급 전 — 일반 사용자는 주문을 만들지 않고 연동 안내만 보여준다
  const [pendingOpen, setPendingOpen] = useState(true);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    // 게이트된 사용자는 아래 early return 화면이 렌더되므로 주문을 만들지 않는다
    if (!canOpenCheckout()) return;
    (async () => {
      try {
        const o = await createOrder(PRODUCT.key);
        const toss = await loadTossPayments(o.client_key);
        paymentRef.current = toss.payment({ customerKey: ANONYMOUS });
        setOrder(o);
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : getLang() === "en"
              ? "Something went wrong while preparing the payment."
              : "결제 준비 중 오류가 발생했습니다.",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function pay() {
    const payment = paymentRef.current;
    if (!payment || !order) return;
    setPaying(true);
    setError(null);
    try {
      await payment.requestPayment({
        method,
        amount: { currency: "KRW", value: order.amount },
        orderId: order.order_id,
        orderName: order.order_name,
        successUrl: `${window.location.origin}/checkout/success`,
        failUrl: `${window.location.origin}/checkout/fail`,
        customerEmail: order.customer_email ?? undefined,
      });
      // 성공 시 successUrl로 리다이렉트되므로 여기 이후 코드는 실행되지 않음
    } catch (e) {
      setError(e instanceof Error ? e.message : t("결제가 취소되었습니다.", "The payment was canceled."));
      setPaying(false);
    }
  }

  const amount = order?.amount ?? PRODUCT.amount;

  if (!canOpenCheckout()) {
    return (
      <div className="min-h-screen bg-slate-50">
        {pendingOpen && <PaymentPendingDialog onClose={() => setPendingOpen(false)} />}
        <div className="max-w-md mx-auto px-6 py-24 text-center">
          <p className="text-sm text-slate-500 leading-relaxed break-keep">
            {t(
              <>
                지금은 카드 결제 및 계좌이체만 가능합니다.
                <br />
                회사 전화번호(010-9969-0406) 또는 이메일(hys@omninode.kr)로 연락주시면 처리해드리겠습니다.
              </>,
              <>
                Only card payments and bank transfers are available right now.
                <br />
                Contact us by phone (010-9969-0406) or email (hys@omninode.kr) and we&apos;ll take care of it for you.
              </>,
            )}
          </p>
          <Link href="/" className="mt-6 inline-block text-sm text-indigo-600 hover:underline">
            {t("← 홈으로", "← Back to home")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 mb-6"
        >
          <ArrowLeft size={16} /> {t("홈으로", "Back to home")}
        </Link>

        <div className="bg-white rounded-3xl shadow-2xl shadow-black/30 overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500" />
          <div className="px-6 sm:px-8 py-7 sm:py-8">
            <h1 className="text-xl font-bold text-slate-900">{t("서비스 신청 · 결제", "Order & payment")}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {t(
                "결제는 ㈜토스페이먼츠 결제창을 통해 안전하게 처리됩니다.",
                "Payments are processed securely through the Toss Payments checkout window.",
              )}
            </p>

            {/* 상품 안내 */}
            <div className="mt-6 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-slate-900">{product.name}</span>
                <span className="text-indigo-600 font-bold">{won(amount, lang)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{product.desc}</p>
              <ul className="mt-2 space-y-0.5">
                {product.features.map((f) => (
                  <li key={f} className="text-xs text-slate-600">
                    · {f}
                  </li>
                ))}
              </ul>
            </div>

            {/* 결제수단 선택 */}
            <div className="mt-5">
              <p className="text-sm font-semibold text-slate-800 mb-2">{t("결제 수단", "Payment method")}</p>
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-slate-400">
                  <Loader2 className="animate-spin" size={22} />
                  <span className="text-sm">{t("결제 준비 중…", "Preparing payment…")}</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {METHODS.map((m) => {
                    const active = m.key === method;
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMethod(m.key)}
                        className={`w-full flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                          active
                            ? "border-indigo-500 ring-2 ring-indigo-200 bg-indigo-50/50"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <Icon size={18} className={active ? "text-indigo-600" : "text-slate-400"} />
                        <span className="text-sm font-medium text-slate-800">{t(m.label, m.labelEn)}</span>
                        <span
                          className={`ml-auto w-4 h-4 rounded-full border-2 ${
                            active ? "border-indigo-600 bg-indigo-600" : "border-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {error && (
              <p className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <div className="mt-6">
              <button
                type="button"
                onClick={pay}
                disabled={loading || paying}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 transition disabled:opacity-60"
              >
                {paying
                  ? t("결제창 여는 중…", "Opening checkout…")
                  : t(`${won(amount, lang)} 결제하기`, `Pay ${won(amount, lang)}`)}
              </button>
            </div>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck size={14} />{" "}
              {t(
                "결제 정보는 토스페이먼츠가 암호화하여 처리하며 당사 서버에 저장되지 않습니다.",
                "Payment details are encrypted and processed by Toss Payments and are never stored on our servers.",
              )}
            </p>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">
          {t(
            <>
              결제 진행 시 <Link href="/terms" className="underline">이용약관</Link> 및{" "}
              <Link href="/refund" className="underline">결제·환불 정책</Link>에 동의하게 됩니다.
            </>,
            <>
              By proceeding with payment, you agree to the{" "}
              <Link href="/terms" className="underline">Terms of Service</Link> and{" "}
              <Link href="/refund" className="underline">Payment &amp; Refund Policy</Link>.
            </>,
          )}
        </p>
      </div>
    </div>
  );
}
