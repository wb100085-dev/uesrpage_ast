"use client";

// 개인정보처리방침 개정 공지 — 오른쪽 하단 작은 팝업 (omninode.kr 블로그 팝업과 같은 방식).
// 공지 기간(NOTICE_UNTIL)이 지나면 저절로 뜨지 않는다. 다음 공지 때는 NOTICE_ID 를 바꾸면
// "오늘은 그만 보기"·닫기 기록이 초기화된다.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useT } from "@/lib/i18n";

const NOTICE_ID = "privacy-20261215";
const NOTICE_UNTIL = "2026-12-31"; // 이 날짜까지(포함) 노출
const SESSION_KEY = `vpg.notice.${NOTICE_ID}.closed`;
const HIDE_TODAY_KEY = `vpg.notice.${NOTICE_ID}.hideUntil`;

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shouldSkip(): boolean {
  if (todayStr() > NOTICE_UNTIL) return true;
  try {
    if (localStorage.getItem(HIDE_TODAY_KEY) === todayStr()) return true;
  } catch { /* noop */ }
  try {
    if (sessionStorage.getItem(SESSION_KEY) === "1") return true;
  } catch { /* noop */ }
  return false;
}

export default function PolicyNoticePopup() {
  const t = useT();
  const pathname = usePathname() || "";
  const [open, setOpen] = useState(false);
  const [hideToday, setHideToday] = useState(false);

  // 방침 페이지 자체에서는 띄우지 않는다.
  const onPolicyPage = pathname.startsWith("/privacy");

  useEffect(() => {
    if (onPolicyPage || shouldSkip()) return;
    const timer = window.setTimeout(() => {
      if (!shouldSkip()) setOpen(true);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [onPolicyPage]);

  const boxRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    try {
      if (hideToday) localStorage.setItem(HIDE_TODAY_KEY, todayStr());
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch { /* noop */ }
  }, [hideToday]);

  // 팝업 바깥(페이지의 다른 곳)을 누르면 닫는다.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, close]);

  if (onPolicyPage) return null;

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-live="polite"
      aria-label={t("개인정보처리방침 개정 안내", "Privacy Policy update")}
      className={`fixed bottom-4 right-4 sm:bottom-8 sm:right-8 z-[80] w-[calc(100vw-2rem)] max-w-[340px] rounded-2xl border border-slate-200 bg-white shadow-[0_30px_60px_-20px_rgba(20,33,61,0.3)] transition-all duration-[400ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
        open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-8 scale-95 opacity-0"
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 pb-4 pt-5">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-indigo-600">Notice</div>
          <div className="mt-0.5 text-[15px] font-bold text-slate-900">
            {t("개인정보처리방침 개정 안내", "Privacy Policy update")}
          </div>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t("닫기", "Close")}
          className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 text-slate-500 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white"
        >
          <X size={14} />
        </button>
      </div>

      <div className="px-5 py-4 text-[13px] leading-relaxed text-slate-600">
        <p>
          {t(
            <>
              <strong className="font-semibold text-slate-900">2026년 12월 15일</strong>부터 개정된
              개인정보처리방침이 시행됩니다.
            </>,
            <>
              The revised Privacy Policy takes effect on{" "}
              <strong className="font-semibold text-slate-900">December 15, 2026</strong>.
            </>,
          )}
        </p>
        <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[12px]">
          <li>{t("국외 이전 사항 정정·추가 (이전 국가, AI 모델 제공자)", "Overseas transfer details corrected and expanded")}</li>
          <li>{t("수집 항목 정정, 만 14세 미만 가입 제한", "Collected items corrected; no sign-up under 14")}</li>
          <li>{t("로그인 기록 보관 기간 1년 명시", "Login records kept for 1 year")}</li>
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5">
        <label className="flex cursor-pointer select-none items-center gap-2 text-[13px] text-slate-500 hover:text-slate-900">
          <input
            type="checkbox"
            checked={hideToday}
            onChange={(e) => setHideToday(e.target.checked)}
            className="h-[15px] w-[15px] cursor-pointer accent-indigo-600"
          />
          {t("오늘은 그만 보기", "Don't show today")}
        </label>
        <Link
          href="/privacy"
          onClick={close}
          className="text-[13px] font-bold text-indigo-600 transition-[letter-spacing] hover:tracking-[0.04em]"
        >
          {t("개정 내용 보기 →", "View changes →")}
        </Link>
      </div>
    </div>
  );
}
