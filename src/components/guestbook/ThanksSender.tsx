"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ThanksSummary } from "@/lib/guestbook/api";
import { requestDepositPayment } from "@/lib/portone-client";
import { GB } from "./ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const maskPhone = (p = "") => {
  const d = p.replace(/\D/g, "");
  return d.length >= 10 ? `${d.slice(0, 3)}-****-${d.slice(-4)}` : "";
};
const stamp = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
};

type Note = { ok: boolean; text: string } | null;
type SendResult = { ok?: number; failed?: number; channel?: string; configured?: boolean } | null;

const sec: React.CSSProperties = { borderTop: "1px solid #EEEEEE", padding: "24px 0" };
const statBox: React.CSSProperties = { flex: 1, background: GB.gray, borderRadius: 10, padding: "12px 12px", fontSize: 12, color: GB.muted, textAlign: "center" };
const btn = (primary: boolean, disabled: boolean): React.CSSProperties => ({
  width: "100%", padding: 15, borderRadius: 26, fontSize: 15, cursor: disabled ? "default" : "pointer", fontFamily: "inherit",
  border: primary ? 0 : "1px solid #CCCCCC", background: primary ? GB.pink : "#FFFFFF", color: primary ? "#FFFFFF" : GB.text, opacity: disabled ? 0.45 : 1,
});

/**
 * 방명록 메뉴 "감사 인사 보내기": 신랑신부가 직접 결제(1명당 50원, 최소 1,000원)하고 하객에게 감사 알림톡을 보낸다.
 * 내 번호로 무료 테스트(하루 3번), 결제했는데 못 받은 하객은 무료로 다시 보내기. 하객 번호는 보여 주지 않는다.
 * apiBase = 기록 주소 + /guestbook. beforePay = 고친 사진·문구가 있으면 먼저 저장
 */
export default function ThanksSender({ initial, apiBase, canSend, beforePay }: { initial: ThanksSummary; apiBase: string; canSend: boolean; beforePay: () => Promise<boolean> }) {
  const router = useRouter();
  const [t, setT] = useState(initial);
  const [busy, setBusy] = useState<"" | "test" | "pay" | "confirm" | "resend">("");
  const [note, setNote] = useState<Note>(null);
  const [email, setEmail] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const handled = useRef(false);

  useEffect(() => setT(initial), [initial]);

  async function call(action: string, body: object = {}) {
    const res = await fetch(`${apiBase}/thanks/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (data.thanks) setT(data.thanks as ThanksSummary);
    return { ok: res.ok, data };
  }

  function resultText(r: SendResult, lead: string) {
    if (!r || r.configured === false) return { ok: false, text: "결제는 확인됐어요. 발송 준비가 끝나면 아래 [다시 보내기]로 보내 주세요." };
    const ok = r.ok ?? 0;
    const failed = r.failed ?? 0;
    if (!ok && failed) return { ok: false, text: `${failed}명에게 보내지 못했어요. 번호가 잘못됐거나 수신이 막혔을 수 있어요. 계속 안 되면 웨딩버틀러로 문의해 주세요.` };
    return { ok: ok > 0 || failed === 0, text: `${lead} ${ok}명에게 감사 인사를 보냈어요.${failed ? ` ${failed}명은 보내지 못해서 아래에서 무료로 다시 보낼 수 있어요.` : ""}` };
  }

  async function confirm(paymentId: string) {
    setBusy("confirm");
    setNote({ ok: true, text: "결제를 확인하고 감사 인사를 보내는 중이에요…" });
    try {
      const { ok, data } = await call("confirm", { paymentId });
      if (!ok) return setNote({ ok: false, text: String(data.message || "결제를 확인하지 못했어요.") });
      if (data.status === "paid" && !data.result) return setNote({ ok: true, text: "결제가 확인됐어요. 보내는 중이니 잠시 뒤 새로고침해 주세요." });
      setNote(resultText(data.result as SendResult, "결제가 끝났어요."));
      router.refresh();
    } catch {
      setNote({ ok: false, text: "결제를 확인하지 못했어요. 잠시 후 [결제 확인하기]를 눌러 주세요." });
    } finally {
      setBusy("");
    }
  }

  async function quietConfirm(paymentId: string) {
    try {
      const { ok, data } = await call("confirm", { paymentId });
      if (ok && data.result) {
        setNote(resultText(data.result as SendResult, "결제가 확인됐어요."));
        router.refresh();
      }
    } catch {
      // 결제하지 않은 주문이면 그냥 둔다
    }
  }

  // 모바일 결제창에서 돌아온 경우: 주소의 paymentId로 결제를 확인하고 보낸다
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const q = new URLSearchParams(window.location.search);
    const pid = q.get("paymentId");
    if (!pid) {
      // 결제 직후 화면이 닫혀 발송이 안 됐을 수 있다: 30분 안의 결제 대기 주문은 조용히 한 번 확인한다
      if (t.pendingPaymentId && canSend) void quietConfirm(t.pendingPaymentId);
      return;
    }
    const failCode = q.get("code");
    const failMessage = q.get("message");
    for (const k of ["paymentId", "code", "message", "transactionType", "txId", "pgCode", "pgMessage"]) q.delete(k);
    const rest = q.toString();
    router.replace(window.location.pathname + (rest ? `?${rest}` : ""), { scroll: false });
    if (failCode) {
      setNote({ ok: false, text: failMessage || "결제가 완료되지 않았어요. 다시 시도해 주세요." });
      return;
    }
    void confirm(pid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function test() {
    setBusy("test");
    setNote(null);
    try {
      const { ok, data } = await call("test");
      if (!ok) return setNote({ ok: false, text: String(data.message || "테스트 발송을 하지 못했어요.") });
      setNote(data.ok ? { ok: true, text: `${maskPhone(t.payerPhone)} 번호로 테스트 감사 인사를 보냈어요. 받은 메시지를 확인해 주세요.` } : { ok: false, text: `보내지 못했어요. (${String(data.detail || "실패")})` });
    } catch {
      setNote({ ok: false, text: "테스트 발송을 하지 못했어요." });
    } finally {
      setBusy("");
    }
  }

  async function pay() {
    if (!EMAIL_RE.test(email.trim())) return setEmailErr("결제 영수증을 받을 이메일을 적어 주세요. 예: name@example.com");
    if (!window.confirm(`하객 ${t.targetCount}명에게 감사 인사를 보낼까요?\n결제 금액 ${won(t.amount)} (1명당 ${won(t.price)}, 최소 ${won(t.minAmount)})\n\n보낸 뒤에는 사진·감사 문구를 고칠 수 없어요.`)) return;
    setBusy("pay");
    setNote(null);
    try {
      if (!(await beforePay())) return;
      const { ok, data } = await call("order");
      if (!ok || !data.paymentId) return setNote({ ok: false, text: String(data.message || "결제를 시작하지 못했어요.") });
      const res = await requestDepositPayment({
        paymentId: String(data.paymentId),
        orderName: String(data.orderName || "웨딩버틀러 하객 감사 인사"),
        amount: Number(data.amount),
        payMethod: "신용카드",
        customerName: String(data.customerName || t.payerName || "신랑신부"),
        customerPhone: String(data.customerPhone || t.payerPhone || ""),
        customerEmail: email.trim(),
        redirectUrl: `${window.location.origin}${window.location.pathname}`,
      });
      if (!res.ok) return setNote({ ok: false, text: res.message || "결제가 취소되었어요." });
      setBusy("");
      await confirm(String(data.paymentId));
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "결제를 시작하지 못했어요." });
    } finally {
      setBusy((b) => (b === "pay" ? "" : b));
    }
  }

  async function resend() {
    setBusy("resend");
    setNote(null);
    try {
      const { ok, data } = await call("resend");
      if (!ok) return setNote({ ok: false, text: String(data.message || "다시 보내지 못했어요.") });
      setNote(resultText(data as SendResult, "다시 보내기:"));
      router.refresh();
    } catch {
      setNote({ ok: false, text: "다시 보내지 못했어요." });
    } finally {
      setBusy("");
    }
  }

  const off = !!busy || !canSend;

  return (
    <div style={sec}>
      <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>감사 인사 보내기</div>
      <div style={{ fontSize: 12.5, color: "#999999", marginBottom: 14, lineHeight: 1.6 }}>
        방명록에서 감사 인사 받기에 동의한 하객분께 감사 페이지를 알림톡으로 보내요. 같은 번호에는 한 번만 가고, 하객 번호는 신랑신부에게도 보이지 않아요.
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <div style={statBox}>보낼 하객<b style={{ display: "block", fontSize: 18, color: GB.text, marginTop: 2 }}>{t.targetCount}명</b></div>
        <div style={statBox}>결제 금액<b style={{ display: "block", fontSize: 18, color: GB.text, marginTop: 2 }}>{won(t.amount)}</b></div>
        <div style={statBox}>보낸 하객<b style={{ display: "block", fontSize: 18, color: GB.text, marginTop: 2 }}>{t.sentCount}명</b></div>
      </div>
      <div style={{ fontSize: 12, color: GB.muted, marginBottom: 16, lineHeight: 1.6 }}>
        1명당 {won(t.price)} · 최소 결제 {won(t.minAmount)} · 카드 결제. 보낸 뒤 방명록을 남긴 하객은 나중에 따로 결제해 보낼 수 있어요.
      </div>

      {/* 테스트 발송 */}
      <div style={{ background: GB.gray, borderRadius: 10, padding: 14, marginBottom: 16 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>먼저 내 번호로 받아 보기 (무료)</div>
        <div style={{ fontSize: 12.5, color: GB.muted, lineHeight: 1.6, marginBottom: 10 }}>
          예약하신 번호{t.payerPhone ? ` ${maskPhone(t.payerPhone)}` : ""}로 하객이 받을 메시지를 똑같이 보내요. 하루 {t.testPerDay}번까지, 오늘 {t.testLeft}번 남았어요.
        </div>
        <button type="button" disabled={off || t.testLeft <= 0} onClick={test} style={btn(false, off || t.testLeft <= 0)}>
          {busy === "test" ? "보내는 중…" : "내 번호로 테스트 보내기"}
        </button>
      </div>

      {t.targetCount > 0 && (
        <>
          <label htmlFor="thanksPayEmail" style={{ display: "block", fontSize: 13, fontWeight: 500, marginBottom: 6 }}>결제 영수증 받을 이메일</label>
          <input
            id="thanksPayEmail" type="email" inputMode="email" autoComplete="email" value={email} placeholder="name@example.com"
            onChange={(e) => { setEmail(e.target.value); setEmailErr(""); }}
            style={{ width: "100%", border: "1px solid #E5E5E5", borderRadius: 8, padding: "12px 12px", fontSize: 16, fontFamily: "inherit", boxSizing: "border-box", marginBottom: emailErr ? 6 : 12 }}
          />
          {emailErr && <div style={{ fontSize: 12.5, color: "#C0392B", marginBottom: 12 }}>{emailErr}</div>}
          <button type="button" disabled={off} onClick={pay} style={btn(true, off)}>
            {busy === "pay" ? "결제 준비 중…" : busy === "confirm" ? "보내는 중…" : `${won(t.amount)} 결제하고 ${t.targetCount}명에게 보내기`}
          </button>
          <div style={{ fontSize: 12, color: GB.faint, marginTop: 8, textAlign: "center" }}>보내고 나면 사진·감사 문구는 더 고칠 수 없어요.</div>
        </>
      )}
      {t.targetCount === 0 && (
        <div style={{ fontSize: 13, color: GB.muted, textAlign: "center", padding: "6px 0" }}>
          {t.sentCount ? "동의한 하객 모두에게 보냈어요." : "아직 감사 인사에 동의한 하객이 없어요."}
        </div>
      )}

      {t.resendCount > 0 && (
        <div style={{ marginTop: 14 }}>
          <button type="button" disabled={off} onClick={resend} style={btn(false, off)}>
            {busy === "resend" ? "보내는 중…" : `못 받은 하객 ${t.resendCount}명 무료로 다시 보내기`}
          </button>
        </div>
      )}

      {note && <div role="status" style={{ textAlign: "center", fontSize: 13, color: note.ok ? "#2F6B4F" : "#C0392B", marginTop: 14, lineHeight: 1.6 }}>{note.text}</div>}

      {t.orders.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>결제·발송 내역</div>
          {t.orders.map((o) => (
            <div key={o.paymentId} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5, padding: "9px 0", borderBottom: "1px solid #F0F0F0" }}>
              <span style={{ color: GB.muted }}>{stamp(o.paidAt)}</span>
              <span>{o.count}명 · {won(o.amount)}</span>
              <span style={{ color: o.status === "sent" ? "#2F6B4F" : "#9A5B00" }}>
                {o.status === "sent" && o.result ? `${o.result.ok}명 보냄${o.result.failed ? ` · ${o.result.failed}명 실패` : ""}` : "발송 대기"}
              </span>
            </div>
          ))}
        </div>
      )}
      {!canSend && <div style={{ fontSize: 12, color: GB.faint, marginTop: 10, textAlign: "center" }}>관리자 미리보기에서는 보낼 수 없어요.</div>}
    </div>
  );
}
