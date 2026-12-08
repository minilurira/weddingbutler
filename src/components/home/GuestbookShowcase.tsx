import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { fontDisplay, fontSerif } from "@/lib/style";

const ITEMS = [
  ["write", "QR로 방명록 작성", "앱 설치 없이 축하를 남겨요"],
  ["tablet", "예식장 QR 화면", "두 분의 사진으로 꾸며요"],
  ["thanks", "예식 후 감사 인사", "하객에게 알림톡으로 전해요"],
] as const;

// 홈 화면의 QR 방명록 소개. 자세한 내용은 /guestbook
export function GuestbookShowcase() {
  return (
    <section id="guestbook" style={{ padding: "clamp(64px,10vw,110px) clamp(18px,5vw,24px)" }}>
      <Reveal style={{ maxWidth: 1040, margin: "0 auto", textAlign: "center" }}>
        <p style={{ fontFamily: fontDisplay, fontSize: 14, letterSpacing: "0.4em", color: "#A9647E", margin: "0 0 16px" }}>QR GUESTBOOK</p>
        <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(23px,4.8vw,34px)", fontWeight: 400, margin: "0 0 12px", letterSpacing: "-0.025em", lineHeight: 1.5, wordBreak: "keep-all" }}>하객의 축하를 남기고, 감사 인사까지 한 번에</h2>
        <p style={{ margin: 0, fontSize: 15, color: "#8A6F78" }}>모든 요금제에 포함된 모바일 방명록</p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 32, marginTop: 44 }}>
          {ITEMS.map(([name, title, body]) => {
            const tablet = name === "tablet";
            return (
              <figure key={name} style={{ margin: 0, width: tablet ? "min(480px, 100%)" : "min(230px, 70%)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/img/guestbook/${name}.jpg`} alt={`${title} 화면 예시`} loading="lazy" style={{ display: "block", width: "100%", height: "auto", border: "8px solid #1F1519", borderRadius: tablet ? 22 : 30, background: "#fff", boxShadow: "0 18px 40px rgba(60,30,45,.18)" }} />
                <figcaption style={{ marginTop: 18 }}>
                  <b style={{ display: "block", fontFamily: fontSerif, fontWeight: 400, fontSize: 17 }}>{title}</b>
                  <span style={{ fontSize: 13.5, color: "#8A6F78" }}>{body}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>
        <Link href="/guestbook" style={{ display: "inline-block", marginTop: 40, background: "#33232A", color: "#fff", borderRadius: 999, padding: "15px 34px", fontSize: 15 }}>QR 방명록 자세히 보기 <span aria-hidden="true">→</span></Link>
      </Reveal>
    </section>
  );
}
