"use client";

import Link from "next/link";
import { fontDisplay } from "@/lib/style";
import { useReservation } from "@/components/ReservationProvider";
import { INSTAGRAM_URL, NAVER_BLOG_URL, NAVER_PLACE_URL, SHOW_CEO } from "@/lib/seo";

function openBizInfo() {
  window.open("https://www.ftc.go.kr/bizCommPop.do?wrkr_no=6770803502", "bizCommPop", "width=750,height=700");
}

function openInicisMark() {
  window.open(
    "https://mark.inicis.com/mark/popup_v3.php?mid=MOI3862967",
    "mark",
    "scrollbars=no,resizable=no,width=565,height=683"
  );
}

function InicisMark() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        marginTop: 24,
        paddingTop: 22,
        borderTop: "1px solid rgba(233,202,209,0.18)",
      }}
    >
      <img
        src="https://image.inicis.com/mkt/certmark/inipay/inipay_74x74_color.png"
        alt="클릭하시면 이니시스 결제시스템의 유효성을 확인하실 수 있습니다."
        onClick={openInicisMark}
        className="inicis-mark-hover"
        style={{
          width: 54,
          height: 54,
          display: "block",
          border: "none",
          borderRadius: 3,
          background: "#FFFFFF",
          cursor: "pointer",
          opacity: 0.92,
          transition: "opacity .2s ease",
        }}
      />
      <span style={{ fontSize: 12, lineHeight: 1.8, color: "#D8C3C9" }}>
        KG이니시스 안전결제
        <br />
        에스크로 가맹점 확인
      </span>
    </div>
  );
}

const socialIconStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: "50%",
  border: "1px solid rgba(233,202,209,0.35)",
  color: "#E9CAD1",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

function SocialLinks() {
  return (
    <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="웨딩버틀러 인스타그램"
        title="인스타그램"
        style={socialIconStyle}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <a
        href={NAVER_BLOG_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="웨딩버틀러 네이버 블로그"
        title="네이버 블로그"
        style={socialIconStyle}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4 3h5.6l4.8 7.4V3H20v18h-5.6l-4.8-7.4V21H4z" />
        </svg>
      </a>
      <a
        href={NAVER_PLACE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="웨딩버틀러 네이버 플레이스"
        title="네이버 플레이스"
        style={socialIconStyle}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.4" />
        </svg>
      </a>
    </div>
  );
}

function BusinessInfo({ style }: { style: React.CSSProperties }) {
  return (
    <p style={style}>
      웨딩버틀러 · 대표 이강 · 사업자등록번호 677-08-03502
      <br />
      통신판매업신고{" "}
      <a onClick={openBizInfo} style={{ color: "#D8C3C9", cursor: "pointer" }} className="footer-legal-hover">
        제2026-성남분당A-0820호
      </a>
      <br />
      경기도 성남시 분당구 운중로 124, 8층 804-S80호
      <br />
      고객센터 010-4418-1003 (매일 09:00~22:00) · cs@weddingbutler.co.kr
      <br />
      카카오톡 채널 @웨딩버틀러
      <br />© 2026 Wedding Butler. All rights reserved.
    </p>
  );
}

const legalLinkStyle = { color: "#9A8189" } as const;

function LegalLinks() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20, marginTop: 18, fontSize: 12.5 }}>
      {SHOW_CEO && (
        <Link href="/ceo" style={legalLinkStyle} className="footer-legal-hover">
          대표버틀러 소개
        </Link>
      )}
      <Link href="/guide" style={legalLinkStyle} className="footer-legal-hover">
        축의대행 가이드
      </Link>
      <Link href="/terms" style={legalLinkStyle} className="footer-legal-hover">
        서비스 이용약관
      </Link>
      <Link href="/terms/invitation" style={legalLinkStyle} className="footer-legal-hover">
        모바일 청첩장 약관
      </Link>
      <Link href="/privacy" style={{ ...legalLinkStyle, fontWeight: 700 }} className="footer-legal-hover">
        개인정보처리방침
      </Link>
    </div>
  );
}

export function Footer({ full = false }: { full?: boolean }) {
  const { openModal } = useReservation();

  if (!full) {
    return (
      <footer style={{ background: "#33232A", padding: "clamp(40px,7vw,56px) clamp(18px,5vw,24px) 40px" }}>
        <div style={{ maxWidth: 1180, margin: "0 auto" }}>
          <div style={{ fontFamily: fontDisplay, fontSize: 20, letterSpacing: "0.22em", color: "#E9CAD1" }}>
            WEDDING BUTLER
          </div>
          <SocialLinks />
          <BusinessInfo style={{ fontSize: 12, lineHeight: 1.9, color: "#B79AA3", margin: "22px 0 0" }} />
          <LegalLinks />
          <InicisMark />
        </div>
      </footer>
    );
  }

  return (
    <footer style={{ background: "#33232A", padding: "clamp(48px,8vw,70px) clamp(18px,5vw,24px) 44px" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px,1fr))",
            gap: 40,
            paddingBottom: 44,
            borderBottom: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <div>
            <div style={{ fontFamily: fontDisplay, fontSize: 20, letterSpacing: "0.22em", color: "#E9CAD1" }}>
              WEDDING BUTLER
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.9, color: "#9A8189", margin: "16px 0 0" }}>
              축의대행 · 축의금 대행 전문 서비스
              <br />
              두 분의 하루를 지킵니다.
            </p>
            <SocialLinks />
          </div>
          <div>
            <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "#D8C3C9", marginBottom: 16 }}>SERVICE</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
              <Link href="/service" style={{ color: "#9A8189" }}>
                서비스 소개
              </Link>
              <Link href="/pricing" style={{ color: "#9A8189" }}>
                가격안내
              </Link>
              {SHOW_CEO && (
                <Link href="/ceo" style={{ color: "#9A8189" }}>
                  대표버틀러 소개
                </Link>
              )}
              <Link href="/guide" style={{ color: "#9A8189" }}>
                축의대행 가이드
              </Link>
              <Link href="/contact" style={{ color: "#9A8189" }}>
                문의하기
              </Link>
              <a onClick={() => openModal()} style={{ color: "#9A8189", cursor: "pointer" }}>
                예약 · 결제
              </a>
              <Link href="/reservation/lookup" style={{ color: "#9A8189" }}>
                예약 조회 · 취소
              </Link>
              <Link href="/#faq" style={{ color: "#9A8189" }}>
                자주 묻는 질문
              </Link>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, letterSpacing: "0.2em", color: "#D8C3C9", marginBottom: 16 }}>CONTACT</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14, color: "#9A8189" }}>
              <a href="tel:01044181003" style={{ color: "#9A8189" }}>
                010-4418-1003
              </a>
              <span>
                경기 성남시 분당구 운중로 124
                <br />
                8층 804-S80호
              </span>
              <span>카카오톡 채널 @웨딩버틀러</span>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" style={{ color: "#9A8189" }}>
                인스타그램 @wedding_butler2026
              </a>
              <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" style={{ color: "#9A8189" }}>
                네이버 블로그
              </a>
              <a href={NAVER_PLACE_URL} target="_blank" rel="noopener noreferrer" style={{ color: "#9A8189" }}>
                네이버 플레이스
              </a>
            </div>
          </div>
        </div>
        <BusinessInfo style={{ fontSize: 12, lineHeight: 1.9, color: "#B79AA3", margin: "26px 0 0" }} />
        <LegalLinks />
        <InicisMark />
      </div>
    </footer>
  );
}
