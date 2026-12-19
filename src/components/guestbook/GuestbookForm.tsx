"use client";

import { useEffect, useRef, useState } from "react";
import { MARKETING_CONSENT, PRIVACY_CONSENT } from "@/lib/guestbook/consent";
import { shrinkPhotos, uploadGuestPhotos } from "@/lib/guestbook/guest-photos";
import { GB, Hero, Label, Logo, Names, Wrap } from "./ui";
import GuestbookPromo, { GuestbookPromoLine } from "./GuestbookPromo";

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

const PHOTO_MAX = 5;

type Picked = { file: File; url: string };

/** 고른 사진 미리보기 + [사진 선택] 칸 */
function PhotoPicker({ picked, room, onAdd, onRemove, disabled }: { picked: Picked[]; room: number; onAdd: (files: File[]) => void; onRemove?: (i: number) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
      {picked.map((p, i) => (
        <div key={p.url} style={{ position: "relative", aspectRatio: "1", borderRadius: 8, background: `#F4F4F4 url(${p.url}) center/cover` }}>
          {onRemove && (
            <button type="button" aria-label="사진 빼기" onClick={() => onRemove(i)} style={{ position: "absolute", top: 4, right: 4, width: 22, height: 22, borderRadius: 11, border: 0, background: "rgba(0,0,0,.55)", color: "#FFFFFF", fontSize: 13, lineHeight: "22px", padding: 0, cursor: "pointer" }}>×</button>
          )}
        </div>
      ))}
      {room > 0 && (
        <button type="button" disabled={disabled} onClick={() => ref.current?.click()} style={{ aspectRatio: "1", borderRadius: 8, border: "1px dashed #D8D8D8", background: "#FAFAFA", color: "#999999", fontSize: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", fontFamily: "inherit" }}>
          <span style={{ fontSize: 22, lineHeight: 1 }}>+</span>사진 선택
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { onAdd(Array.from(e.target.files ?? []).slice(0, room)); e.target.value = ""; }} />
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
  const [done, setDone] = useState<{ name: string; thanks: boolean; token: string; photoCount: number } | null>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [photoNote, setPhotoNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  // 미리보기 주소는 화면을 떠날 때 한꺼번에 정리한다
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const addPicked = (files: File[]) =>
    setPicked((cur) => {
      const added = files.slice(0, PHOTO_MAX - cur.length).map((file) => ({ file, url: URL.createObjectURL(file) }));
      urls.current.push(...added.map((a) => a.url));
      return [...cur, ...added];
    });

  /** 사진을 올리고 결과를 완료 화면에 보여 준다 */
  async function sendPhotos(token: string, files: File[], before: number) {
    if (!files.length) return before;
    setUploading(true);
    setPhotoNote(null);
    try {
      const { count, failed } = await uploadGuestPhotos(code, token, await shrinkPhotos(files));
      setPhotoNote(failed ? { ok: false, text: `${failed}장은 올리지 못했어요. 다시 올려 주세요.` } : { ok: true, text: `사진 ${count - before}장을 신랑·신부에게 전했어요.` });
      return count;
    } catch (e) {
      setPhotoNote({ ok: false, text: e instanceof Error ? e.message : "사진을 올리지 못했어요." });
      return before;
    } finally {
      setUploading(false);
    }
  }

  const digits = phone.replace(/[^0-9]/g, "");

  async function submit() {
    setError("");
    if (!side) return setError("신랑측·신부측을 골라 주세요.");
    if (!name.trim()) return setError("이름을 적어 주세요.");
    if (!/^01[016789]\d{7,8}$/.test(digits)) return setError(digits ? "휴대폰 번호를 확인해 주세요." : "휴대폰 번호를 적어 주세요.");
    if (!privacy) return setError("[필수] 개인정보 수집·이용에 동의해 주세요.");
    setSending(true);
    try {
      const res = await fetch(`/api/guestbook/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side, name: name.trim(), phone: digits, message, privacy, marketing }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; name?: string; message?: string; error?: string; token?: string; photoCount?: number };
      if (!res.ok || !body.ok) {
        setError(body.message || (body.error === "closed" ? "방명록이 마감됐어요." : "남기지 못했어요. 잠시 후 다시 시도해 주세요."));
        return;
      }
      const token = body.token ?? "";
      const before = body.photoCount ?? 0;
      setDone({ name: body.name || name.trim(), thanks: true, token, photoCount: before });
      window.scrollTo(0, 0);
      if (token && picked.length) {
        const count = await sendPhotos(token, picked.slice(0, Math.max(0, PHOTO_MAX - before)).map((p) => p.file), before);
        setDone((d) => (d ? { ...d, photoCount: count } : d));
        setPicked([]);
      }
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
        <Logo style={{ marginBottom: 80 }} />
        <Label>THANK YOU</Label>
        <div style={{ fontFamily: GB.serif, fontSize: 22, fontWeight: 700, margin: "16px 0 22px", lineHeight: 1.6 }}>방명록이 전해졌어요</div>
        <div style={{ fontFamily: GB.serif, fontSize: 15, lineHeight: 2.1, color: "#555555", whiteSpace: "pre-line" }}>
          {`${done.name} 님, 함께해 주셔서 감사합니다.\n`}
          {done.thanks ? `예식이 끝나면 ${couple}의\n감사 인사를 카카오톡으로 보내 드릴게요.` : `${couple}에게 마음을 잘 전해 드릴게요.`}
        </div>
        {done.token && (
          <div style={{ marginTop: 40, background: GB.gray, borderRadius: 12, padding: 16, textAlign: "left" }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>예식 사진도 전해 주세요 <span style={{ color: GB.faint, fontWeight: 400, fontSize: 12 }}>{done.photoCount}/{PHOTO_MAX}장</span></div>
            <div style={{ fontSize: 12.5, color: GB.muted, lineHeight: 1.6, marginBottom: 12 }}>직접 찍은 사진은 신랑·신부에게만 보여요.</div>
            {uploading ? (
              <div style={{ fontSize: 13, color: GB.muted, padding: "10px 0" }}>사진을 올리는 중이에요…</div>
            ) : done.photoCount < PHOTO_MAX ? (
              <PhotoPicker picked={[]} room={PHOTO_MAX - done.photoCount} onAdd={async (files) => {
                const count = await sendPhotos(done.token, files, done.photoCount);
                setDone((d) => (d ? { ...d, photoCount: count } : d));
              }} />
            ) : (
              <div style={{ fontSize: 13, color: GB.muted }}>사진을 모두 올렸어요.</div>
            )}
            {photoNote && <div role="status" style={{ fontSize: 13, marginTop: 10, color: photoNote.ok ? "#2F6B4F" : "#C0392B" }}>{photoNote.text}</div>}
          </div>
        )}
        <div style={{ fontSize: 12, color: GB.faint, marginTop: 40 }}>이 창은 닫으셔도 됩니다</div>
        <GuestbookPromo />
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

        <label style={label} htmlFor="gb-msg">축하 메시지 <span style={{ color: GB.faint, fontSize: 12 }}>선택</span></label>
        <textarea id="gb-msg" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} rows={3} style={{ ...field, border: "1px solid #E5E5E5", borderRadius: 8, padding: 10, resize: "none" }} />

        <span style={label}>예식 사진 <span style={{ color: GB.faint, fontSize: 12 }}>선택 · 최대 {PHOTO_MAX}장, 신랑·신부에게만 보여요</span></span>
        <PhotoPicker picked={picked} room={PHOTO_MAX - picked.length} onAdd={addPicked} onRemove={(i) => setPicked((cur) => cur.filter((_, j) => j !== i))} disabled={sending} />

        <div style={{ marginTop: 22, background: GB.gray, borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <ConsentBox c={PRIVACY_CONSENT} on={privacy} toggle={() => setPrivacy((v) => !v)} />
          <ConsentBox c={MARKETING_CONSENT} on={marketing} toggle={() => setMarketing((v) => !v)} />
        </div>

        {error && <div role="alert" style={{ marginTop: 14, fontSize: 13, color: "#C0392B", textAlign: "center" }}>{error}</div>}
        <button type="button" disabled={sending} onClick={submit} style={{ width: "100%", marginTop: 22, background: GB.text, color: "#FFFFFF", padding: 16, borderRadius: 28, fontSize: 16, border: 0, cursor: "pointer", fontFamily: "inherit", opacity: sending || !privacy ? 0.45 : 1 }}>
          {sending ? "남기는 중…" : picked.length ? `방명록·사진 ${picked.length}장 남기기` : "방명록 남기기"}
        </button>
        <GuestbookPromoLine />
      </div>
    </Wrap>
  );
}
