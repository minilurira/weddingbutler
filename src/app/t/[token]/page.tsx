import type { Metadata } from "next";
import { getThanks } from "@/lib/guestbook/api";
import { GB, Hero, Label, Logo, Names, Notice, Wrap } from "@/components/guestbook/ui";
import ThanksPromo from "@/components/guestbook/ThanksPromo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { token: string } }): Promise<Metadata> {
  const info = await getThanks(params.token);
  if (info.state !== "ok") return { title: "감사 인사", robots: { index: false, follow: false } };
  const title = `${[info.groom, info.bride].filter(Boolean).join(" ♥ ")}의 감사 인사`;
  return {
    title,
    description: "함께해 주셔서 감사합니다.",
    robots: { index: false, follow: false },
    openGraph: { title, description: "함께해 주셔서 감사합니다.", ...(info.photos[0] ? { images: [{ url: info.photos[0] }] } : {}) },
  };
}

// 하객이 감사 알림톡 버튼을 누르면 열리는 화면
export default async function ThanksPage({ params }: { params: { token: string } }) {
  const info = await getThanks(params.token);
  if (info.state === "unavailable") return <Notice title="잠시 후 다시 열어 주세요" body="감사 인사를 불러오지 못했어요." />;
  if (info.state === "expired") return <Notice title="보관 기간이 끝났어요" body="감사 인사 페이지는 예식 후 180일까지 열려 있어요." />;
  if (info.state !== "ok") return <Notice title="페이지를 찾을 수 없어요" body="주소를 다시 확인해 주세요." />;

  const photo = info.photos[0];
  return (
    <Wrap>
      {photo ? <Hero src={photo} /> : <Logo style={{ paddingTop: 36, marginBottom: 30 }} />}
      <div style={{ textAlign: "center", marginTop: photo ? -30 : 0, position: "relative", paddingBottom: 40 }}>
        <div style={{ fontFamily: GB.serif, fontSize: 18, color: GB.pink }}>감사합니다</div>
        <Names groom={info.groom} bride={info.bride} />
        <div style={{ fontFamily: GB.serif, fontSize: 16, color: GB.soft, lineHeight: 1.8 }}>
          {info.weddingLabel}
          {info.venue && <><br />{info.venue}</>}
        </div>
      </div>

      <section style={{ background: GB.gray, padding: "44px 26px" }}>
        <Label>THANK YOU</Label>
        <div style={{ fontFamily: GB.serif, fontSize: 22, fontWeight: 700, textAlign: "center", margin: "14px 0 30px", lineHeight: 1.6 }}>
          {info.guestName ? <>{info.guestName} 님<br />와 주셔서 고맙습니다</> : "와 주셔서 고맙습니다"}
        </div>
        <div style={{ fontFamily: GB.serif, fontSize: 16, lineHeight: 2.1, color: "#2C2C2E", textAlign: "center", whiteSpace: "pre-line", wordBreak: "keep-all" }}>{info.message}</div>
        {(info.groom || info.bride) && (
          <div style={{ fontFamily: GB.serif, textAlign: "center", fontSize: 16, marginTop: 26, color: "#363639" }}>
            {info.groom && <>신랑 <b style={{ fontSize: 19, margin: "0 3px" }}>{info.groom}</b></>}
            {info.groom && info.bride && " · "}
            {info.bride && <>신부 <b style={{ fontSize: 19, margin: "0 3px" }}>{info.bride}</b></>} 올림
          </div>
        )}
      </section>

      <ThanksPromo />
      <div style={{ textAlign: "center", fontSize: 12, color: GB.faint, padding: "26px 0 34px" }}>웨딩버틀러 · weddingbutler.co.kr</div>
    </Wrap>
  );
}
