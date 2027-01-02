"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  calcPrice,
  DEPOSIT_AMOUNT,
  DESK_TYPE,
  ENVELOPE_MODES,
  EVENT,
  isBothSidePlan,
  isEventShowing,
  guestsForPlanSwitch,
  ONSITE_CASH_ONLY_NOTE,
  PAYMENT_TYPES,
  PLAN_ORDER,
  PLANS,
  SIDE_LABEL,
  sideForPlan,
  testPrice,
  TIME_SLOTS,
  TRAVEL_REGIONS,
  travelRegionLabel,
  travelRegionOf,
  won,
  type EnvelopeMode,
  type OneSide,
  type PaymentType,
  type PayMethod,
  type PlanKey,
  type PublicPlanKey,
} from "@/lib/plans";
import { firstBookableDate, isBookableDow, maxBookingDate, minBookingDate } from "@/lib/booking-calendar";
import { fontDisplay, fontSerif } from "@/lib/style";
import { formatPhoneInput } from "@/lib/phone";
import { requestDepositPayment } from "@/lib/portone-client";
import { stashPendingPurchase, trackFunnel, trackPurchase, trackReservationClose, type FunnelStep } from "@/lib/analytics";
import type {
  AvailabilityResponse,
  ConfirmReservationResponse,
  CreateReservationResponse,
} from "@/lib/reservation-types";
import { SOURCE_OPTIONS, SOURCE_OTHER, sourceFromParam } from "@/lib/reservation-types";

const FIXED_PAY_METHOD: PayMethod = "신용카드";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ModalState {
  plan: PlanKey;
  y: number;
  m: number;
  date: number | null;
  time: string | null;
  guests: number;
  extraButlers: number;
  paymentType: PaymentType;
  side: OneSide | null;
  name: string;
  phone: string;
  email: string;
  venue: string;
  /** TRAVEL_REGIONS의 key, 고르기 전엔 "" */
  region: string;
  envelope: EnvelopeMode | null;
  memo: string;
  source: string; // SOURCE_OPTIONS 중 하나, "기타", 또는 ""(선택 안 함)
  sourceEtc: string;
  agreeTerms: boolean;
  agreeRefund: boolean;
  agreePrivacy: boolean;
  privacyOpen: boolean;
  doc: "terms" | "privacy";
  phase: "form" | "submitting" | "done";
  bookingNo: string;
  error: string | null;
}

function initialState(plan: PlanKey): ModalState {
  const first = firstBookableDate();
  return {
    plan,
    y: first.getFullYear(),
    m: first.getMonth() + 1,
    date: null,
    time: null,
    guests: guestsForPlanSwitch(plan, 250),
    extraButlers: 0,
    paymentType: "full",
    side: null,
    name: "",
    phone: "",
    email: "",
    venue: "",
    region: "",
    envelope: null,
    memo: "",
    source: "",
    sourceEtc: "",
    agreeTerms: false,
    agreeRefund: false,
    agreePrivacy: false,
    privacyOpen: false,
    doc: "privacy",
    phase: "form",
    bookingNo: "",
    error: null,
  };
}

const disabledChipStyle: CSSProperties = {
  padding: "12px 6px",
  textAlign: "center",
  fontSize: 14,
  borderRadius: 3,
  cursor: "not-allowed",
  userSelect: "none",
  background: "#F1E7EA",
  color: "#C3AEB5",
  border: "1px solid #E9DADF",
  textDecoration: "line-through",
};

const chipStyle = (on: boolean): CSSProperties => ({
  padding: "12px 6px",
  textAlign: "center",
  fontSize: 14,
  borderRadius: 3,
  cursor: "pointer",
  userSelect: "none",
  transition: "all .2s ease",
  background: on ? "#33232A" : "#FFFFFF",
  color: on ? "#FFFFFF" : "#473A3F",
  border: "1px solid " + (on ? "#33232A" : "#E2CDD4"),
});

export function ReservationModal({
  open,
  plan,
  test = false,
  testKey = "",
  onClose,
  onPlanChange,
}: {
  open: boolean;
  plan: PlanKey;
  test?: boolean;
  testKey?: string;
  onClose: () => void;
  onPlanChange: (p: PlanKey) => void;
}) {
  const [state, setState] = useState<ModalState>(() => initialState(plan));
  const prevPlanProp = useRef(plan);
  // 고른 날짜에 이미 잡힌 예약 앞뒤로 고를 수 없는 시간 칩. key = "YYYY-MM-DD"
  const [blocked, setBlocked] = useState<{ key: string; slots: string[] }>({ key: "", slots: [] });

  const patch = (
    p: Partial<ModalState> | ((s: ModalState) => Partial<ModalState>)
  ) => setState((s) => ({ ...s, ...(typeof p === "function" ? p(s) : p) }));

  // 링크의 ?src= 값(인스타 프로필 링크 등)을 처음 들어온 순간 저장해 두었다가, 예약창의 "알게 된 경로"를 미리 채운다.
  useEffect(() => {
    try {
      const fromUrl = sourceFromParam(new URLSearchParams(window.location.search).get("src"));
      if (fromUrl) sessionStorage.setItem("wb_src", fromUrl);
      const saved = fromUrl || sessionStorage.getItem("wb_src") || "";
      if (saved) setState((s) => (s.source ? s : { ...s, source: saved }));
    } catch {
      /* 저장소를 못 쓰는 환경이면 고객이 직접 고른다 */
    }
  }, []);

  function pick(p: PlanKey) {
    patch((s) => ({ plan: p, guests: guestsForPlanSwitch(p, s.guests) }));
  }

  useEffect(() => {
    if (plan !== prevPlanProp.current) {
      pick(plan);
      prevPlanProp.current = plan;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // ── 예약 퍼널 이벤트 (테스트 예약 창은 제외) ──
  // 창을 열 때마다 새로 세고, 단계마다 한 번만 보낸다. 닫을 때 결제를 끝내지 않았으면 마지막 단계를 보낸다.
  const funnelSent = useRef<Set<FunnelStep>>(new Set());
  const funnelLast = useRef<string>("open");
  const phaseRef = useRef(state.phase);
  phaseRef.current = state.phase;
  const wasOpen = useRef(false);
  function funnel(step: FunnelStep, params: Record<string, string | number> = {}) {
    if (test || funnelSent.current.has(step)) return;
    funnelSent.current.add(step);
    if (step !== "form_blocked" && step !== "pay_fail") funnelLast.current = step;
    trackFunnel(step, { plan: state.plan, ...params });
  }
  useEffect(() => {
    if (open && !wasOpen.current) {
      funnelSent.current = new Set();
      funnelLast.current = "open";
    } else if (!open && wasOpen.current && !test && phaseRef.current === "form") {
      trackReservationClose(funnelLast.current, state.plan);
    }
    wasOpen.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (open && state.date && state.time) funnel("date_select");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state.date, state.time]);
  const anyInfo = !!(state.name.trim() || state.phone.trim() || state.email.trim() || state.venue.trim());
  useEffect(() => {
    if (open && anyInfo) funnel("info_start");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, anyInfo]);

  const dateKey = state.date
    ? `${state.y}-${String(state.m).padStart(2, "0")}-${String(state.date).padStart(2, "0")}`
    : "";

  useEffect(() => {
    if (!open || !dateKey) return;
    let cancelled = false;
    fetch(`/api/availability?date=${dateKey}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<AvailabilityResponse>) : { blocked: [] }))
      .catch((): AvailabilityResponse => ({ blocked: [] }))
      .then((res) => {
        if (cancelled) return;
        setBlocked({ key: dateKey, slots: res.blocked });
        // 이미 고른 시간이 막힌 시간대면 선택을 풀어 다시 고르게 한다.
        setState((s) => (s.time && res.blocked.includes(s.time) ? { ...s, time: null } : s));
      });
    return () => {
      cancelled = true;
    };
  }, [open, dateKey]);

  function shiftMonth(d: number) {
    patch((s) => {
      let y = s.y;
      let m = s.m + d;
      if (m > 12) {
        m = 1;
        y++;
      }
      if (m < 1) {
        m = 12;
        y--;
      }
      return { y, m, date: null };
    });
  }

  function handleClose() {
    onClose();
    if (state.phase === "done") {
      patch(initialState(state.plan));
    }
  }

  if (!open) return null;

  const P = PLANS[state.plan];
  const oneSide = !isBothSidePlan(state.plan);
  const side = sideForPlan(state.plan, state.side);
  const deskLabel = side === "both" && state.plan in DESK_TYPE ? DESK_TYPE[state.plan as PublicPlanKey] : side ? SIDE_LABEL[side] : "선택해 주세요";
  const blockedSlots = blocked.key === dateKey ? blocked.slots : [];
  const eventShowing = isEventShowing();
  const region = travelRegionOf(state.region);
  const price = test
    ? testPrice(state.paymentType)
    : calcPrice(state.plan, state.guests, state.extraButlers, state.paymentType, region?.bookable ? region.fee : 0);
  const eventApplied = !test && price.base < price.listBase;
  const filled = !!(
    state.date &&
    state.time &&
    (!oneSide || state.side) &&
    state.name.trim() &&
    state.phone.trim() &&
    EMAIL_RE.test(state.email.trim()) &&
    region?.bookable &&
    state.venue.trim() &&
    state.envelope
  );
  const agreed = state.agreeTerms && state.agreeRefund && state.agreePrivacy;
  const ready = filled && agreed;

  const minDate = minBookingDate();
  const maxDate = maxBookingDate();
  const first = new Date(state.y, state.m - 1, 1);
  const start = first.getDay();
  const totalDays = new Date(state.y, state.m, 0).getDate();
  const canPrevMonth = first > new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const canNextMonth = first < new Date(maxDate.getFullYear(), maxDate.getMonth(), 1);

  const days: { key: string; label: string; style: CSSProperties; onClick: (() => void) | null }[] = [];
  for (let i = 0; i < start; i++) {
    days.push({ key: "b" + i, label: "", style: { height: 42 }, onClick: null });
  }
  for (let d = 1; d <= totalDays; d++) {
    const dt = new Date(state.y, state.m - 1, d);
    const dow = dt.getDay();
    const bookable = isBookableDow(dt);
    const inRange = dt >= minDate && dt <= maxDate;
    const open = bookable && inRange;
    const sel = state.date === d && open;
    days.push({
      key: "d" + d,
      label: String(d),
      onClick: open ? () => patch({ date: d }) : null,
      style: {
        height: 42,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 14,
        borderRadius: 3,
        userSelect: "none",
        cursor: open ? "pointer" : "default",
        background: sel ? "#33232A" : open ? "#FFFFFF" : bookable ? "#EADDE1" : "transparent",
        border: "1px solid " + (sel ? "#33232A" : open ? "#E7D5DA" : bookable ? "#E0CDD3" : "transparent"),
        color: sel ? "#FFFFFF" : !open ? "#C3AEB5" : dow === 0 ? "#C0607F" : "#8A9BB0",
        transition: "background .2s ease, border-color .2s ease, color .2s ease",
      },
    });
  }

  const whenLabel = state.date
    ? `${state.y}년 ${state.m}월 ${state.date}일${state.time ? " " + state.time : ""}`
    : "날짜를 선택해 주세요";

  async function submit() {
    if (state.phase === "submitting") return;
    funnel("submit_click");

    const miss: string[] = [];
    if (!state.date) miss.push("예식 날짜");
    if (!state.time) miss.push("예식 시간");
    if (oneSide && !state.side) miss.push("신랑측 · 신부측 선택");
    if (!state.name.trim()) miss.push(oneSide ? "예약자 성함" : "신랑 · 신부 성함");
    if (!state.phone.trim()) miss.push("연락처");
    if (!state.email.trim()) miss.push("이메일");
    else if (!EMAIL_RE.test(state.email.trim())) miss.push("이메일 (형식을 확인해 주세요)");
    if (!region) miss.push("예식장 지역");
    else if (!region.bookable) miss.push(`예식장 지역 (${region.name}은 홈페이지 예약이 어려워 문의로 안내드립니다)`);
    if (!state.venue.trim()) miss.push("예식장 · 홀 이름");
    if (!state.envelope) miss.push("봉투 처리 방식 (밀봉 · 개봉 집계)");
    if (miss.length) {
      funnel("form_blocked", { reason: "missing" });
      window.alert("아래 항목을 입력해 주세요.\n\n· " + miss.join("\n· "));
      return;
    }
    const need: string[] = [];
    if (!state.agreeTerms) need.push("이용약관 동의");
    if (!state.agreeRefund) need.push("취소·환불 기준 확인");
    if (!state.agreePrivacy) need.push("개인정보 수집·이용 동의");
    if (need.length) {
      funnel("form_blocked", { reason: "agree" });
      window.alert("아래 필수 항목에 동의해 주세요.\n\n· " + need.join("\n· "));
      return;
    }

    patch({ phase: "submitting", error: null });
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: state.plan,
          year: state.y,
          month: state.m,
          day: state.date,
          time: state.time,
          name: state.name,
          side: oneSide ? state.side : null,
          phone: state.phone,
          email: state.email,
          venue: state.venue,
          region: state.region,
          envelopeMode: state.envelope,
          memo: state.memo,
          source: state.source === SOURCE_OTHER ? (state.sourceEtc.trim() ? `기타: ${state.sourceEtc.trim()}` : "기타") : state.source,
          guests: state.guests,
          extraButlers: state.extraButlers,
          payMethod: FIXED_PAY_METHOD,
          paymentType: state.paymentType,
          test,
          testKey,
        }),
      });
      const created = (await res.json()) as CreateReservationResponse & { message?: string };
      if (!res.ok || !created.id) {
        throw new Error(created.message || "예약 생성에 실패했습니다.");
      }

      const returnUrl = new URL("/reservation/return", window.location.origin);
      returnUrl.searchParams.set("rid", created.id);
      returnUrl.searchParams.set("paymentId", created.paymentId);

      const purchase = {
        bookingNo: created.bookingNo,
        amount: created.amount,
        plan: state.plan,
        paymentType: state.paymentType,
        test,
      };
      stashPendingPurchase(created.id, purchase);
      funnel("pay_window");

      const payResult = await requestDepositPayment({
        paymentId: created.paymentId,
        orderName: created.orderName,
        amount: created.amount,
        payMethod: FIXED_PAY_METHOD,
        customerName: state.name,
        customerPhone: state.phone,
        customerEmail: state.email,
        redirectUrl: returnUrl.toString(),
      });
      if (!payResult.ok) {
        funnel("pay_fail", { where: "window" });
        throw new Error(payResult.message || "결제가 취소되었습니다.");
      }

      const confirmRes = await fetch(`/api/reservations/${created.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: created.paymentId }),
      });
      const confirmed = (await confirmRes.json()) as ConfirmReservationResponse;
      if (!confirmed.ok) {
        throw new Error(confirmed.message || "결제 확인에 실패했습니다.");
      }

      trackPurchase({ ...purchase, bookingNo: confirmed.bookingNo || created.bookingNo });
      patch({ phase: "done", bookingNo: confirmed.bookingNo || created.bookingNo, error: null });
    } catch (err) {
      patch({
        phase: "form",
        error: err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.",
      });
    }
  }

  function reset() {
    patch((s) => ({ ...initialState(s.plan), guests: s.guests, extraButlers: s.extraButlers, paymentType: s.paymentType }));
  }

  const submitLabel =
    state.phase === "submitting"
      ? "결제 진행 중..."
      : ready
        ? state.paymentType === "full"
          ? `전액 ${won(price.deposit)} 결제하기`
          : `예약금 ${won(price.deposit)} 결제하기`
        : filled
          ? "필수 항목에 동의해 주세요"
          : "날짜 · 시간 · 정보를 입력해 주세요";

  const submitStyle: CSSProperties = {
    width: "100%",
    padding: 18,
    borderRadius: 999,
    border: "none",
    fontSize: 16,
    fontWeight: 500,
    cursor: state.phase === "submitting" ? "default" : "pointer",
    transition: "all .25s ease",
    background: ready ? "#33232A" : "#DCC4CC",
    color: ready ? "#F3E9EB" : "#6B5A60",
    opacity: state.phase === "submitting" ? 0.7 : 1,
  };

  return (
    <>
    <div
      data-testid="reservation-modal"
      onClick={handleClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(18,18,18,0.66)",
        backdropFilter: "blur(4px)",
        overflowY: "auto",
        padding: "clamp(16px,4vw,48px) clamp(12px,3vw,20px)",
        fontFamily: "var(--font-sans), sans-serif",
        color: "#33232A",
      }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 1060, margin: "0 auto", position: "relative" }}>
        <div data-mq="modal-head" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20, marginBottom: 22 }}>
          <div style={{ minWidth: 0, paddingRight: 52 }}>
            <p style={{ fontFamily: fontDisplay, fontSize: 13, letterSpacing: "0.4em", color: "#E9CAD1", margin: "0 0 10px", display: "flex", alignItems: "center", gap: 10 }}>
              RESERVATION
              {test && (
                <span style={{ fontFamily: "var(--font-sans), sans-serif", letterSpacing: 0, background: "#B0304A", color: "#fff", fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999 }}>
                  TEST · 1,000원
                </span>
              )}
            </p>
            <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(22px,5vw,30px)", fontWeight: 600, margin: "0 0 8px", color: "#FFFFFF", letterSpacing: "-0.02em" }}>
              온라인 예약 · 결제
            </h2>
            <p style={{ fontSize: 14, lineHeight: 1.8, color: "#D8C3C9", margin: 0 }}>
              날짜와 시간을 고르고 결제까지 3분이면 끝납니다.
            </p>
          </div>
          <button
            data-mq="modal-close"
            onClick={handleClose}
            className="modal-close-hover"
            style={{
              flex: "none",
              width: 44,
              height: 44,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.4)",
              background: "transparent",
              color: "#FFFFFF",
              fontSize: 20,
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        <div style={{ background: "#F3E9EB", borderRadius: 6, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}>
          {state.phase !== "done" && (
            <div data-mq="split" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)" }}>
              <div data-mq="split-left" style={{ padding: "clamp(26px,5vw,44px) clamp(18px,4.5vw,40px)", borderRight: "1px solid #E7D5DA" }}>
                <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "#A9647E", marginBottom: 16 }}>STEP 1 · 요금제</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 8 }}>
                  {PLAN_ORDER.map((k) => (
                    <div
                      key={k}
                      onClick={() => {
                        pick(k);
                        onPlanChange(k);
                      }}
                      style={{ ...chipStyle(state.plan === k), padding: "11px 4px" }}
                    >
                      <span style={{ display: "block", whiteSpace: "nowrap" }}>{PLANS[k].name}</span>
                      <span style={{ display: "block", fontSize: 11, marginTop: 3, whiteSpace: "nowrap", opacity: 0.75 }}>{DESK_TYPE[k]}</span>
                    </div>
                  ))}
                </div>
                {eventShowing && !test && (
                  <p style={{ fontSize: 12.5, lineHeight: 1.7, color: "#8E3F5F", margin: "12px 0 0" }}>
                    {EVENT.name} · {EVENT.label}하시면 예식일과 관계없이 이벤트가로 결제됩니다. (밀봉 · 개봉 집계 모두 적용)
                  </p>
                )}

                <div style={{ height: 1, background: "#E7D5DA", margin: "32px 0" }} />

                <div
                  data-mq="cal-head"
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 20 }}
                >
                  <span style={{ fontSize: 13, letterSpacing: "0.2em", color: "#A9647E" }}>STEP 2 · 예식 날짜</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button
                      onClick={() => canPrevMonth && shiftMonth(-1)}
                      disabled={!canPrevMonth}
                      className="round-nav-hover"
                      style={{ ...navBtnStyle, opacity: canPrevMonth ? 1 : 0.35, cursor: canPrevMonth ? "pointer" : "default" }}
                    >
                      ‹
                    </button>
                    <span style={{ fontFamily: fontSerif, fontSize: 17, minWidth: 104, textAlign: "center", whiteSpace: "nowrap" }}>
                      {state.y}년 {state.m}월
                    </span>
                    <button
                      onClick={() => canNextMonth && shiftMonth(1)}
                      disabled={!canNextMonth}
                      className="round-nav-hover"
                      style={{ ...navBtnStyle, opacity: canNextMonth ? 1 : 0.35, cursor: canNextMonth ? "pointer" : "default" }}
                    >
                      ›
                    </button>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginBottom: 8 }}>
                  {["일", "월", "화", "수", "목", "금", "토"].map((d, i) => (
                    <div
                      key={d}
                      style={{
                        textAlign: "center",
                        fontSize: 12,
                        padding: "6px 0",
                        color: i === 0 ? "#C0607F" : i === 6 ? "#8A9BB0" : "#9A8189",
                      }}
                    >
                      {d}
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6 }}>
                  {days.map((day) => (
                    <div key={day.key} onClick={day.onClick ?? undefined} style={day.style}>
                      {day.label}
                    </div>
                  ))}
                </div>

                <div style={{ height: 1, background: "#E7D5DA", margin: "32px 0" }} />

                <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "#A9647E", marginBottom: 16 }}>STEP 3 · 예식 시간</div>
                <p style={{ fontSize: 13, lineHeight: 1.6, color: "#7A6670", margin: "0 0 14px" }}>
                  예식 <b style={{ color: "#A9647E" }}>시작 시간</b>을 선택해 주세요. 버틀러가 예식 1시간 전에 도착해 축의대 접수를 준비하고 진행합니다. (예: 12:00 예식이면 11:00 도착)
                </p>
                <div data-mq="slots" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(96px,1fr))", gap: 8 }}>
                  {TIME_SLOTS.map((t) =>
                    blockedSlots.includes(t) ? (
                      <div key={t} aria-disabled="true" title="예약이 마감된 시간입니다" style={disabledChipStyle}>
                        {t}
                      </div>
                    ) : (
                      <div key={t} onClick={() => patch({ time: t })} style={chipStyle(state.time === t)}>
                        {t}
                      </div>
                    )
                  )}
                </div>

                <div style={{ height: 1, background: "#E7D5DA", margin: "32px 0" }} />

                <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "#A9647E", marginBottom: 16 }}>STEP 4 · 예식 정보</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 14 }}>
                  {oneSide && (
                    <div style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                      신랑측 · 신부측
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                        {(["groom", "bride"] as const).map((s) => (
                          <div key={s} onClick={() => patch({ side: s })} style={chipStyle(state.side === s)}>
                            {SIDE_LABEL[s]}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <label style={fieldLabelStyle}>
                    {oneSide ? "예약자 성함" : "신랑 · 신부 성함"}
                    <input
                      value={state.name}
                      onChange={(e) => patch({ name: e.target.value })}
                      placeholder={oneSide ? "이서연" : "김민준 · 이서연"}
                      className="field-focus"
                      style={fieldInputStyle}
                    />
                  </label>
                  <label style={fieldLabelStyle}>
                    연락처
                    <input
                      value={state.phone}
                      onChange={(e) => patch({ phone: formatPhoneInput(e.target.value) })}
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="010-0000-0000"
                      className="field-focus"
                      style={fieldInputStyle}
                    />
                  </label>
                  <label style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 6 }}>
                      이메일 <span style={{ fontSize: 12, color: "#9A8189" }}>결제 영수증이 발송됩니다.</span>
                    </span>
                    <input
                      type="email"
                      value={state.email}
                      onChange={(e) => patch({ email: e.target.value })}
                      placeholder="name@example.com"
                      className="field-focus"
                      style={fieldInputStyle}
                    />
                  </label>
                  <label style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 6 }}>
                      예식장 지역 <span style={{ fontSize: 12, color: "#9A8189" }}>서울·경기·인천은 출장비가 없습니다.</span>
                    </span>
                    <select value={state.region} onChange={(e) => patch({ region: e.target.value })} className="field-focus" style={fieldInputStyle}>
                      <option value="">지역을 선택해 주세요</option>
                      {TRAVEL_REGIONS.map((r) => (
                        <option key={r.key} value={r.key}>{travelRegionLabel(r)}</option>
                      ))}
                    </select>
                    {region && !region.bookable && (
                      <span style={{ fontSize: 12, color: "#8E3F5F", lineHeight: 1.6 }}>
                        {region.name} 예식은 홈페이지 예약이 어렵습니다. 카카오톡 채널로 문의해 주시면 가능 여부와 비용을 안내드립니다.
                      </span>
                    )}
                  </label>
                  <label style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                    예식장 · 홀 이름
                    <input
                      value={state.venue}
                      onChange={(e) => patch({ venue: e.target.value })}
                      placeholder="그랜드컨벤션 3층 그레이스홀"
                      className="field-focus"
                      style={fieldInputStyle}
                    />
                  </label>
                  <div style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 6 }}>
                      봉투 처리 방식 <span style={{ fontSize: 12, color: "#9A8189" }}>둘 다 무료 · 예식 7일 전 사전 통화까지 바꿀 수 있습니다.</span>
                    </span>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                      {(["sealed", "opened"] as const).map((m) => (
                        <div key={m} onClick={() => patch({ envelope: m })} style={{ ...chipStyle(state.envelope === m), padding: "12px 10px", lineHeight: 1.5 }}>
                          <div style={{ fontWeight: 500 }}>{ENVELOPE_MODES[m].name}</div>
                          <div style={{ fontSize: 11.5, opacity: 0.8, marginTop: 2 }}>{ENVELOPE_MODES[m].desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <label style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 6 }}>
                      웨딩버틀러를 어떻게 알게 되셨나요? <span style={{ fontSize: 12, color: "#9A8189" }}>(선택)</span>
                    </span>
                    <select value={state.source} onChange={(e) => patch({ source: e.target.value })} className="field-focus" style={fieldInputStyle}>
                      <option value="">선택 안 함</option>
                      {SOURCE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                      <option value={SOURCE_OTHER}>{SOURCE_OTHER} (직접 입력)</option>
                    </select>
                    {state.source === SOURCE_OTHER && (
                      <input value={state.sourceEtc} onChange={(e) => patch({ sourceEtc: e.target.value })} maxLength={40} placeholder="알게 된 경로를 적어 주세요." className="field-focus" style={{ ...fieldInputStyle, marginTop: 8 }} />
                    )}
                  </label>
                  <label style={{ ...fieldLabelStyle, gridColumn: "1 / -1" }}>
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 6 }}>
                      요청 사항 <span style={{ fontSize: 12, color: "#9A8189" }}>(선택)</span>
                    </span>
                    <textarea
                      value={state.memo}
                      onChange={(e) => patch({ memo: e.target.value })}
                      maxLength={500}
                      rows={3}
                      placeholder="전달하실 내용이 있으면 남겨 주세요. (예: 축의대 위치, 연락 가능한 시간)"
                      className="field-focus"
                      style={{ ...fieldInputStyle, resize: "vertical", fontFamily: "inherit", lineHeight: 1.6 }}
                    />
                  </label>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,150px),1fr))", gap: 14, marginTop: 18 }}>
                  <div style={numFieldLabelStyle}>
                    예상 하객 수
                    <div style={stepperWrapStyle}>
                      <button
                        onClick={() => patch((s) => ({ guests: Math.max(50, s.guests - 10) }))}
                        className="stepper-btn-hover"
                        style={stepperBtnStyle}
                      >
                        −
                      </button>
                      <div style={stepperValueStyle}>{state.guests.toLocaleString("ko-KR")}명</div>
                      <button
                        onClick={() => patch((s) => ({ guests: s.guests + 10 }))}
                        className="stepper-btn-hover"
                        style={stepperBtnStyle}
                      >
                        ＋
                      </button>
                    </div>
                  </div>
                  <div style={numFieldLabelStyle}>
                    <span style={{ whiteSpace: "nowrap" }}>
                      버틀러 추가 <span style={{ color: "#9A8189", fontSize: 11.5 }}>(1명 10만원)</span>
                    </span>
                    <div style={stepperWrapStyle}>
                      <button
                        onClick={() => patch((s) => ({ extraButlers: Math.max(0, s.extraButlers - 1) }))}
                        className="stepper-btn-hover"
                        style={stepperBtnStyle}
                      >
                        −
                      </button>
                      <div style={stepperValueStyle}>{state.extraButlers}명</div>
                      <button
                        onClick={() => patch((s) => ({ extraButlers: Math.min(6, s.extraButlers + 1) }))}
                        className="stepper-btn-hover"
                        style={stepperBtnStyle}
                      >
                        ＋
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ padding: "clamp(26px,5vw,44px) clamp(18px,4.5vw,36px)", background: "#E9CAD1", display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "#A9647E", marginBottom: 22 }}>예약 내역</div>
                <div style={{ fontFamily: fontSerif, fontSize: 22, fontWeight: 600, marginBottom: 6 }}>{P.name}</div>
                <div style={{ fontSize: 13, color: "#6B5A60", lineHeight: 1.8, marginBottom: 26 }}>{P.desc}</div>

                <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: "22px 0", borderTop: "1px solid #DCC4CC", borderBottom: "1px solid #DCC4CC" }}>
                  <SummaryRow label="예식 일시" value={whenLabel} />
                  <SummaryRow label="축의대" value={deskLabel} />
                  <SummaryRow label="예식장" value={[region?.name, state.venue.trim()].filter(Boolean).join(" · ") || "미입력"} />
                  <SummaryRow label="봉투 처리" value={state.envelope ? ENVELOPE_MODES[state.envelope].name : "선택해 주세요"} />
                  <SummaryRow label="배정 버틀러" value={`${P.butlers + state.extraButlers}명`} />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "22px 0", borderBottom: "1px solid #DCC4CC" }}>
                  {eventApplied ? (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                      <span style={{ fontSize: 13, color: "#6B5A60" }}>
                        기본 요금 <span style={{ fontSize: 11.5, color: "#8E3F5F" }}>연말 이벤트가</span>
                      </span>
                      <span style={{ fontSize: 14, color: "#33232A", fontWeight: 500, textAlign: "right" }}>
                        <span style={{ fontSize: 12.5, color: "#A8959B", textDecoration: "line-through", marginRight: 6 }}>{won(price.listBase)}</span>
                        {won(price.base)}
                      </span>
                    </div>
                  ) : (
                    <SummaryRow label="기본 요금" value={won(price.base)} />
                  )}
                  <SummaryRow label="버틀러 추가" value={price.extraButlerAmount ? "+ " + won(price.extraButlerAmount) : "-"} />
                  <SummaryRow label="출장비" value={price.travelFee ? "+ " + won(price.travelFee) : region?.bookable ? "없음" : "-"} />
                </div>

                <div style={{ padding: "20px 0 0" }}>
                  <div style={{ fontSize: 13, color: "#6B5A60", marginBottom: 10 }}>결제 방식</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {(["full", "deposit"] as PaymentType[]).map((t) => {
                      const on = state.paymentType === t;
                      return (
                        <label
                          key={t}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 10,
                            padding: "12px 14px",
                            borderRadius: 3,
                            cursor: "pointer",
                            background: on ? "#FFFFFF" : "rgba(255,255,255,0.45)",
                            border: "1px solid " + (on ? "#33232A" : "#DCC4CC"),
                          }}
                        >
                          <input
                            type="radio"
                            name="paymentType"
                            checked={on}
                            onChange={() => patch({ paymentType: t })}
                            style={{ margin: "3px 0 0", flex: "none", accentColor: "#A9647E", cursor: "pointer" }}
                          />
                          <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                            <span style={{ fontSize: 14, color: "#33232A", fontWeight: 500 }}>{PAYMENT_TYPES[t].name}</span>
                            <span style={{ fontSize: 12, color: "#6B5A60", lineHeight: 1.6 }}>
                              {t === "deposit"
                                ? `오늘 예약금 ${won(DEPOSIT_AMOUNT)} 결제 · 나머지는 예식 당일 현장 결제`
                                : "오늘 총 금액을 한 번에 결제 · 현장 결제 0원"}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "20px 0 0" }}>
                  <span style={{ fontSize: 13, color: "#9A8189" }}>총 금액</span>
                  <span style={{ fontSize: 14, color: "#6B5A60" }}>{won(price.total)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 0 0" }}>
                  <span style={{ fontSize: 13, color: "#6B5A60" }}>결제 수단</span>
                  <span style={{ fontSize: 13, color: "#473A3F" }}>{FIXED_PAY_METHOD}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, padding: "10px 0 6px" }}>
                  <span style={{ fontSize: 15, color: "#473A3F", fontWeight: 500 }}>오늘 결제 금액</span>
                  <span style={{ fontFamily: fontSerif, fontSize: 30, fontWeight: 600, color: "#33232A" }}>{won(price.deposit)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, padding: "0 0 6px" }}>
                  <span style={{ fontSize: 13, color: "#6B5A60" }}>현장 결제 금액</span>
                  <span style={{ fontSize: 15, color: "#473A3F", fontWeight: 500 }}>{won(price.balance)}</span>
                </div>
                <div style={{ textAlign: "right", fontSize: 12, lineHeight: 1.7, color: "#9A8189", marginBottom: 20 }}>
                  {price.balance > 0
                    ? `부가세 포함 · 현장 결제 금액은 예식 당일 전달 직전에 결제합니다`
                    : "부가세 포함"}
                  <br />
                  {price.balance > 0
                    ? ONSITE_CASH_ONLY_NOTE
                    : "기준 인원 초과 식권이 생기면 그 금액만 당일 현장에서 현금으로 정산합니다."}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 16 }}>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12.5, lineHeight: 1.7, color: "#473A3F", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={state.agreeTerms}
                      onChange={() => patch((s) => ({ agreeTerms: !s.agreeTerms }))}
                      style={{ width: 14, height: 14, margin: "3px 0 0", flex: "none", accentColor: "#A9647E", cursor: "pointer" }}
                    />
                    <span>
                      [필수] 이용약관에 동의합니다.{" "}
                      <a
                        onClick={() => patch({ privacyOpen: true, doc: "terms" })}
                        className="privacy-link-hover"
                        style={{ color: "#8E4E67", textDecoration: "underline", cursor: "pointer", whiteSpace: "nowrap" }}
                      >
                        전문 보기
                      </a>
                    </span>
                  </label>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12.5, lineHeight: 1.7, color: "#473A3F", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={state.agreeRefund}
                      onChange={() => patch((s) => ({ agreeRefund: !s.agreeRefund }))}
                      style={{ width: 14, height: 14, margin: "3px 0 0", flex: "none", accentColor: "#A9647E", cursor: "pointer" }}
                    />
                    <span>
                      [필수] 취소·환불 기준을 확인했습니다.
                      <br />
                      <span style={{ color: "#6B5A60" }}>7일 전까지 전액 · 6~3일 전 50% · 2일 전~당일 30% 환불 (결제한 금액 기준)</span>
                    </span>
                  </label>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12.5, lineHeight: 1.7, color: "#473A3F", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={state.agreePrivacy}
                      onChange={() => patch((s) => ({ agreePrivacy: !s.agreePrivacy }))}
                      style={{ width: 14, height: 14, margin: "3px 0 0", flex: "none", accentColor: "#A9647E", cursor: "pointer" }}
                    />
                    <span>
                      [필수] 개인정보 수집·이용에 동의합니다.{" "}
                      <a
                        onClick={() => patch({ privacyOpen: true, doc: "privacy" })}
                        className="privacy-link-hover"
                        style={{ color: "#8E4E67", textDecoration: "underline", cursor: "pointer", whiteSpace: "nowrap" }}
                      >
                        전문 보기
                      </a>
                    </span>
                  </label>
                </div>
                <button onClick={submit} disabled={state.phase === "submitting"} style={submitStyle}>
                  {submitLabel}
                </button>
                {state.error && (
                  <p style={{ fontSize: 13, lineHeight: 1.7, color: "#B0304A", margin: "12px 0 0" }}>{state.error}</p>
                )}
                <p style={{ fontSize: 12, lineHeight: 1.8, color: "#9A8189", margin: "16px 0 0" }}>
                  {price.balance > 0
                    ? `오늘은 예약금 ${won(price.deposit)}만 카드로 결제하고, 남은 ${won(price.balance)}은 예식 당일 전달 직전 현장에서 현금으로 결제합니다.`
                    : "총 금액을 오늘 카드로 한 번에 결제하며, 현장에서 결제할 금액은 없습니다."}
                </p>
              </div>
            </div>
          )}

          {state.phase === "done" && (
            <div style={{ padding: "clamp(50px,9vw,80px) clamp(20px,5vw,40px)", textAlign: "center" }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: "50%",
                  background: "#A9647E",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 26px",
                  fontSize: 26,
                }}
              >
                ✓
              </div>
              <h3 style={{ fontFamily: fontSerif, fontSize: 28, fontWeight: 600, margin: "0 0 14px" }}>예약이 확정되었습니다</h3>
              <p style={{ fontSize: 15, lineHeight: 1.9, color: "#6B5A60", margin: "0 0 32px" }}>
                예약확인서를 알림톡과 이메일로 보내드렸습니다. 내용이 신청과 다르면 바로 알려 주세요.
                <br />예식 7일 전 담당 매니저가 연락드립니다.
              </p>
              <div
                style={{
                  display: "inline-flex",
                  flexDirection: "column",
                  gap: 12,
                  background: "#E9CAD1",
                  padding: "28px clamp(22px,5vw,40px)",
                  borderRadius: 4,
                  textAlign: "left",
                  minWidth: "min(320px,100%)",
                }}
              >
                <SummaryRow label="예약번호" value={state.bookingNo} wide />
                <SummaryRow label="요금제" value={P.name} wide />
                {side && <SummaryRow label="축의대" value={deskLabel} wide />}
                <SummaryRow label="예식 일시" value={whenLabel} wide />
                <SummaryRow label="결제 방식" value={PAYMENT_TYPES[state.paymentType].name} wide />
                <SummaryRow label="결제한 금액" value={won(price.deposit)} wide />
                <SummaryRow label="현장 결제 금액" value={won(price.balance)} wide />
              </div>
              <div style={{ marginTop: 30, display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <button onClick={reset} className="round-nav-hover" style={outlineBtnStyle}>
                  다시 예약하기
                </button>
                <button onClick={handleClose} className="btn-dark-hover" style={darkBtnStyle}>
                  닫기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    {state.privacyOpen && (
      <div
        onClick={() => patch({ privacyOpen: false })}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 320,
          background: "rgba(28,18,22,0.6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "clamp(10px,3vw,40px)",
          fontFamily: "var(--font-sans), sans-serif",
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: 880,
            height: "min(90vh,100%)",
            background: "#FFFFFF",
            borderRadius: 6,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              padding: "16px 20px",
              borderBottom: "1px solid #EBDCE0",
              flex: "0 0 auto",
            }}
          >
            <div style={{ fontFamily: fontSerif, fontSize: 15, fontWeight: 600, color: "#33232A" }}>
              {state.doc === "terms" ? "서비스 이용약관" : "개인정보처리방침"}
            </div>
            <button
              onClick={() => patch({ privacyOpen: false })}
              className="round-nav-hover"
              style={{ border: "1px solid #E2CDD4", background: "#FFFFFF", color: "#6B5A60", borderRadius: 999, padding: "8px 18px", fontSize: 13, cursor: "pointer" }}
            >
              닫기
            </button>
          </div>
          <iframe
            src={state.doc === "terms" ? "/terms" : "/privacy"}
            title={state.doc === "terms" ? "서비스 이용약관" : "개인정보처리방침"}
            style={{ flex: "1 1 auto", width: "100%", border: "none", display: "block" }}
          />
        </div>
      </div>
    )}
    </>
  );
}

function SummaryRow({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: wide ? 40 : undefined, fontSize: 14 }}>
      <span style={{ color: "#6B5A60" }}>{label}</span>
      <span style={{ color: "#33232A", textAlign: "right" }}>{value}</span>
    </div>
  );
}

const navBtnStyle: CSSProperties = {
  width: 30,
  height: 30,
  border: "1px solid #E2CDD4",
  background: "#fff",
  borderRadius: "50%",
  cursor: "pointer",
  color: "#6B5A60",
  fontSize: 14,
  lineHeight: 1,
};

const fieldLabelStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 7,
  fontSize: 13,
  color: "#6B5A60",
};

const numFieldLabelStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "flex-end",
  gap: 7,
  fontSize: 13,
  color: "#6B5A60",
};

const fieldInputStyle: CSSProperties = {
  border: "1px solid #E2CDD4",
  background: "#fff",
  borderRadius: 3,
  padding: "12px 13px",
  fontSize: 14,
  color: "#33232A",
  outline: "none",
};

const stepperWrapStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  border: "1px solid #E2CDD4",
  background: "#fff",
  borderRadius: 3,
};

const stepperBtnStyle: CSSProperties = {
  width: 42,
  height: 44,
  border: "none",
  background: "transparent",
  cursor: "pointer",
  color: "#6B5A60",
  fontSize: 16,
};

const stepperValueStyle: CSSProperties = {
  flex: 1,
  textAlign: "center",
  fontSize: 15,
  color: "#33232A",
};

const outlineBtnStyle: CSSProperties = {
  border: "1px solid #E2CDD4",
  background: "transparent",
  color: "#6B5A60",
  padding: "13px 28px",
  borderRadius: 999,
  fontSize: 14,
  cursor: "pointer",
};

const darkBtnStyle: CSSProperties = {
  border: "none",
  background: "#33232A",
  color: "#F3E9EB",
  padding: "13px 28px",
  borderRadius: 999,
  fontSize: 14,
  cursor: "pointer",
};
