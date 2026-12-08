import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OpenModalButton } from "@/components/OpenModalButton";
import { Reveal } from "@/components/Reveal";
import { fontDisplay, fontSerif } from "@/lib/style";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./guestbook.css";

const TITLE = "QR 방명록 · 감사 인사";
const DESC = "하객은 QR을 찍어 축하를 남기고, 신랑신부는 모아 보고 감사 인사를 보냅니다. 웨딩버틀러 모든 요금제에 포함된 모바일 방명록.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/guestbook" },
  openGraph: { type: "website", locale: "ko_KR", url: `${SITE_URL}/guestbook`, siteName: SITE_NAME, title: TITLE, description: DESC, images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }] },
};

const STEPS: [string, string, string][] = [
  ["사진 올리기", "예식 전에 두 분이", "M5 5h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 18l5-4.5 4 3 3-2.5 4 3.5M9 9.5h.01"],
  ["QR 찍고 작성", "앱 설치 없이", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 20h1M20 14v1"],
  ["축하 모아보기", "엑셀로 보관", "M20 11.5a7.5 7.5 0 0 1-11 6.6L4 20l1.7-4.6A7.5 7.5 0 1 1 20 11.5zM9 11.5h7"],
  ["감사 인사", "알림톡으로", "M21 3L10 14M21 3l-7 18-4-7-7-4z"],
];

const MESSAGES: [string, string][] = [
  ["신랑측 · 박지훈", "결혼 진심으로 축하해! 행복하게 잘 살아."],
  ["신부측 · 최유진", "세상에서 제일 예쁜 신부였어 🤍"],
  ["신랑측 · 정우성", "두 분의 새 출발을 응원합니다."],
  ["신부측 · 한소라", "오늘처럼 늘 웃는 날만 가득하길."],
];

function Shot({ name, alt, className = "", tablet = false }: { name: string; alt: string; className?: string; tablet?: boolean }) {
  return (
    <figure className={`gbk-frame ${tablet ? "gbk-tab" : "gbk-phone"} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/img/guestbook/${name}.jpg`} alt={alt} />
    </figure>
  );
}

function Eyebrow({ children }: { children: string }) {
  return <p className="gbk-eyebrow" style={{ fontFamily: fontDisplay }}>{children}</p>;
}

export default function GuestbookIntroPage() {
  const h2 = { fontFamily: fontSerif };
  return (
    <div style={{ width: "100%", overflowX: "hidden", background: "#F3E9EB" }}>
      <Header />
      <main className="gbk">
        <section className="gbk-hero">
          <Eyebrow>QR GUESTBOOK</Eyebrow>
          <h1 style={h2}>QR 한 번으로 남는<br /><span>오늘의 축하</span></h1>
          <p>웨딩버틀러 모든 요금제에 포함된 모바일 방명록</p>
          <div className="gbk-stage">
            <Shot name="tablet" tablet alt="신랑신부 사진과 QR이 있는 예식장 방명록 화면 예시" />
            <Shot name="write" className="gbk-hero-phone" alt="하객이 휴대폰으로 방명록을 작성하는 화면 예시" />
          </div>
        </section>

        <section className="gbk-day">
          <Eyebrow>ON THE DAY</Eyebrow>
          <h2 style={h2}>축의대 위 태블릿에<br />QR을 띄워 드립니다</h2>
          <Reveal>
            <div>
            <div className="gbk-desk">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/guestbook/desk.jpg" alt="웨딩버틀러가 지키는 축의대와 QR 방명록 태블릿 연출 이미지" />
              <b>축의대 위 QR 방명록</b>
              <Shot name="tablet" tablet alt="축의대에 놓는 태블릿의 QR 화면 예시" />
            </div>
            <ol className="gbk-day-steps">
              <li><i>1</i>축의대에 태블릿 준비</li>
              <li><i>2</i>하객이 휴대폰으로 QR 찍기</li>
              <li><i>3</i>축하 글과 사진 남기기</li>
            </ol>
            </div>
          </Reveal>
          <p className="gbk-note">※ 연출 이미지입니다.</p>
        </section>

        <section className="gbk-white">
          <h2 style={h2}>사진 한 장에서 감사 인사까지</h2>
          <Reveal>
            <ol className="gbk-flow">
              {STEPS.map(([title, sub, path]) => (
                <li key={title}>
                  <i><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg></i>
                  <b style={h2}>{title}</b>
                  <span>{sub}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section>
          <Eyebrow>FOR THE COUPLE</Eyebrow>
          <h2 style={h2}>한 분 한 분의 마음이 모여요</h2>
          <Reveal>
            <div className="gbk-wall">
              <Shot name="couple" alt="신랑신부가 하객 축하 메시지를 모아 보는 화면 예시" />
              {MESSAGES.map(([who, text]) => (
                <blockquote key={who}><small>{who}</small>{text}</blockquote>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="gbk-white">
          <Eyebrow>THANK YOU</Eyebrow>
          <h2 style={h2}>예식이 끝나면,<br />감사 인사가 도착해요</h2>
          <Reveal>
            <Shot name="thanks" className="gbk-thanks" alt="하객이 받는 감사 인사 화면 예시" />
          </Reveal>
          <p className="gbk-note">※ 감사 인사 알림톡 발송은 별도 유료이며, 원할 때만 보냅니다.</p>
        </section>

        <section className="gbk-trust">
          <div><b>하객 번호는 비공개</b><span>신랑신부에게도 보이지 않아요</span></div>
          <div><b>동의받고 수집</b><span>작성할 때 동의를 받아요</span></div>
        </section>

        <section className="gbk-cta">
          <h2 style={h2}>축의대는 맡기고, 축하는 오래 간직하세요</h2>
          <OpenModalButton className="gbk-btn">날짜 확인하고 예약하기</OpenModalButton>
          <small>화면 속 이름·예식장·사진·메시지는 예시입니다</small>
        </section>
      </main>
      <Footer />
    </div>
  );
}
