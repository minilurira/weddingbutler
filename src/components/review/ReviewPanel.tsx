"use client";

import { useRef, useState } from "react";
import type { MyReview } from "@/lib/review/api";
import { GB } from "@/components/guestbook/ui";
import { resizeToJpeg } from "@/lib/invitation/resize";
import { NAVER_PLACE_URL } from "@/lib/seo";

const sec: React.CSSProperties = { borderTop: "1px solid #EEEEEE", padding: "22px 0" };
const st: React.CSSProperties = { fontSize: 15, fontWeight: 500, marginBottom: 4 };
const sd: React.CSSProperties = { fontSize: 12.5, color: "#999999", marginBottom: 12, lineHeight: 1.6 };
const RATING_WORDS = ["", "아쉬웠어요", "그저 그랬어요", "괜찮았어요", "만족했어요", "최고였어요"];

/**
 * 축의 기록 화면의 "후기" 메뉴: 신랑신부가 별점·후기를 남긴다 (예약당 1개, 다시 저장하면 고쳐짐).
 * 홈페이지 소개에 동의하면 어드민이 골라 메인 후기 영역에 올릴 수 있고, 올라간 뒤에는 고칠 수 없다.
 * apiUrl = 브라우저 기준 기록 주소 + /review
 */
export default function ReviewPanel({
  review, editable, bodyMin, bodyMax, maxPhotos, apiUrl,
}: { review: MyReview | null; editable: boolean; bodyMin: number; bodyMax: number; maxPhotos: number; apiUrl: string }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [side, setSide] = useState(review?.side ?? "");
  const [body, setBody] = useState(review?.body ?? "");
  const [consent, setConsent] = useState(review?.consent ?? false);
  const [saved, setSaved] = useState(Boolean(review));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [hover, setHover] = useState(0);
  const [photos, setPhotos] = useState(review?.photoItems ?? []);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const locked = !editable;
  const published = review?.published ?? false;

  async function save() {
    if (!rating) return setNote({ ok: false, text: "별점을 골라 주세요." });
    if (!side) return setNote({ ok: false, text: "신랑·신부 중 누가 쓰는지 골라 주세요." });
    if (body.trim().length < bodyMin) return setNote({ ok: false, text: `후기를 ${bodyMin}자 이상 써 주세요.` });
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(apiUrl, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, side, body, consent, photos: photos.map((p) => p.path) }) });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(data.message || "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setNote({ ok: true, text: saved ? "후기를 고쳤어요." : "소중한 후기 고맙습니다!" });
      setSaved(true);
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "저장하지 못했어요." });
    } finally {
      setBusy(false);
    }
  }

  // 사진은 줄여서 바로 저장소에 올리고, [후기 남기기]를 눌러야 후기에 붙는다
  async function addPhotos(list: FileList | null) {
    if (!list?.length) return;
    const room = maxPhotos - photos.length;
    if (room <= 0) return setNote({ ok: false, text: `사진은 ${maxPhotos}장까지 올릴 수 있어요.` });
    setUploading(true);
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
      const res = await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ files: blobs.map((b) => ({ type: "image/jpeg", size: b.size })) }) });
      const data = (await res.json().catch(() => ({}))) as { uploads?: { path: string; uploadUrl: string; publicUrl: string }[]; message?: string };
      if (!res.ok || !data.uploads) throw new Error(data.message || "사진을 올리지 못했어요.");
      const added: { path: string; url: string }[] = [];
      for (let i = 0; i < data.uploads.length; i++) {
        const up = await fetch(data.uploads[i].uploadUrl, { method: "PUT", headers: { "Content-Type": "image/jpeg", "x-upsert": "false" }, body: blobs[i] });
        if (!up.ok) throw new Error("사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.");
        added.push({ path: data.uploads[i].path, url: data.uploads[i].publicUrl });
      }
      setPhotos((prev) => [...prev, ...added].slice(0, maxPhotos));
      setNote({ ok: true, text: saved ? "사진을 넣었어요. [후기 고치기]를 눌러 저장해 주세요." : "사진을 넣었어요." });
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "사진을 올리지 못했어요." });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const shown = hover || rating;
  const chip = (on: boolean): React.CSSProperties => ({
    flex: 1, padding: "11px 0", borderRadius: 22, cursor: locked ? "default" : "pointer", fontFamily: "inherit", fontSize: 14.5,
    border: `1px solid ${on ? GB.pink : "#E3E3E3"}`, color: on ? GB.pink : "#666666", background: on ? GB.pinkBg : "#FFFFFF",
  });

  return (
    <div style={{ maxWidth: 520, width: "100%", margin: "0 auto", color: GB.text }}>
      <div style={{ padding: "8px 0 22px", textAlign: "center" }}>
        <div style={{ fontFamily: GB.serif, fontSize: 21, marginBottom: 8 }}>웨딩버틀러 이용 후기</div>
        <div style={{ fontFamily: GB.serif, fontSize: 14.5, color: GB.soft, lineHeight: 1.8 }}>
          예식 날 축의대는 어떠셨나요?<br />남겨 주신 이야기는 서비스를 더 낫게 만드는 데 쓰여요.
        </div>
      </div>

      {published && (
        <div role="note" style={{ background: GB.pinkBg, color: "#9C486B", borderRadius: 10, padding: "12px 14px", fontSize: 13, lineHeight: 1.7, marginBottom: 14 }}>
          남겨 주신 후기가 웨딩버틀러 홈페이지에 소개됐어요. 고치거나 내리고 싶으시면 고객센터로 연락 주세요.
        </div>
      )}

      <div style={sec}>
        <div style={st}>별점</div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }} onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n}점`}
              aria-pressed={rating === n}
              disabled={locked}
              onClick={() => setRating(n)}
              onMouseEnter={() => !locked && setHover(n)}
              style={{ border: 0, background: "none", padding: "2px 3px", fontSize: 34, lineHeight: 1, cursor: locked ? "default" : "pointer", color: n <= shown ? GB.pink : "#E3E3E3" }}
            >
              ★
            </button>
          ))}
          <span style={{ marginLeft: 8, fontSize: 13.5, color: GB.muted }}>{RATING_WORDS[shown]}</span>
        </div>
      </div>

      <div style={sec}>
        <div style={st}>누가 쓰시나요?</div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {["신랑", "신부"].map((s) => (
            <button key={s} type="button" disabled={locked} aria-pressed={side === s} onClick={() => setSide(s)} style={chip(side === s)}>{s}</button>
          ))}
        </div>
      </div>

      <div style={sec}>
        <div style={st}>후기</div>
        <div style={sd}>좋았던 점, 아쉬웠던 점 모두 편하게 써 주세요. ({body.length}/{bodyMax})</div>
        <textarea
          value={body}
          maxLength={bodyMax}
          readOnly={locked}
          onChange={(e) => setBody(e.target.value)}
          rows={7}
          placeholder="예) 접수대를 맡길 사람이 없어 걱정이었는데, 단정하게 응대해 주셔서 부모님도 만족하셨어요."
          style={{ width: "100%", border: "1px solid #E5E5E5", borderRadius: 8, padding: 12, fontFamily: "inherit", fontSize: 15, lineHeight: 1.8, resize: "vertical", boxSizing: "border-box" }}
        />
        {(maxPhotos > 0 || photos.length > 0) && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13.5, marginBottom: 8 }}>사진 <span style={{ color: "#999999", fontSize: 12.5 }}>(선택 · 최대 {maxPhotos || photos.length}장)</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
              {photos.map((p) => (
                <div key={p.path} style={{ position: "relative", aspectRatio: "1 / 1", borderRadius: 8, background: `#F4F4F4 url(${p.url}) center/cover` }}>
                  {!locked && (
                    <button type="button" aria-label="사진 빼기" onClick={() => setPhotos(photos.filter((x) => x.path !== p.path))} style={{ position: "absolute", right: 4, top: 4, width: 26, height: 26, borderRadius: 13, border: 0, background: "rgba(0,0,0,0.55)", color: "#FFFFFF", fontSize: 15, lineHeight: "26px", cursor: "pointer", padding: 0 }}>×</button>
                  )}
                </div>
              ))}
              {!locked && photos.length < maxPhotos && (
                <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} style={{ aspectRatio: "1 / 1", borderRadius: 8, border: "1px dashed #D8D8D8", background: "#FAFAFA", color: "#AAAAAA", fontSize: 13, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", fontFamily: "inherit" }}>
                  <span style={{ fontSize: 22 }}>+</span>{uploading ? "올리는 중…" : "사진 추가"}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
          </div>
        )}
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 14, fontSize: 13.5, lineHeight: 1.6, color: GB.soft, cursor: locked ? "default" : "pointer" }}>
          <input type="checkbox" checked={consent} disabled={locked} onChange={(e) => setConsent(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: GB.pink, flexShrink: 0 }} />
          <span>
            [선택] 웨딩버틀러 홈페이지에 이 후기를 소개해도 좋아요.
            <span style={{ display: "block", fontSize: 12.5, color: "#999999" }}>이름은 &ldquo;김○○ · 신부&rdquo;처럼 가리고, 요금제·지역만 함께 보여요. 사진도 함께 소개될 수 있어요.</span>
          </span>
        </label>
      </div>

      {note && <div role="status" style={{ textAlign: "center", fontSize: 13, color: note.ok ? "#2F6B4F" : "#C0392B", marginBottom: 12 }}>{note.text}</div>}
      {editable && (
        <button type="button" disabled={busy || uploading} onClick={save} style={{ width: "100%", padding: 15, borderRadius: 26, border: 0, background: GB.text, color: "#FFFFFF", fontSize: 15, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }}>
          {busy ? "저장 중…" : saved ? "후기 고치기" : "후기 남기기"}
        </button>
      )}
      {/* 네이버 버튼은 저장 전에도 항상 보인다 (루리 2026-12-19) */}
      {NAVER_PLACE_URL && (
        <a
          href={NAVER_PLACE_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 10, padding: 14, borderRadius: 26, border: "1px solid #03C75A", color: "#03A94D", background: "#FFFFFF", fontSize: 15, textDecoration: "none" }}
        >
          <span aria-hidden="true" style={{ display: "inline-flex", width: 20, height: 20, borderRadius: 4, background: "#03C75A", color: "#FFFFFF", fontSize: 13, fontWeight: 800, alignItems: "center", justifyContent: "center" }}>N</span>
          네이버 플레이스에도 후기 남기기
        </a>
      )}
      <div style={{ textAlign: "center", fontSize: 12.5, color: "#999999", marginTop: 8, lineHeight: 1.6 }}>
        {saved ? "남겨 주시면 다른 예비 부부들께 큰 도움이 돼요." : "웨딩버틀러 후기를 남긴 뒤 네이버에도 남겨 주세요."}
      </div>
      {!editable && !published && (
        <div style={{ background: GB.gray, borderRadius: 10, padding: 14, fontSize: 12.5, color: "#777777", lineHeight: 1.7 }}>관리자 미리보기라 보기만 할 수 있어요.</div>
      )}
      {editable && (
        <div style={{ background: GB.gray, borderRadius: 10, padding: 14, fontSize: 12.5, color: "#777777", lineHeight: 1.7, marginTop: 18 }}>
          후기는 예약 한 건에 하나만 남길 수 있고, 홈페이지에 소개되기 전까지 언제든 고칠 수 있어요.
        </div>
      )}
    </div>
  );
}
