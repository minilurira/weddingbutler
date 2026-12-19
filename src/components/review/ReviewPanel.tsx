"use client";

import { useState } from "react";
import type { MyReview } from "@/lib/review/api";
import { GB } from "@/components/guestbook/ui";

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
  review, editable, bodyMin, bodyMax, apiUrl,
}: { review: MyReview | null; editable: boolean; bodyMin: number; bodyMax: number; apiUrl: string }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [side, setSide] = useState(review?.side ?? "");
  const [body, setBody] = useState(review?.body ?? "");
  const [consent, setConsent] = useState(review?.consent ?? false);
  const [saved, setSaved] = useState(Boolean(review));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [hover, setHover] = useState(0);
  const locked = !editable;
  const published = review?.published ?? false;

  async function save() {
    if (!rating) return setNote({ ok: false, text: "별점을 골라 주세요." });
    if (!side) return setNote({ ok: false, text: "신랑·신부 중 누가 쓰는지 골라 주세요." });
    if (body.trim().length < bodyMin) return setNote({ ok: false, text: `후기를 ${bodyMin}자 이상 써 주세요.` });
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(apiUrl, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, side, body, consent }) });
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
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 14, fontSize: 13.5, lineHeight: 1.6, color: GB.soft, cursor: locked ? "default" : "pointer" }}>
          <input type="checkbox" checked={consent} disabled={locked} onChange={(e) => setConsent(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: GB.pink, flexShrink: 0 }} />
          <span>
            [선택] 웨딩버틀러 홈페이지에 이 후기를 소개해도 좋아요.
            <span style={{ display: "block", fontSize: 12.5, color: "#999999" }}>이름은 &ldquo;김○○ · 신부&rdquo;처럼 가리고, 요금제·지역만 함께 보여요.</span>
          </span>
        </label>
      </div>

      {note && <div role="status" style={{ textAlign: "center", fontSize: 13, color: note.ok ? "#2F6B4F" : "#C0392B", marginBottom: 12 }}>{note.text}</div>}
      {editable && (
        <button type="button" disabled={busy} onClick={save} style={{ width: "100%", padding: 15, borderRadius: 26, border: 0, background: GB.text, color: "#FFFFFF", fontSize: 15, cursor: "pointer", fontFamily: "inherit", opacity: busy ? 0.6 : 1 }}>
          {busy ? "저장 중…" : saved ? "후기 고치기" : "후기 남기기"}
        </button>
      )}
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
