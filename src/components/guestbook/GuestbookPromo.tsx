"use client";

import { KAKAO_CHAT_URL } from "@/components/FloatingCta";
import { trackKakaoChatClick } from "@/lib/analytics";
import { GB, Label } from "./ui";

// 방명록 작성 화면용 웨딩버틀러 소개. 방명록은 예식 전날부터 열리므로 "오늘 지켰습니다" 같은 시점 표현은 쓰지 않는다.
const HOME = "/?utm_source=guestbook_form&utm_medium=qr&utm_campaign=guestbook_done";
const HOME_LINE = "/?utm_source=guestbook_form&utm_medium=qr&utm_campaign=guestbook_line";

const POINTS = [
  ["호텔식 응대", "정장 차림의 버틀러가 하객을 맞이해요"],
  ["1원까지 정확한 정산", "축의 기록을 신랑측·신부측 엑셀로 드려요"],
  ["QR 방명록 · 감사 인사", "방금 쓰신 이 방명록도 함께 만들어 드려요"],
];

/** 작성 화면 버튼 아래 한 줄 안내. 쓰던 내용이 지워지지 않게 새 탭으로 연다. */
export function GuestbookPromoLine() {
  return (
    <a
      href={HOME_LINE}
      target="_blank"
      rel="noopener noreferrer"
      style={{ display: "block", margin: "28px 0 6px", padding: "13px 14px", background: GB.gray, borderRadius: 10, textAlign: "center", fontSize: 12.5, color: GB.muted, lineHeight: 1.6, textDecoration: "none", wordBreak: "keep-all" }}
    >
      이 방명록과 축의대는 <b style={{ color: GB.soft, fontWeight: 600 }}>웨딩버틀러</b>가 함께해요
      <br />
      결혼 준비 중이신가요? <span style={{ color: GB.pink }}>알아보기 ›</span>
    </a>
  );
}

/** 작성 완료 화면 아래 소개 블록 */
export default function GuestbookPromo() {
  return (
    <section style={{ padding: "40px 0 10px", borderTop: `1px solid ${GB.line}`, marginTop: 44, textAlign: "left" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wb-logo-192.png" alt="웨딩버틀러 로고" width={64} height={64} style={{ display: "block", width: 64, height: 64, borderRadius: 14, margin: "0 auto 10px" }} />
      <Label>WEDDING BUTLER</Label>
      <div style={{ fontFamily: GB.serif, fontSize: 19, fontWeight: 700, textAlign: "center", margin: "14px 0 10px", lineHeight: 1.6 }}>곧 결혼을 앞두고 계신가요?</div>
      <p style={{ textAlign: "center", fontSize: 14, color: "#666666", lineHeight: 1.8, margin: "0 0 18px", wordBreak: "keep-all" }}>축의대는 가족·친구에게 부탁하지 않아도 돼요.<br />이 예식의 축의대도 웨딩버틀러가 맡고 있어요.</p>
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {POINTS.map(([t, d]) => (
          <li key={t} style={{ fontSize: 13.5, color: "#555555", lineHeight: 1.7, padding: "11px 0", borderBottom: "1px solid #EEEEEE" }}>
            <b style={{ display: "block", color: GB.text, fontWeight: 500, fontSize: 14.5 }}>{t}</b>{d}
          </li>
        ))}
      </ul>
      <a href={HOME} style={{ display: "block", marginTop: 22, background: GB.text, color: "#FFFFFF", textAlign: "center", padding: 15, borderRadius: 28, fontSize: 15, textDecoration: "none" }}>웨딩버틀러 축의대 대행 알아보기</a>
      <a href={KAKAO_CHAT_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackKakaoChatClick("guestbook_done")} style={{ display: "block", textAlign: "center", fontSize: 13, color: "#999999", marginTop: 12, textDecoration: "none" }}>카카오톡으로 가볍게 문의하기 ›</a>
    </section>
  );
}
