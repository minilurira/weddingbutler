import type { CSSProperties, ReactNode } from "react";
import { ebGaramond, gowunBatang } from "@/lib/guestbook/fonts";

// QR 방명록·감사 인사 화면 공용 스타일: 흰 바탕 + 연회색 구간, 명조 글꼴, 분홍 포인트 (청첩장 느낌)
export const GB = {
  text: "#2B2B2B",
  soft: "#444444",
  muted: "#777777",
  faint: "#AAAAAA",
  line: "#E5E5E5",
  gray: "#F6F6F6",
  pink: "#D27096",
  pinkBg: "#FDF3F7",
  serif: gowunBatang.style.fontFamily,
  latin: ebGaramond.style.fontFamily,
};

export function Wrap({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <main style={{ minHeight: "100vh", background: "#FFFFFF", color: GB.text }}>
      <div style={{ maxWidth: 440, margin: "0 auto", ...style }}>{children}</div>
    </main>
  );
}

/** 영문 글자 로고 (배경 없음). 사진 위에서는 흰 글자, 흰 바탕에서는 회색 글자 */
export function Logo({ onPhoto = false, style }: { onPhoto?: boolean; style?: CSSProperties }) {
  return (
    <div
      style={{
        fontFamily: GB.latin, fontSize: 14, letterSpacing: "0.38em", textAlign: "center",
        color: onPhoto ? "rgba(255,255,255,0.88)" : "#9A9A9A",
        textShadow: onPhoto ? "0 1px 6px rgba(0,0,0,0.3)" : "none",
        ...style,
      }}
    >
      WEDDING BUTLER
    </div>
  );
}

/** 사진 + 아래쪽 흰색 페이드 + 위쪽 로고 */
export function Hero({ src, ratio = "3 / 4", position = "50% 30%" }: { src: string; ratio?: string; position?: string }) {
  return (
    <div style={{ position: "relative" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" style={{ width: "100%", aspectRatio: ratio, objectFit: "cover", objectPosition: position, display: "block" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "38%", background: "linear-gradient(rgba(255,255,255,0), #FFFFFF)" }} />
      <Logo onPhoto style={{ position: "absolute", top: 22, left: 0, right: 0 }} />
    </div>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ fontFamily: GB.latin, fontSize: 15, letterSpacing: "0.2em", color: "#BBBBBB", textAlign: "center", ...style }}>{children}</div>;
}

export function Names({ groom, bride, size = 22 }: { groom: string; bride: string; size?: number }) {
  return (
    <div style={{ fontFamily: GB.serif, fontSize: size, letterSpacing: "1.8px", textAlign: "center", margin: "6px 0 10px" }}>
      {groom}
      {groom && bride && <span style={{ fontSize: size * 0.72, color: "#999999", margin: "0 12px" }}>&amp;</span>}
      {bride}
    </div>
  );
}

export function Notice({ title, body }: { title: string; body: ReactNode }) {
  return (
    <Wrap style={{ padding: "120px 26px 40px", textAlign: "center" }}>
      <Logo style={{ marginBottom: 60 }} />
      <div style={{ fontFamily: GB.serif, fontSize: 21, fontWeight: 700, marginBottom: 16, lineHeight: 1.6 }}>{title}</div>
      <div style={{ fontFamily: GB.serif, fontSize: 15, lineHeight: 1.9, color: GB.muted }}>{body}</div>
    </Wrap>
  );
}
