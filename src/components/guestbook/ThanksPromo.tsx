"use client";

import { KAKAO_CHAT_URL } from "@/components/FloatingCta";
import { trackKakaoChatClick } from "@/lib/analytics";
import { GB, Label } from "./ui";

const HOME = "/?utm_source=thanks_page&utm_medium=alimtalk&utm_campaign=guestbook";

const POINTS = [
  ["호텔식 응대", "정장 차림의 버틀러가 하객을 맞이해요"],
  ["1원까지 정확한 정산", "축의 기록을 신랑측·신부측 엑셀로 드려요"],
  ["QR 방명록 · 감사 인사", "지금 보고 계신 이 페이지도 함께 만들어 드려요"],
];

// 감사 인사 페이지 아래 웨딩버틀러 소개 (하객 = 곧 결혼할 수도 있는 분들)
export default function ThanksPromo() {
  return (
    <section style={{ padding: "46px 26px 10px" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wb-logo-192.png" alt="웨딩버틀러 로고" width={64} height={64} style={{ display: "block", width: 64, height: 64, borderRadius: 14, margin: "0 auto 10px" }} />
      <Label>WEDDING BUTLER</Label>
      <div style={{ fontFamily: GB.serif, fontSize: 21, fontWeight: 700, textAlign: "center", margin: "14px 0 10px", lineHeight: 1.6 }}>오늘 축의대,<br />웨딩버틀러가 지켰습니다</div>
      <p style={{ textAlign: "center", fontSize: 14, color: "#666666", lineHeight: 1.8, margin: "0 0 22px" }}>곧 결혼을 앞두고 계신가요?<br />축의대는 가족·친구에게 부탁하지 않아도 돼요.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/butlers.jpeg" alt="웨딩버틀러 축의대 현장" style={{ width: "100%", aspectRatio: "16 / 10", objectFit: "cover", borderRadius: 6, display: "block" }} />
      <ul style={{ listStyle: "none", padding: 0, margin: "20px 0 0" }}>
        {POINTS.map(([t, d]) => (
          <li key={t} style={{ fontSize: 14, color: "#555555", lineHeight: 1.7, padding: "12px 0", borderBottom: "1px solid #EEEEEE" }}>
            <b style={{ display: "block", color: GB.text, fontWeight: 500, fontSize: 15 }}>{t}</b>{d}
          </li>
        ))}
      </ul>
      <a href={HOME} style={{ display: "block", marginTop: 24, background: GB.text, color: "#FFFFFF", textAlign: "center", padding: 16, borderRadius: 28, fontSize: 15, textDecoration: "none" }}>웨딩버틀러 축의대 대행 알아보기</a>
      <a href={KAKAO_CHAT_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackKakaoChatClick("thanks_page")} style={{ display: "block", textAlign: "center", fontSize: 13, color: "#999999", marginTop: 12, textDecoration: "none" }}>카카오톡으로 가볍게 문의하기 ›</a>
    </section>
  );
}
