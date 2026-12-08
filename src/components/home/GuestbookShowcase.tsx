import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { fontDisplay, fontSerif } from "@/lib/style";
import "./guestbook-showcase.css";

const ITEMS = [
  ["write", "QR로 방명록 작성", "앱 설치 없이 축하를 남겨요"],
  ["tablet", "예식장 QR 화면", "두 분의 사진으로 꾸며요"],
  ["thanks", "예식 후 감사 인사", "하객에게 알림톡으로 전해요"],
] as const;

// 홈 화면의 QR 방명록 소개. 자세한 내용은 /guestbook
export function GuestbookShowcase() {
  return (
    <section id="guestbook" className="gbs">
      <Reveal>
        <div>
          <p className="gbs-eyebrow" style={{ fontFamily: fontDisplay }}>QR GUESTBOOK</p>
          <h2 style={{ fontFamily: fontSerif }}>하객의 축하를 남기고, 감사 인사까지 한 번에</h2>
          <p className="gbs-sub">모든 요금제에 포함된 모바일 방명록</p>

          <div className="gbs-stage">
            {ITEMS.map(([name, title]) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={name} className={`gbs-${name}`} src={`/img/guestbook/${name}.jpg`} alt={`${title} 화면 예시`} loading="lazy" />
            ))}
            <span className="gbs-bubble gbs-b1" aria-hidden="true">결혼 진심으로 축하해! 🎉</span>
            <span className="gbs-bubble gbs-b2" aria-hidden="true">오늘 정말 예뻤어 🤍</span>
          </div>

          <ol className="gbs-steps">
            {ITEMS.map(([name, title, body], i) => (
              <li key={name}>
                <i style={{ fontFamily: fontDisplay }}>{i + 1}</i>
                <b style={{ fontFamily: fontSerif }}>{title}</b>
                <span>{body}</span>
              </li>
            ))}
          </ol>

          <Link href="/guestbook" className="gbs-btn">QR 방명록 자세히 보기 <span aria-hidden="true">→</span></Link>
        </div>
      </Reveal>
    </section>
  );
}
