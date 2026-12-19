"use client";

import { useState } from "react";
import { makeZip } from "@/lib/zip-store";
import { GB } from "./ui";

type GuestPhoto = { entryId: string; name: string; side: string; path: string; url: string };

const safeName = (v: string) => v.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 20) || "하객";

/** 신랑신부 방명록 메뉴: 하객이 올린 예식 사진 모음, 크게 보기, 한 번에 받기(zip) */
export default function GuestPhotos({ photos, retentionDays, coupleName }: { photos: GuestPhoto[]; retentionDays: number; coupleName: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [zipping, setZipping] = useState<string>("");
  const [error, setError] = useState("");

  async function downloadAll() {
    setError("");
    try {
      const files: { name: string; data: Uint8Array<ArrayBuffer> }[] = [];
      for (let i = 0; i < photos.length; i++) {
        setZipping(`${i + 1}/${photos.length}장 받는 중…`);
        const res = await fetch(photos[i].url);
        if (!res.ok) throw new Error("fetch");
        const ext = photos[i].path.split(".").pop() || "jpg";
        files.push({ name: `${String(i + 1).padStart(3, "0")}_${safeName(photos[i].name)}.${ext}`, data: new Uint8Array(await res.arrayBuffer()) });
      }
      const url = URL.createObjectURL(makeZip(files));
      const a = document.createElement("a");
      a.href = url;
      a.download = `하객사진_${safeName(coupleName)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setError("사진을 받지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setZipping("");
    }
  }

  const cur = open === null ? null : photos[open];

  return (
    <div style={{ borderTop: "1px solid #EEEEEE", padding: "24px 0" }}>
      <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>하객이 올린 사진 <span style={{ color: GB.pink }}>{photos.length}</span></div>
      <div style={{ fontSize: 12.5, color: "#999999", marginBottom: 14, lineHeight: 1.6 }}>
        하객분들이 QR 방명록에 직접 찍어 올린 예식 사진이에요. 예식 {retentionDays}일 뒤 자동으로 지워지니 미리 받아 두세요.
      </div>
      {photos.length === 0 ? (
        <div style={{ fontSize: 13, color: GB.faint, padding: "6px 0" }}>아직 올린 사진이 없어요.</div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>
            {photos.map((p, i) => (
              <button key={p.path} type="button" onClick={() => setOpen(i)} aria-label={`${p.name} 님 사진 크게 보기`} style={{ aspectRatio: "1", border: 0, padding: 0, borderRadius: 6, cursor: "pointer", background: `#F4F4F4 url(${p.url}) center/cover` }} />
            ))}
          </div>
          <button type="button" disabled={!!zipping} onClick={downloadAll} style={{ width: "100%", marginTop: 12, padding: 13, borderRadius: 24, border: "1px solid #CCCCCC", background: "#FFFFFF", fontSize: 14, cursor: "pointer", fontFamily: "inherit", color: GB.text }}>
            {zipping || `사진 모두 받기 (${photos.length}장, zip)`}
          </button>
          {error && <div role="alert" style={{ fontSize: 13, color: "#C0392B", textAlign: "center", marginTop: 8 }}>{error}</div>}
        </>
      )}

      {cur && open !== null && (
        <div role="dialog" aria-modal="true" onClick={() => setOpen(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.88)", zIndex: 1000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cur.url} alt="" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "100%", maxHeight: "78vh", objectFit: "contain", borderRadius: 4 }} />
          <div onClick={(e) => e.stopPropagation()} style={{ color: "#FFFFFF", fontSize: 13.5, marginTop: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
            <span>{cur.name} <span style={{ opacity: 0.6 }}>{cur.side}</span> · {open + 1}/{photos.length}</span>
            <button type="button" onClick={() => setOpen((open - 1 + photos.length) % photos.length)} style={navBtn}>이전</button>
            <button type="button" onClick={() => setOpen((open + 1) % photos.length)} style={navBtn}>다음</button>
            <a href={cur.url} target="_blank" rel="noopener noreferrer" style={{ ...navBtn, textDecoration: "none" }}>원본 열기</a>
            <button type="button" onClick={() => setOpen(null)} style={navBtn}>닫기</button>
          </div>
        </div>
      )}
    </div>
  );
}

const navBtn: React.CSSProperties = { border: "1px solid rgba(255,255,255,.5)", background: "none", color: "#FFFFFF", borderRadius: 16, padding: "6px 12px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
