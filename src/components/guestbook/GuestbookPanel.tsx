"use client";

import { useRef, useState } from "react";
import type { SetupInfo } from "@/lib/guestbook/api";
import { resizeToJpeg } from "@/lib/invitation/resize";
import { GB, Label, Names } from "./ui";
import ThanksSender from "./ThanksSender";
import GuestPhotos from "./GuestPhotos";

type Info = Extract<SetupInfo, { state: "ok" }>;

const MAX_PHOTOS = 5;
const TEMPLATES: { key: string; label: string; text: string }[] = [
  { key: "warm", label: "따뜻하게", text: "바쁘신 중에도 귀한 걸음 해 주셔서\n저희의 시작이 더욱 따뜻했습니다.\n\n보내 주신 축하와 마음\n오래도록 간직하며\n서로 아끼며 예쁘게 살겠습니다." },
  { key: "formal", label: "정중하게", text: "저희 두 사람의 결혼을\n축하해 주신 모든 분께\n진심으로 감사드립니다.\n\n보내 주신 마음 잊지 않고\n늘 감사하는 마음으로\n서로 존중하며 살아가겠습니다." },
  { key: "short", label: "짧고 간단하게", text: "함께해 주셔서 고맙습니다.\n행복하게 잘 살겠습니다!" },
];

const sec: React.CSSProperties = { borderTop: "1px solid #EEEEEE", padding: "24px 0" };
const st: React.CSSProperties = { fontSize: 15, fontWeight: 500, marginBottom: 4 };
const sd: React.CSSProperties = { fontSize: 12.5, color: "#999999", marginBottom: 14, lineHeight: 1.6 };
const nameInput: React.CSSProperties = { width: "100%", border: 0, borderBottom: "1px solid #DDDDDD", padding: "10px 2px", fontSize: 16, fontFamily: "inherit", outline: "none", borderRadius: 0, boxSizing: "border-box" };

/**
 * 신랑신부 "방명록" 메뉴: 하객 축하 메시지(예식 시작 후)·방명록 엑셀, 감사 인사 사진·문구·서명.
 * 축의 기록 화면(report.weddingbutler.co.kr/<예약번호>) 안에 들어간다. apiBase = 브라우저 기준 기록 주소 + /guestbook
 */
export default function GuestbookPanel({ info, apiBase, previewUrl, downloadUrl, canSend }: { info: Info; apiBase: string; previewUrl: string; downloadUrl: string; canSend: boolean }) {
  const [photos, setPhotos] = useState(info.photoItems);
  const [message, setMessage] = useState(info.message || TEMPLATES[0].text);
  const [tpl, setTpl] = useState(info.message ? TEMPLATES.find((t) => t.text === info.message.trim())?.key ?? "custom" : "warm");
  const [groomName, setGroomName] = useState(info.groomName);
  const [brideName, setBrideName] = useState(info.brideName);
  const [busy, setBusy] = useState<"" | "upload" | "save">("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [tab, setTab] = useState<"전체" | "신랑측" | "신부측">("전체");
  const fileRef = useRef<HTMLInputElement>(null);
  const editable = info.editable;

  async function addPhotos(list: FileList | null) {
    if (!list?.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setNote({ ok: false, text: `사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.` });
    setBusy("upload");
    setNote(null);
    try {
      const blobs: Blob[] = [];
      for (const f of Array.from(list).slice(0, room)) {
        try {
          blobs.push(await resizeToJpeg(f));
        } catch {
          throw new Error("사진을 읽지 못했어요. JPG·PNG 사진으로 올려 주세요.");
        }
      }
      const res = await fetch(`${apiBase}/uploads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: blobs.map((b) => ({ type: "image/jpeg", size: b.size })) }),
      });
      const body = (await res.json().catch(() => ({}))) as { uploads?: { path: string; uploadUrl: string; publicUrl: string }[]; message?: string };
      if (!res.ok || !body.uploads) throw new Error(body.message || "사진을 올리지 못했어요.");
      const added: { path: string; url: string }[] = [];
      for (let i = 0; i < body.uploads.length; i++) {
        const up = await fetch(body.uploads[i].uploadUrl, { method: "PUT", headers: { "Content-Type": "image/jpeg", "x-upsert": "false" }, body: blobs[i] });
        if (!up.ok) throw new Error("사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.");
        added.push({ path: body.uploads[i].path, url: body.uploads[i].publicUrl });
      }
      const next = [...photos, ...added].slice(0, MAX_PHOTOS);
      setPhotos(next);
      await save(next, "사진을 올렸어요.");
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "사진을 올리지 못했어요." });
    } finally {
      setBusy("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save(nextPhotos = photos, okText = "저장했어요.") {
    setBusy("save");
    setNote(null);
    try {
      const res = await fetch(apiBase, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groomName, brideName, message, photos: nextPhotos.map((p) => p.path) }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !body.ok) throw new Error(body.message || "저장하지 못했어요.");
      setNote({ ok: true, text: okText });
      return true;
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "저장하지 못했어요." });
      return false;
    } finally {
      setBusy("");
    }
  }

  async function preview() {
    const win = window.open("about:blank", "_blank");
    const ok = editable ? await save(photos, "저장하고 미리보기를 열었어요.") : true;
    if (win) {
      if (ok) win.location.href = previewUrl;
      else win.close();
    }
  }

  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= photos.length) return;
    const next = photos.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setPhotos(next);
  }

  const shown = info.entries.filter((e) => tab === "전체" || e.side === tab);

  return (
    <div style={{ maxWidth: 520, width: "100%", margin: "0 auto", color: GB.text }}>
      <div style={{ padding: "8px 0 26px", textAlign: "center" }}>
        <Label>THANK YOU PAGE</Label>
        <Names groom={groomName || info.groom} bride={brideName || info.bride} />
        <div style={{ fontFamily: GB.serif, fontSize: 14.5, color: GB.soft, lineHeight: 1.8 }}>
          {info.weddingLabel}{info.venue && ` · ${info.venue}`}
          <br />
          {editable ? "하객분들께 보낼 감사 인사 페이지를 직접 꾸며 주세요." : "감사 인사를 보냈어요. 이제 내용은 고칠 수 없어요."}
        </div>
      </div>

      {info.started && (
        <div style={sec}>
          <div style={st}>하객 축하 메시지 <span style={{ color: GB.pink }}>{info.entries.length}</span></div>
          <div style={{ ...sd, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <span>QR 방명록에 남겨 주신 축하 메시지예요.</span>
            <a href={downloadUrl} style={{ flexShrink: 0, fontSize: 12.5, color: GB.text, border: "1px solid #DDDDDD", borderRadius: 16, padding: "6px 12px", textDecoration: "none" }}>방명록 엑셀</a>
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {(["전체", "신랑측", "신부측"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} style={{ fontSize: 12.5, padding: "6px 12px", borderRadius: 16, cursor: "pointer", fontFamily: "inherit", border: `1px solid ${tab === t ? GB.pink : "#E3E3E3"}`, color: tab === t ? GB.pink : "#666666", background: tab === t ? GB.pinkBg : "#FFFFFF" }}>
                {t} {t === "전체" ? info.entries.length : info.entries.filter((e) => e.side === t).length}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <div style={{ fontSize: 13, color: GB.faint, padding: "10px 0" }}>아직 남긴 메시지가 없어요.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {shown.map((e) => (
                <div key={e.id} style={{ background: GB.gray, borderRadius: 10, padding: "12px 14px" }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{e.name} <span style={{ fontWeight: 400, color: GB.faint, fontSize: 12 }}>{e.side}</span></div>
                  {e.message && <div style={{ fontSize: 13.5, color: "#555555", lineHeight: 1.7, marginTop: 4, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{e.message}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {info.started && info.guestPhotos && (
        <GuestPhotos photos={info.guestPhotos} retentionDays={info.guestPhotoRetentionDays ?? 180} coupleName={info.coupleName || [info.groom, info.bride].filter(Boolean).join("_")} />
      )}

      {info.started && info.thanks && (
        <ThanksSender initial={info.thanks} apiBase={apiBase} canSend={canSend} beforePay={() => (editable ? save(photos, "저장했어요.") : Promise.resolve(true))} />
      )}

      <div style={sec}>
        <div style={st}>사진</div>
        <div style={sd}>최대 {MAX_PHOTOS}장 · 첫 번째 사진이 대표 사진이 되고, 예식장 태블릿 QR 화면에도 나와요(올리지 않으면 웨딩버틀러 로고가 나와요). 화살표로 순서를 바꿀 수 있어요.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
          {photos.map((p, i) => (
            <div key={p.path}>
              <div style={{ position: "relative", aspectRatio: "3 / 4", borderRadius: 8, background: `#F4F4F4 url(${p.url}) center/cover` }}>
                {i === 0 && <span style={{ position: "absolute", left: 6, top: 6, background: GB.pink, color: "#FFFFFF", fontSize: 11, padding: "2px 7px", borderRadius: 10 }}>대표</span>}
              </div>
              {editable && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 4 }}>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} style={{ border: 0, background: "none", color: i === 0 ? "#DDDDDD" : "#888888", cursor: "pointer" }}>◀</button>
                  <button type="button" onClick={() => setPhotos(photos.filter((x) => x.path !== p.path))} style={{ border: 0, background: "none", color: "#C0392B", cursor: "pointer", fontSize: 12 }}>삭제</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} style={{ border: 0, background: "none", color: i === photos.length - 1 ? "#DDDDDD" : "#888888", cursor: "pointer" }}>▶</button>
                </div>
              )}
            </div>
          ))}
          {editable && photos.length < MAX_PHOTOS && (
            <button type="button" disabled={!!busy} onClick={() => fileRef.current?.click()} style={{ aspectRatio: "3 / 4", borderRadius: 8, border: "1px dashed #D8D8D8", background: "#FAFAFA", color: "#AAAAAA", fontSize: 13, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", fontFamily: "inherit" }}>
              <span style={{ fontSize: 22 }}>+</span>{busy === "upload" ? "올리는 중…" : "사진 추가"}
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
      </div>

      <div style={sec}>
        <div style={st}>감사 문구</div>
        <div style={sd}>예시를 골라 고치거나 직접 써 주세요. ({message.length}/500)</div>
        {editable && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {[...TEMPLATES, { key: "custom", label: "직접 쓰기", text: "" }].map((t) => (
              <button key={t.key} type="button" onClick={() => { setTpl(t.key); if (t.key !== "custom") setMessage(t.text); }} style={{ fontSize: 12.5, padding: "6px 11px", borderRadius: 16, cursor: "pointer", fontFamily: "inherit", border: `1px solid ${tpl === t.key ? GB.pink : "#E3E3E3"}`, color: tpl === t.key ? GB.pink : "#666666", background: tpl === t.key ? GB.pinkBg : "#FFFFFF" }}>{t.label}</button>
            ))}
          </div>
        )}
        <textarea value={message} maxLength={500} readOnly={!editable} onChange={(e) => { setMessage(e.target.value); setTpl("custom"); }} rows={8} style={{ width: "100%", border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, fontFamily: GB.serif, fontSize: 15, lineHeight: 1.9, resize: "vertical", boxSizing: "border-box" }} />
      </div>

      <div style={sec}>
        <div style={st}>서명</div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><input value={groomName} maxLength={20} readOnly={!editable} onChange={(e) => setGroomName(e.target.value)} style={nameInput} /><div style={{ fontSize: 12.5, color: "#888888", marginTop: 6 }}>신랑</div></div>
          <div style={{ flex: 1 }}><input value={brideName} maxLength={20} readOnly={!editable} onChange={(e) => setBrideName(e.target.value)} style={nameInput} /><div style={{ fontSize: 12.5, color: "#888888", marginTop: 6 }}>신부</div></div>
        </div>
      </div>

      {note && <div role="status" style={{ textAlign: "center", fontSize: 13, color: note.ok ? "#2F6B4F" : "#C0392B", marginBottom: 12 }}>{note.text}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" disabled={!!busy} onClick={preview} style={{ flex: 1, padding: 15, borderRadius: 26, border: "1px solid #CCCCCC", background: "#FFFFFF", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>미리보기</button>
        {editable && (
          <button type="button" disabled={!!busy} onClick={() => save()} style={{ flex: 1.4, padding: 15, borderRadius: 26, border: 0, background: GB.text, color: "#FFFFFF", fontSize: 15, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }}>{busy === "save" ? "저장 중…" : "저장하기"}</button>
        )}
      </div>
      <div style={{ background: GB.gray, borderRadius: 10, padding: 14, fontSize: 12.5, color: "#777777", lineHeight: 1.7, marginTop: 18 }}>
        감사 인사를 보내기 전까지 언제든 고칠 수 있어요. 예식이 시작되면 이 메뉴에서 방명록에 동의한 하객분들께 감사 인사를 직접 보낼 수 있어요 (1명당 50원).
        {!info.started && <><br /><br />예식이 시작되면 이 메뉴에서 하객분들이 남긴 축하 메시지와 직접 찍어 올린 사진을 볼 수 있어요.</>}
      </div>
    </div>
  );
}
