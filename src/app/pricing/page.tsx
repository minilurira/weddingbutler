import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OpenModalButton } from "@/components/OpenModalButton";
import { BOOKING_OPEN_UNTIL_LABEL } from "@/lib/booking-calendar";
import { fontDisplay, fontSerif } from "@/lib/style";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { DESK_TYPE, EVENT, isEventShowing } from "@/lib/plans";

// 연말 이벤트 표시가 기간이 끝나면 저절로 사라지도록 한 시간마다 다시 그린다.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "축의금 대행 가격안내, 연말 이벤트 35만원부터",
  description: "축의금 대행·축의대행 가격안내. 연말 이벤트 35만원부터, 하객 규모와 축의대 유형에 맞춘 네 가지 요금, 부가세 포함.",
  alternates: { canonical: "/pricing" },
};

const CARDS = [
  {
    plan: "small" as const,
    eyebrow: "01 SMALL CARE",
    name: "스몰케어",
    priceWhole: "39",
    dark: false,
    bullets: ["하객 100명 이하 예식 (신랑측 또는 신부측)", "웨딩버틀러 2명 배정", "축의금 접수 · 봉투 번호 기록 · 하객 안내", "봉투 · 식대 집계 엑셀 파일 제공"],
  },
  {
    plan: "standard" as const,
    eyebrow: "02 STANDARD",
    name: "스탠다드",
    priceWhole: "45",
    dark: true,
    bullets: ["하객 101~200명 예식 (신랑측 또는 신부측, 200명 초과 시 1명당 2,000원 추가)", "웨딩버틀러 2명 배정", "스몰케어 구성 포함 · 정산 리포트 제공", "버틀러 추가 가능 (1명당 100,000원)"],
  },
  {
    plan: "smallboth" as const,
    eyebrow: "03 SMALL BOTH",
    name: "스몰양가",
    priceWhole: "40",
    dark: false,
    bullets: ["양가 각 하객 60명 이하 예식", "웨딩버틀러 2명 배정", "양가 통합 축의대 1곳 운영 · 통합 기록", "봉투 · 식대 집계 엑셀 파일 제공"],
  },
  {
    plan: "premium" as const,
    eyebrow: "04 PREMIUM",
    name: "프리미엄",
    priceWhole: "80",
    dark: false,
    bullets: ["양가 합계 하객 400명 기준", "웨딩버틀러 4명 배정 (양가 2명씩)", "신랑측 · 신부측 축의대 2곳 분리 운영", "버틀러 추가 가능 (1명당 100,000원)"],
  },
];

// 검색용 요금 구조화 데이터. 요금이 바뀌면 CARDS와 함께 고친다.
const PRICING_LD = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "축의대행 · 축의대대행",
  serviceType: "축의대행",
  provider: { "@type": "LocalBusiness", name: SITE_NAME, url: SITE_URL },
  areaServed: ["서울특별시", "경기도"],
  url: `${SITE_URL}/pricing`,
  offers: CARDS.map((c) => ({
    "@type": "Offer",
    name: c.name,
    description: c.bullets[0],
    price: String(Number(c.priceWhole) * 10000),
    priceCurrency: "KRW",
    url: `${SITE_URL}/pricing`,
  })),
};

const COMPARE_HEAD = ["스몰케어", "스탠다드", "스몰양가", "프리미엄"];

const COMPARE_ROWS: [string, string, string, string, string][] = [
  ["기본 요금", "39만원", "45만원", "40만원", "80만원"],
  ["축의대 유형", "한측 축의대", "한측 축의대", "양가 통합 (1곳)", "양가 분리 (2곳)"],
  ["기준 하객", "100명 이하", "101~200명", "양가 각 60명 이하", "양가 합계 400명"],
  ["배정 버틀러", "2명", "2명", "2명", "4명"],
  ["제공 자료", "봉투·식대 집계 엑셀", "정산 리포트", "봉투·식대 집계 엑셀", "정산 리포트"],
  ["기준 초과 하객", "1명당 2,000원", "1명당 2,000원", "1명당 2,000원", "1명당 2,000원"],
  ["버틀러 추가", "해당 없음", "1명 10만원", "해당 없음", "1명 10만원"],
  ["개봉 집계", "무료", "무료", "무료", "무료"],
];

const EVENT_ROW: [string, string, string, string, string] = [
  "연말 이벤트가",
  ...(["small", "standard", "smallboth", "premium"] as const).map((k) => EVENT.prices[k] / 10000 + "만원"),
] as [string, string, string, string, string];

const EXTRA_COSTS = [
  { label: "기준 초과 하객", value: "1명당 2,000원", note: "접수대에서 접수한 하객 기준 · 혼주·예식장이 직접 안내한 하객은 세지 않습니다" },
  { label: "버틀러 추가", value: "1명당 100,000원", note: "스탠다드 · 프리미엄" },
  { label: "서비스 지역 외", value: "5~15만원", note: "서울·경기·인천 외 지역은 거리에 따라 출장비가 추가됩니다(지역별 금액은 아래 유의사항 참고)" },
  { label: "개봉 집계", value: "무료", note: null as string | null },
];

const RECORDING = [
  {
    name: "밀봉",
    tag: "기본",
    body: "봉투를 열지 않고, 받은 순서대로 번호를 붙여 성함·신랑측/신부측과 함께 기록합니다. 봉투는 그대로 봉인해 전달드립니다.",
    responsibility: "전달한 봉투 매수와 봉인 상태",
    caveat: null as string | null,
  },
  {
    name: "개봉 집계",
    tag: "무료",
    body: "예식이 끝나고 접수를 마감한 뒤, 버틀러 2명이 카메라 앞에서 번호 순서대로 봉투를 열어 봉투별 금액과 신랑측·신부측 합계, 총액을 정리합니다. 현금은 봉투 원본과 함께 전달드리며, 인수자께서 집계 과정에 함께하실 수 있습니다.",
    responsibility: "리포트의 총액과 전달한 현금의 일치",
    caveat: "하객이 봉투에 적은 금액과 실제 금액의 차이, 빈 봉투·위조지폐는 책임 범위에 포함되지 않습니다",
  },
];

const INCLUDED = [
  "축의금 접수 및 실시간 접수 현황",
  "방명록 안내 · 정리",
  "QR 방명록 · 감사 인사 페이지",
  "하객 안내 및 인원 관리",
  "답례품 전달 안내",
  "2인 교차 검수 정산",
  "엑셀 정산 리포트 당일 전달",
  "현금영수증 발행가능",
];

const NOTICES: { icon: string; title: string; body: React.ReactNode }[] = [
  {
    icon: "◷",
    title: "예약 및 결제",
    body: (
      <>
        <NoticeItem>예약할 때 결제 방식을 고르실 수 있습니다. 예약금 결제 후 현장결제는 예약금 10만원을 카드로 결제하고 나머지를 예식 당일 현장에서 결제하며, 전액결제는 총 금액을 카드로 한 번에 결제해 현장에서 결제할 금액이 없습니다.</NoticeItem>
        <NoticeItem>카드 결제가 끝나면 예약이 확정됩니다.</NoticeItem>
        <NoticeItem small>현장 결제 금액(잔금, 기준 초과 식권)은 현금으로만 결제할 수 있습니다.</NoticeItem>
        <NoticeItem>예식일 3일 전까지, {BOOKING_OPEN_UNTIL_LABEL} 예식까지 온라인 예약을 받습니다.</NoticeItem>
      </>
    ),
  },
  {
    icon: "↺",
    title: "취소 및 환불",
    body: (
      <>
        <div style={{ overflowX: "auto", margin: "0 0 14px" }}>
          <table style={{ width: "100%", minWidth: 320, borderCollapse: "collapse", fontSize: 14 }}>
            <tbody>
              <tr>
                <th style={{ textAlign: "left", padding: "10px 14px", background: "#FAF3F5", color: "#6B5A60", fontWeight: 500, border: "1px solid #F0E3E6" }}>취소 시점</th>
                <th style={{ textAlign: "left", padding: "10px 14px", background: "#FAF3F5", color: "#6B5A60", fontWeight: 500, border: "1px solid #F0E3E6" }}>결제한 금액 환불</th>
              </tr>
              <tr>
                <td style={{ padding: "10px 14px", border: "1px solid #F0E3E6", color: "#4A3B41" }}>예식 7일 전까지</td>
                <td style={{ padding: "10px 14px", border: "1px solid #F0E3E6", color: "#4A3B41" }}>전액 환불</td>
              </tr>
              <tr>
                <td style={{ padding: "10px 14px", border: "1px solid #F0E3E6", color: "#4A3B41" }}>예식 6일 전 ~ 3일 전</td>
                <td style={{ padding: "10px 14px", border: "1px solid #F0E3E6", color: "#4A3B41" }}>50% 환불</td>
              </tr>
              <tr>
                <td style={{ padding: "10px 14px", border: "1px solid #F0E3E6", color: "#4A3B41" }}>예식 2일 전 ~ 당일</td>
                <td style={{ padding: "10px 14px", border: "1px solid #F0E3E6", color: "#4A3B41" }}>30% 환불</td>
              </tr>
            </tbody>
          </table>
        </div>
        <NoticeItem>예약 후 7일 이내 취소는 예식일과 관계없이 전액 환불됩니다. (예식 7일 전 당일에 예약하신 경우는 위 표를 따릅니다)</NoticeItem>
        <NoticeItem>예식 7일 전까지 알려 주시면 한 번 무료로 날짜를 바꿔 드립니다. (버틀러 배정 가능 시)</NoticeItem>
        <NoticeItem>천재지변, 감염병 관련 행정명령, 신랑·신부 또는 직계가족 상(喪)으로 예식이 취소되면 전액 환불됩니다.</NoticeItem>
        <NoticeItem>웨딩버틀러 사정으로 서비스를 못 하게 되면 전액 환불하고 총 금액의 10%를 배상합니다.</NoticeItem>
      </>
    ),
  },
  {
    icon: "!",
    title: "사전 확인 필수",
    body: (
      <>
        <NoticeItem>접수대 운영에 테이블·의자·전원 확보가 필요하니, 예식장에 설치 가능 여부를 확인해 주세요.</NoticeItem>
        <NoticeItem>예식 7일 전 사전 통화에서 예식장 구조, 신랑·신부측 구분 방법, 하객 기준, 인수자를 확인합니다.</NoticeItem>
      </>
    ),
  },
  {
    icon: "⌸",
    title: "하객 기준",
    body: (
      <>
        <NoticeLabel>기준 하객 수</NoticeLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 20 }}>
          <NoticeItem>스몰케어 — 버틀러 2명, 하객 100명 이하</NoticeItem>
          <NoticeItem>스몰양가 — 버틀러 2명, 양가 각 60명 이하 (양가 합계 120명 기준)</NoticeItem>
          <NoticeItem>스탠다드 — 버틀러 2명, 하객 101 ~ 200명</NoticeItem>
          <NoticeItem>프리미엄 — 버틀러 4명, 양가 합계 400명</NoticeItem>
        </div>
        <NoticeLabel>기준 초과 시</NoticeLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 20 }}>
          <NoticeItem>기준을 넘긴 하객은 1명당 2,000원이 추가됩니다.</NoticeItem>
          <NoticeItem>접수대에서 접수한 하객만 셉니다.</NoticeItem>
          <NoticeItem>혼주·예식장이 직접 안내한 하객은 산정에 포함하지 않습니다.</NoticeItem>
        </div>
        <div style={{ background: "#FAF4F5", borderRadius: 6, padding: "18px 20px" }}>
          <NoticeLabel muted>예시</NoticeLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <NoticeItem small>스몰케어 하객 130명 → 30명 초과, 6만원 추가</NoticeItem>
            <NoticeItem small>스몰양가 양가 합계 140명 → 20명 초과, 4만원 추가</NoticeItem>
            <NoticeItem small>스탠다드 하객 220명 → 20명 초과, 4만원 추가</NoticeItem>
            <NoticeItem small>프리미엄 양가 합계 460명 → 60명 초과, 12만원 추가</NoticeItem>
          </div>
        </div>
      </>
    ),
  },
  {
    icon: "ⓘ",
    title: "참고 안내",
    body: (
      <>
        <NoticeItem>서비스는 축의금 접수대 구역 내에서 진행되며, 해당 구역 밖에서 발생한 사안에 대해서는 책임을 지지 않습니다.</NoticeItem>
        <NoticeItem>축의금은 예약 때 또는 사전 통화 때 지정하신 인수자께만 전달합니다. 지정되지 않은 분이 요청하시면 의뢰인께 직접 확인한 뒤 전달합니다.</NoticeItem>
        <NoticeItem>서울·경기·인천은 출장비가 없고, 그 외 지역은 출장비가 추가됩니다: 대전·세종·충북·충남·강원 영서 5만원, 강원 영동·전북·대구·경북 10만원, 광주·전남·부산·울산·경남 15만원 (제주는 문의).</NoticeItem>
      </>
    ),
  },
];

function NoticeItem({ children, small }: { children: React.ReactNode; small?: boolean }) {
  return (
    <div style={{ display: "flex", gap: 9, fontSize: small ? 13 : 14, lineHeight: small ? 1.7 : 1.75, color: "#6B5A60" }}>
      <span style={{ color: "#CBA9B4" }}>·</span>
      <span>{children}</span>
    </div>
  );
}

function NoticeLabel({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return <p style={{ fontSize: 12, letterSpacing: "0.08em", color: muted ? "#9A8189" : "#A9647E", margin: "0 0 10px", fontWeight: 500 }}>{children}</p>;
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 14 }}>
      <span style={{ display: "block", width: 26, height: 1, background: "#CBA9B4" }} />
      <span style={{ fontFamily: fontDisplay, fontSize: 13, letterSpacing: "0.4em", color: "#A9647E" }}>{children}</span>
      <span style={{ display: "block", width: 26, height: 1, background: "#CBA9B4" }} />
    </div>
  );
}

export default function PricingPage() {
  const eventOn = isEventShowing();
  const compareRows = eventOn ? [COMPARE_ROWS[0], EVENT_ROW, ...COMPARE_ROWS.slice(1)] : COMPARE_ROWS;
  return (
    <div style={{ width: "100%", overflowX: "hidden", background: "#F3E9EB", minHeight: "100vh" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PRICING_LD) }} />
      <Header active="pricing" />

      <section style={{ padding: "clamp(54px,9vw,90px) clamp(18px,5vw,24px) clamp(36px,6vw,60px)", textAlign: "center" }}>
        <p style={{ fontFamily: fontDisplay, fontSize: 14, letterSpacing: "0.4em", color: "#A9647E", margin: "0 0 16px" }}>PRICE PLANS</p>
        <h1 style={{ fontFamily: fontSerif, fontSize: "clamp(27px,6.2vw,40px)", fontWeight: 400, margin: "0 0 18px", letterSpacing: "-0.025em" }}>가격안내</h1>
        <p style={{ fontSize: 16, lineHeight: 1.9, color: "#5E4D53", fontWeight: 300, margin: 0 }}>하객 규모와 축의대 유형에 맞춰 네 가지로 준비했습니다. 모든 금액은 부가세 포함입니다.</p>
        {eventOn && (
          <div style={{ marginTop: 30 }}>
            <p style={{ fontFamily: fontDisplay, fontSize: 13, letterSpacing: "0.36em", color: "#A9647E", margin: "0 0 8px", display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <span style={{ width: 28, height: 1, background: "#C99AAB" }} />
              YEAR-END EVENT
              <span style={{ width: 28, height: 1, background: "#C99AAB" }} />
            </p>
            <p style={{ fontSize: 15.5, lineHeight: 1.7, color: "#8E3F5F", margin: 0 }}>
              {EVENT.name} · <b style={{ fontWeight: 600 }}>{EVENT.label}</b> 이벤트가 적용 <span style={{ color: "#9A8189" }}>(밀봉 · 개봉 집계 모두)</span>
            </p>
          </div>
        )}
      </section>

      <section style={{ padding: "0 clamp(18px,5vw,24px) clamp(56px,9vw,90px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,270px),1fr))", gap: 20, alignItems: "start" }}>
          {CARDS.map((c) => {
            const eventPrice = eventOn ? EVENT.prices[c.plan] / 10000 : null;
            return (
            <div
              key={c.plan}
              style={{
                position: "relative",
                background: c.dark ? "#33232A" : "#FFFFFF",
                border: "1px solid " + (c.dark ? "#33232A" : "#E7D5DA"),
                borderRadius: 4,
                padding: "46px 30px 38px",
              }}
            >
              {c.dark && (
                <div style={{ position: "absolute", top: -13, left: 36, background: "#A9647E", color: "#fff", fontSize: 12, letterSpacing: "0.14em", padding: "6px 14px", borderRadius: 999 }}>
                  BEST
                </div>
              )}
              <p style={{ fontFamily: fontDisplay, fontSize: 13, letterSpacing: "0.34em", color: c.dark ? "#E9CAD1" : "#A9647E", margin: "0 0 10px" }}>{c.eyebrow}</p>
              <h2 style={{ fontFamily: fontSerif, fontSize: 28, fontWeight: 400, margin: "0 0 12px", color: c.dark ? "#FFFFFF" : undefined }}>{c.name}</h2>
              <span
                style={{
                  display: "inline-block",
                  fontSize: 12,
                  fontWeight: 500,
                  padding: "4px 10px",
                  borderRadius: 999,
                  marginBottom: 22,
                  ...(c.plan === "smallboth" || c.plan === "premium"
                    ? { background: c.dark ? "#F3E9EB" : "#33232A", color: c.dark ? "#33232A" : "#F3E9EB" }
                    : { background: c.dark ? "rgba(255,255,255,0.12)" : "#F6ECEF", color: c.dark ? "#E9CAD1" : "#A9647E" }),
                }}
              >
                {DESK_TYPE[c.plan]}
              </span>
              {eventPrice !== null && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.02em", color: c.dark ? "#E9CAD1" : "#A9647E" }}>✦ 연말 이벤트가</span>
                  <span style={{ color: c.dark ? "#B79AA3" : "#A8959B", textDecoration: "line-through" }}>{c.priceWhole}만원</span>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 6,
                  paddingBottom: 26,
                  borderBottom: "1px solid " + (c.dark ? "rgba(255,255,255,0.16)" : "#E7D5DA"),
                }}
              >
                <span style={{ fontFamily: fontSerif, fontSize: 46, fontWeight: 500, color: c.dark ? "#FFFFFF" : undefined, letterSpacing: "-0.02em" }}>{eventPrice ?? c.priceWhole}</span>
                <span style={{ fontSize: 18, color: c.dark ? "#F3E9EB" : "#473A3F" }}>만원</span>
                <span style={{ fontSize: 13, color: c.dark ? "#B79AA3" : "#9A8189", marginLeft: 6 }}>VAT 포함</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14, margin: "28px 0 34px" }}>
                {c.bullets.map((b) => (
                  <div key={b} style={{ display: "flex", gap: 10, fontSize: 15, color: c.dark ? "#F3E9EB" : "#473A3F", lineHeight: 1.7 }}>
                    <span style={{ color: c.dark ? "#E9CAD1" : "#A9647E" }}>·</span>
                    <span>{b}</span>
                  </div>
                ))}
              </div>
              <OpenModalButton
                plan={c.plan}
                className={c.dark ? "btn-accent-hover" : "btn-dark-hover"}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "center",
                  padding: 15,
                  borderRadius: 999,
                  fontSize: 15,
                  border: "none",
                  cursor: "pointer",
                  background: c.dark ? "#A9647E" : "#F7F3EA",
                  color: c.dark ? "#FFFFFF" : "#473A3F",
                }}
              >
                이 요금제로 예약
              </OpenModalButton>
            </div>
            );
          })}
        </div>
        {eventOn && (
          <p style={{ maxWidth: 1280, margin: "18px auto 0", fontSize: 13, lineHeight: 1.8, color: "#9A8189", textAlign: "center" }}>
            연말 이벤트가는 {EVENT.label}하신 분께 예식일(내년 포함)과 관계없이 적용되며, 2027년 1월 1일부터 하는 예약은 정가입니다.
          </p>
        )}
      </section>

      <section style={{ padding: "clamp(56px,9vw,90px) clamp(18px,5vw,24px)", background: "rgba(255,255,255,0.75)" }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(23px,4.8vw,30px)", fontWeight: 400, margin: "0 0 34px", letterSpacing: "-0.025em" }}>한 눈에 비교하기</h2>
          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <div style={{ background: "#FFFFFF", border: "1px solid #E7D5DA", borderRadius: 4, overflow: "hidden", minWidth: 760 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr 1fr 1fr 1fr", background: "#33232A" }}>
                <div style={{ padding: "18px 18px", fontSize: 14, color: "#D8C3C9" }}>항목</div>
                {COMPARE_HEAD.map((h) => (
                  <div key={h} style={{ padding: "18px 18px", fontSize: 14, color: "#FFFFFF" }}>{h}</div>
                ))}
              </div>
              {compareRows.map((row, i) => {
                const isEvent = row === EVENT_ROW;
                const isBase = row === COMPARE_ROWS[0] && eventOn;
                return (
                  <div
                    key={row[0]}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.15fr 1fr 1fr 1fr 1fr",
                      background: isEvent ? "#FAF1F4" : undefined,
                      borderBottom: i === compareRows.length - 1 ? undefined : "1px solid #F0E3E6",
                    }}
                  >
                    <div style={{ padding: "18px 18px", fontSize: 14, color: isEvent ? "#8E3F5F" : "#6B5A60", fontWeight: isEvent ? 500 : undefined }}>
                      {row[0]}
                      {isEvent && <span style={{ display: "block", fontSize: 12, fontWeight: 400, color: "#9A8189" }}>{EVENT.label}</span>}
                    </div>
                    {row.slice(1).map((v, j) => (
                      <div
                        key={j}
                        style={{
                          padding: "18px 18px",
                          fontSize: 15,
                          color: isEvent ? "#8E3F5F" : isBase ? "#A8959B" : v === "해당 없음" ? "#9A8189" : undefined,
                          fontWeight: isEvent ? 600 : undefined,
                          textDecoration: isBase ? "line-through" : undefined,
                        }}
                      >
                        {v}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ background: "#FFFFFF", border: "1px solid #E7D5DA", borderRadius: 4, padding: "clamp(22px,4vw,30px) clamp(20px,4vw,32px)", marginTop: 22 }}>
            <h3 style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 500, margin: "0 0 18px" }}>추가 비용</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {EXTRA_COSTS.map((c) => (
                <div key={c.label} style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", alignItems: "baseline" }}>
                  <span style={{ fontSize: 14, color: "#6B5A60", minWidth: 108 }}>{c.label}</span>
                  <span style={{ fontSize: 15, color: "#33232A" }}>{c.value}</span>
                  {c.note && <span style={{ fontSize: 13, lineHeight: 1.8, color: "#9A8189", flex: "1 1 260px" }}>{c.note}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: "clamp(56px,9vw,90px) clamp(18px,5vw,24px)" }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <SectionEyebrow>RECORDING</SectionEyebrow>
          <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(24px,5.2vw,33px)", fontWeight: 400, margin: "0 0 14px", letterSpacing: "-0.025em", textAlign: "center" }}>
            기록 방식
          </h2>
          <p style={{ fontSize: 15, lineHeight: 1.9, color: "#5E4D53", fontWeight: 300, margin: "0 0 34px", textAlign: "center" }}>
            두 가지 중 고르실 수 있습니다. 둘 다 추가 요금이 없습니다.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,300px),1fr))", gap: 18 }}>
            {RECORDING.map((r) => (
              <div key={r.name} style={{ background: "#FFFFFF", border: "1px solid #E7D5DA", borderRadius: 6, padding: "clamp(26px,4vw,34px) clamp(22px,4vw,32px)" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 16 }}>
                  <h3 style={{ fontFamily: fontSerif, fontSize: 19, fontWeight: 500, margin: 0 }}>{r.name}</h3>
                  <span style={{ fontSize: 12, color: "#A9647E", letterSpacing: "0.1em" }}>{r.tag}</span>
                </div>
                <p style={{ fontSize: 14.5, lineHeight: 1.9, color: "#4A3B41", margin: "0 0 14px" }}>{r.body}</p>
                <div style={{ background: "#FAF4F5", borderRadius: 4, padding: "14px 16px" }}>
                  <p style={{ fontSize: 12, color: "#9A8189", margin: "0 0 6px", letterSpacing: "0.06em" }}>책임 범위</p>
                  <p style={{ fontSize: 14, lineHeight: 1.8, color: "#4A3B41", margin: r.caveat ? "0 0 8px" : 0 }}>{r.responsibility}</p>
                  {r.caveat && <p style={{ fontSize: 13, lineHeight: 1.8, color: "#9A8189", margin: 0 }}>{r.caveat}</p>}
                </div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 13.5, lineHeight: 1.9, color: "#9A8189", margin: "22px 0 0" }}>
            기록 방식은 예식 7일 전 사전 통화까지 바꾸실 수 있고, 예식 당일에는 바꿀 수 없습니다.
          </p>
        </div>
      </section>

      <section style={{ padding: "clamp(30px,6vw,60px) clamp(18px,5vw,24px) clamp(40px,7vw,70px)" }}>
        <div
          data-mq="split"
          style={{ maxWidth: 980, margin: "0 auto", display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1fr)", gap: 22, alignItems: "stretch" }}
        >
          <div style={{ background: "#33232A", borderRadius: 6, padding: "clamp(28px,5vw,44px) clamp(22px,5vw,40px)" }}>
            <div style={{ display: "inline-block", background: "#A9647E", color: "#FFFFFF", fontSize: 12, letterSpacing: "0.14em", padding: "6px 14px", borderRadius: 999, marginBottom: 22 }}>
              EVENT
            </div>
            <h2 style={{ fontFamily: fontSerif, fontSize: 28, fontWeight: 400, color: "#FFFFFF", margin: "0 0 16px", lineHeight: 1.45, letterSpacing: "-0.025em" }}>
              블로그 후기 작성하면
              <br />결제 금액의 10% 페이백
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.9, color: "#F3E9EB", margin: "0 0 28px" }}>
              예식 후 서비스 이용 후기를 블로그에 남겨주시면, 실제 결제하신 금액의 10%를 계좌로 돌려드립니다.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 12, fontSize: 14, color: "#F3E9EB", lineHeight: 1.7 }}>
                <span style={{ color: "#E9CAD1" }}>01</span>
                <span>예식 후 30일 이내, 사진 3장 이상 + 500자 이상 포스팅</span>
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 14, color: "#F3E9EB", lineHeight: 1.7 }}>
                <span style={{ color: "#E9CAD1" }}>02</span>
                <span>게시글 링크를 카카오톡 채널 또는 이메일로 전달</span>
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 14, color: "#F3E9EB", lineHeight: 1.7 }}>
                <span style={{ color: "#E9CAD1" }}>03</span>
                <span>확인 후 영업일 기준 5일 내 지정 계좌로 입금</span>
              </div>
            </div>
            <p style={{ fontSize: 12, lineHeight: 1.8, color: "#B79AA3", margin: "24px 0 0" }}>
              ※ 포스팅은 최소 6개월간 유지되어야 하며, 1건의 예식당 1회 지급됩니다.
            </p>
          </div>

          <div style={{ background: "#FFFFFF", border: "1px solid #E7D5DA", borderRadius: 6, padding: "clamp(28px,5vw,44px) clamp(22px,5vw,40px)" }}>
            <p style={{ fontFamily: fontDisplay, fontSize: 13, letterSpacing: "0.34em", color: "#A9647E", margin: "0 0 14px" }}>PAYMENT</p>
            <h2 style={{ fontFamily: fontSerif, fontSize: 26, fontWeight: 400, margin: "0 0 18px", lineHeight: 1.45, letterSpacing: "-0.025em" }}>
              결제 방식은
              <br />두 가지 중에 고르세요
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.9, color: "#5E4D53", fontWeight: 300, margin: "0 0 28px" }}>
              예약할 때 카드로 결제하시면 예약이 확정됩니다 (KG이니시스 구매안전서비스).
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ background: "#F7F3EA", borderRadius: 4, padding: 20 }}>
                <div style={{ fontSize: 12, color: "#9A8189", marginBottom: 8 }}>예약금 결제 후 현장결제</div>
                <div style={{ fontFamily: fontSerif, fontSize: 22, fontWeight: 500 }}>예약금 10만원 카드 결제</div>
                <div style={{ fontSize: 13, color: "#6B5A60", marginTop: 6 }}>나머지 금액은 예식 당일 전달 직전 현장 결제</div>
              </div>
              <div style={{ background: "#F7F3EA", borderRadius: 4, padding: 20 }}>
                <div style={{ fontSize: 12, color: "#9A8189", marginBottom: 8 }}>전액결제</div>
                <div style={{ fontFamily: fontSerif, fontSize: 22, fontWeight: 500 }}>총 금액 한 번에 카드 결제</div>
                <div style={{ fontSize: 13, color: "#6B5A60", marginTop: 6 }}>현장 결제 금액 0원</div>
              </div>
            </div>
            <p style={{ fontSize: 12, lineHeight: 1.8, color: "#9A8189", margin: "12px 0 0" }}>
              현장 결제 금액(잔금, 기준 초과 식권)은 현금으로만 결제할 수 있습니다.
            </p>
          </div>
        </div>
      </section>

      <section style={{ padding: "clamp(56px,9vw,90px) clamp(18px,5vw,24px)", background: "rgba(255,255,255,0.55)" }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <SectionEyebrow>INCLUDED</SectionEyebrow>
          <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(24px,5.2vw,33px)", fontWeight: 400, margin: "0 0 40px", letterSpacing: "-0.025em", textAlign: "center" }}>
            모든 패키지 공통 포함
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,300px),1fr))", gap: 14 }}>
            {INCLUDED.map((item) => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 14, background: "#FFFFFF", border: "1px solid #EEDDE2", borderRadius: 999, padding: "18px 26px" }}>
                <span style={{ flex: "none", color: "#A9647E", fontSize: 15, fontWeight: 700 }}>✓</span>
                <span style={{ fontSize: 15, color: "#473A3F", lineHeight: 1.6 }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: "clamp(56px,9vw,90px) clamp(18px,5vw,24px)" }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <SectionEyebrow>NOTICE</SectionEyebrow>
          <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(24px,5.2vw,33px)", fontWeight: 400, margin: "0 0 40px", letterSpacing: "-0.025em", textAlign: "center" }}>
            예약 전 확인사항
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {NOTICES.map((n) => (
              <div key={n.title} style={{ background: "#FFFFFF", border: "1px solid #EEDDE2", borderRadius: 8, padding: "clamp(22px,4vw,30px) clamp(20px,4vw,32px)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                  <span style={{ fontSize: 16, color: "#A9647E" }}>{n.icon}</span>
                  <h3 style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 500, margin: 0 }}>{n.title}</h3>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>{n.body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        style={{
          padding: "clamp(70px,11vw,110px) clamp(18px,5vw,24px)",
          textAlign: "center",
          backgroundImage: "linear-gradient(rgba(18,18,18,0.58), rgba(35,35,35,0.66)), url('/img/couple.jpeg')",
          backgroundSize: "cover",
          backgroundPosition: "center 30%",
        }}
      >
        <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(24px,5.6vw,34px)", fontWeight: 400, color: "#FFFFFF", margin: "0 0 18px", lineHeight: 1.5, letterSpacing: "-0.025em" }}>날짜만 정하시면 됩니다</h2>
        <p style={{ fontSize: 16, lineHeight: 1.9, color: "#F3E9EB", margin: "0 0 34px" }}>온라인에서 예약과 결제까지 3분이면 끝납니다.</p>
        <OpenModalButton
          plan="standard"
          className="btn-ivory-hover"
          style={{ background: "#F3E9EB", color: "#33232A", padding: "18px 44px", border: "none", borderRadius: 999, fontSize: 16, fontWeight: 500, cursor: "pointer" }}
        >
          예약하기
        </OpenModalButton>
      </section>

      <Footer />
    </div>
  );
}
