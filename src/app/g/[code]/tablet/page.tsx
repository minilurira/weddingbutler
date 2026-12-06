import type { Metadata } from "next";
import QRCode from "qrcode";
import { getGuestbook } from "@/lib/guestbook/api";
import { SITE_URL } from "@/lib/seo";
import { Notice } from "@/components/guestbook/ui";
import TabletView from "@/components/guestbook/TabletView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "QR 방명록", robots: { index: false, follow: false } };

// 예식장 태블릿에 띄우는 QR 화면. 가로·세로에 맞춰 배치가 바뀐다.
export default async function TabletPage({ params }: { params: { code: string } }) {
  const info = await getGuestbook(params.code);
  if (info.state === "unavailable") return <Notice title="잠시 후 다시 열어 주세요" body="방명록을 불러오지 못했어요." />;
  if (info.state !== "ok") return <Notice title="방명록을 찾을 수 없어요" body="주소를 확인해 주세요." />;
  const qrSvg = await QRCode.toString(`${SITE_URL}/g/${params.code}`, { type: "svg", margin: 1, color: { dark: "#2B2B2B", light: "#FFFFFF" } });
  return <TabletView code={params.code} info={info} qrSvg={qrSvg} />;
}
