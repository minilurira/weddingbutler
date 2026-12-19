import type { Metadata } from "next";
import { getGuestbook } from "@/lib/guestbook/api";
import { GB, Notice } from "@/components/guestbook/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "태블릿 QR 이미지", robots: { index: false, follow: false } };

const pill = (active: boolean): React.CSSProperties => ({
  display: "inline-flex", alignItems: "center", height: 40, padding: "0 18px", borderRadius: 20, fontSize: 14, textDecoration: "none",
  border: `1px solid ${active ? GB.pink : "#DDDDDD"}`, color: active ? GB.pink : GB.text, background: active ? GB.pinkBg : "#FFFFFF",
});

// 어드민 "태블릿 이미지 보기": 파일을 바로 받지 않고 브라우저에서 이미지를 보여 준다. [이미지로 저장]을 누르면 PNG로 받는다.
export default async function TabletPreviewPage({ params, searchParams }: { params: { code: string }; searchParams: { o?: string } }) {
  const info = await getGuestbook(params.code);
  if (info.state === "unavailable") return <Notice title="잠시 후 다시 열어 주세요" body="방명록을 불러오지 못했어요." />;
  if (info.state !== "ok") return <Notice title="방명록을 찾을 수 없어요" body="주소를 확인해 주세요." />;
  const o = searchParams.o === "portrait" ? "portrait" : "landscape";
  const base = `/g/${params.code}/tablet`;
  const names = [info.groom, info.bride].filter(Boolean).join(" · ");

  return (
    <main style={{ minHeight: "100vh", background: "#F4F4F4", color: GB.text, display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 16px 32px", boxSizing: "border-box", gap: 14 }}>
      <div style={{ fontSize: 15 }}>태블릿 QR 이미지{names && ` · ${names}`}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
        <a href={`${base}/preview?o=landscape`} style={pill(o === "landscape")}>가로</a>
        <a href={`${base}/preview?o=portrait`} style={pill(o === "portrait")}>세로</a>
        <a href={`${base}/image?o=${o}&download=1`} download style={{ ...pill(false), background: GB.text, color: "#FFFFFF", border: 0 }}>이미지로 저장</a>
        <a href={base} target="_blank" rel="noopener noreferrer" style={pill(false)}>태블릿 화면 열기</a>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${base}/image?o=${o}`}
        alt="태블릿 QR 이미지"
        style={{ display: "block", maxWidth: "100%", maxHeight: "calc(100vh - 140px)", width: "auto", height: "auto", aspectRatio: o === "portrait" ? "1640 / 2360" : "2360 / 1640", background: "#FFFFFF", boxShadow: "0 8px 30px rgba(0,0,0,.12)", borderRadius: 6 }}
      />
      <div style={{ fontSize: 12.5, color: GB.muted, textAlign: "center", lineHeight: 1.6 }}>
        신랑신부가 사진을 올리지 않았으면 웨딩버틀러 로고가 들어가요. 사진을 올리면 첫 번째(대표) 사진으로 바뀌어요.
      </div>
    </main>
  );
}
