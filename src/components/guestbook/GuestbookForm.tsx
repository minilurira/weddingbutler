"use client";

import { useState } from "react";
import { MARKETING_CONSENT, PRIVACY_CONSENT } from "@/lib/guestbook/consent";
import { GB, Hero, Label, Logo, Names, Wrap } from "./ui";

type Side = "신랑측" | "신부측";

const field: React.CSSProperties = { width: "100%", border: 0, borderBottom: `1px solid #DDDDDD`, padding: "10px 2px", fontSize: 16, fontFamily: "inherit", background: "transparent", borderRadius: 0, outline: "none", color: GB.text, boxSizing: "border-box" };
const label: React.CSSProperties = { display: "block", fontSize: 13, color: "#555555", margin: "18px 0 7px" };

function formatPhone(v: string) {
  const d = v.replace(/[^0-9]/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
}

function Check({ on, onClick, title }: { on: boolean; onClick: () => void; title: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} style={{ display: "flex", gap: 8, alignItems: "center", border: 0, background: "none", padding: 0, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
      <span style={{ width: 20, height: 20, borderRadius: "50%", flex: "0 0 20px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#FFFFFF", background: on ? GB.pink : "#FFFFFF", border: on ? "none" : "1px solid #CCCCCC" }}>{on ? "✓" : ""}</span>
      <b style={{ fontSize: 13.5, color: "#333333", fontWeight: 600 }}>{title}</b>
    </button>
  );
}

function ConsentBox({ c, on, toggle }: { c: typeof PRIVACY_CONSENT; on: boolean; toggle: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ padding: "4px 0" }}>
      <Check on={on} onClick={toggle} title={c.title} />
      <div style={{ fontSize: 12, color: GB.muted, lineHeight: 1.7, margin: "6px 0 0 28px" }}>
        {c.summary}{" "}
        <button type="button" onClick={() => setOpen((v) => !v)} style={{ border: 0, background: "none", padding: 0, color: GB.muted, textDecoration: "underline", fontSize: 12, cursor: "pointer" }}>{open ? "접기" : "자세히"}</button>
      </div>
      {open && (
        <table style={{ margin: "8px 0 4px 28px", fontSize: 11.5, color: GB.muted, lineHeight: 1.6, borderCollapse: "collapse" }}>
          <tbody>
            {c.rows.map(([k, v]) => (
              <tr key={k}><td style={{ padding: "3px 10px 3px 0", whiteSpace: "nowrap", verticalAlign: "top", fontWeight: 600 }}>{k}</td><td style={{ padding: "3px 0" }}>{v}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function GuestbookForm({ code, groom, bride, photo }: { code: string; groom: string; bride: string; photo: string }) {
  const [side, setSide] = useState<Side | "">("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ name: string; thanks: boolean } | null>(null);

  const digits = phone.replace(/[^0-9]/g, "");
  const needsConsent = digits.length > 0 && !privacy && !marketing;

  async function submit() {
    setError("");
    if (!side) return setError("신랑측·신부측을 골라 주세요.");
    if (!name.trim()) return setError("이름을 적어 주세요.");
    if ((privacy || marketing) && !/^01[016789]\d{7,8}$/.test(digits)) return setError("휴대폰 번호를 확인해 주세요.");
    setSending(true);
    try {
      const res = await fetch(`/api/guestbook/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side, name: name.trim(), phone: digits, message, privacy, marketing }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; name?: string; message?: string; error?: string };
      if (!res.ok || !body.ok) {
        setError(body.message || (body.error === "closed" ? "방명록이 마감됐어요." : "남기지 못했어요. 잠시 후 다시 시도해 주세요."));
        return;
      }
      setDone({ name: body.name || name.trim(), thanks: privacy && digits.length > 0 });
      window.scrollTo(0, 0);
    } catch {
      setError("인터넷 연결을 확인해 주세요.");
    } finally {
      setSending(false);
    }
  }

  const couple = [groom, bride].filter(Boolean).join(" & ");

  if (done) {
    return (
      <Wrap style={{ padding: "40px 26px 40px", textAlign: "center" }}>
        <Logo style={{ marginBottom: 110 }} />
        <Label>THANK YOU</Label>
        <div style={{ fontFamily: GB.serif, fontSize: 22, fontWeight: 700, margin: "16px 0 22px", lineHeight: 1.6 }}>방명록이 전해졌어요</div>
        <div style={{ fontFamily: GB.serif, fontSize: 15, lineHeight: 2.1, color: "#555555", whiteSpace: "pre-line" }}>
          {`${done.name} 님, 함께해 주셔서 감사합니다.\n`}
          {done.thanks ? `예식이 끝나면 ${couple}의\n감사 인사를 카카오톡으로 보내 드릴게요.` : `${couple}에게 마음을 잘 전해 드릴게요.`}
        </div>
        <div style={{ fontSize: 12, color: GB.faint, marginTop: 60 }}>이 창은 닫으셔도 됩니다</div>
      </Wrap>
    );
  }

  return (
    <Wrap style={{ paddingBottom: 30 }}>
      {photo ? <Hero src={photo} ratio="4 / 3" /> : <Logo style={{ paddingTop: 36, marginBottom: 40 }} />}
      <div style={{ textAlign: "center", marginTop: photo ? -24 : 0, position: "relative" }}>
        <Label>GUESTBOOK</Label>
        <Names groom={groom} bride={bride} />
        <div style={{ fontFamily: GB.serif, fontSize: 15, color: GB.soft, lineHeight: 1.8 }}>와 주셔서 감사합니다.<br />축하의 마음을 남겨 주세요.</div>
      </div>

      <div style={{ padding: "26px 24px 0" }}>
        <span style={label}>어느 쪽 하객이세요?</span>
        <div style={{ display: "flex", gap: 8 }}>
          {(["신랑측", "신부측"] as Side[]).map((s) => (
            <button key={s} type="button" onClick={() => setSide(s)} style={{
              flex: 1, padding: 12, borderRadius: 24, fontSize: 15, cursor: "pointer", fontFamily: "inherit",
              border: `1px solid ${side === s ? GB.pink : "#E3E3E3"}`, color: side === s ? GB.pink : "#666666", background: side === s ? GB.pinkBg : "#FFFFFF", fontWeight: side === s ? 600 : 400,
            }}>{s}</button>
          ))}
        </div>

        <label style={label} htmlFor="gb-name">이름</label>
        <input id="gb-name" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoComplete="name" style={field} />

        <label style={label} htmlFor="gb-phone">휴대폰 번호 <span style={{ color: GB.faint, fontSize: 12 }}>감사 인사를 받으실 번호</span></label>
        <input id="gb-phone" value={phone} inputMode="numeric" autoComplete="tel" placeholder="010-0000-0000" onChange={(e) => setPhone(formatPhone(e.target.value))} style={field} />
        {needsConsent && <div style={{ fontSize: 12, color: GB.pink, marginTop: 6 }}>아래 동의를 체크해야 번호가 저장되고 감사 인사를 받을 수 있어요.</div>}

        <label style={label} htmlFor="gb-msg">축하 메시지 <span style={{ color: GB.faint, fontSize: 12 }}>선택</span></label>
        <textarea id="gb-msg" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} rows={3} style={{ ...field, border: "1px solid #E5E5E5", borderRadius: 8, padding: 10, resize: "none" }} />

        <div style={{ marginTop: 22, background: GB.gray, borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <ConsentBox c={PRIVACY_CONSENT} on={privacy} toggle={() => setPrivacy((v) => !v)} />
          <ConsentBox c={MARKETING_CONSENT} on={marketing} toggle={() => setMarketing((v) => !v)} />
        </div>

        {error && <div role="alert" style={{ marginTop: 14, fontSize: 13, color: "#C0392B", textAlign: "center" }}>{error}</div>}
        <button type="button" disabled={sending} onClick={submit} style={{ width: "100%", marginTop: 22, background: GB.text, color: "#FFFFFF", padding: 16, borderRadius: 28, fontSize: 16, border: 0, cursor: "pointer", fontFamily: "inherit", opacity: sending ? 0.6 : 1 }}>
          {sending ? "남기는 중…" : "방명록 남기기"}
        </button>
        <div style={{ textAlign: "center", fontSize: 12, color: GB.faint, padding: "26px 0 6px" }}>웨딩버틀러</div>
      </div>
    </Wrap>
  );
}
