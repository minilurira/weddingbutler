"use client";

import { useEffect } from "react";
import { trackContactPageView, trackKakaoChatClick } from "@/lib/analytics";
import { KakaoIcon, KAKAO_CHAT_URL } from "@/components/FloatingCta";

// 문의는 카카오톡 채널로만 받는다 (2026-12-06, 홈페이지 문의 양식 삭제).
// 이 화면은 채널 채팅으로 안내하고 전화·상담 시간만 보여 준다.
export function ContactSection() {
  useEffect(() => {
    trackContactPageView();
  }, []);

  return (
    <section style={{ padding: "0 clamp(18px,5vw,24px) clamp(64px,10vw,100px)" }}>
      <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ background: "#FFFFFF", border: "1px solid #E7D5DA", borderRadius: 6, padding: "clamp(30px,6vw,48px) clamp(20px,5vw,40px)", textAlign: "center" }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: "50%",
              background: "#FEE500",
              color: "#191600",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 20px",
            }}
          >
            <KakaoIcon size={28} />
          </div>
          <h2 style={{ fontFamily: "var(--font-serif), serif", fontSize: "clamp(21px,4.6vw,25px)", fontWeight: 600, margin: "0 0 12px" }}>
            카카오톡 채널로 문의해 주세요
          </h2>
          <p style={{ fontSize: 15, lineHeight: 1.9, color: "#6B5A60", margin: "0 0 28px" }}>
            요금, 지역, 예식 일정 등 궁금한 점을 채팅으로 남겨 주시면
            <br />
            확인하는 대로 답변드립니다.
          </p>
          <a
            href={KAKAO_CHAT_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackKakaoChatClick("contact")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              width: "100%",
              maxWidth: 360,
              padding: "17px 24px",
              borderRadius: 999,
              background: "#FEE500",
              color: "#191600",
              fontSize: 16,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <KakaoIcon size={18} />
            카카오톡 채널 문의하기
          </a>
          <p style={{ fontSize: 13, color: "#9A8189", margin: "14px 0 0" }}>채널 @웨딩버틀러</p>
        </div>
        <div style={{ background: "#33232A", borderRadius: 6, padding: "34px 30px" }}>
          <div style={{ fontFamily: "var(--font-display), serif", fontSize: 13, letterSpacing: "0.34em", color: "#E9CAD1", marginBottom: 20 }}>DIRECT</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,220px),1fr))", gap: "20px 32px", fontSize: 14, color: "#F3E9EB", lineHeight: 1.7 }}>
            <div>
              <div style={{ fontSize: 12, color: "#B79AA3", marginBottom: 4 }}>전화</div>
              <a href="tel:01044181003" style={{ color: "#F3E9EB" }}>
                010-4418-1003
              </a>
            </div>
            <div>
              <div style={{ fontSize: 12, color: "#B79AA3", marginBottom: 4 }}>상담 시간</div>
              평일 10:00 – 19:00
              <br />
              주말·공휴일은 예식 현장 운영
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
