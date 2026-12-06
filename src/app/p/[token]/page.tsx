import type { Metadata } from "next";
import { getSetup } from "@/lib/guestbook/api";
import { Notice } from "@/components/guestbook/ui";
import SetupEditor from "@/components/guestbook/SetupEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "감사 인사 페이지 꾸미기", robots: { index: false, follow: false } };

// 예약 확정 알림톡으로 받은 링크: 신랑신부가 사진·감사 문구·서명을 올리고, 예식 후 하객 축하 메시지를 본다
export default async function SetupPage({ params }: { params: { token: string } }) {
  const info = await getSetup(params.token);
  if (info.state === "unavailable") return <Notice title="잠시 후 다시 열어 주세요" body="정보를 불러오지 못했어요." />;
  if (info.state !== "ok") return <Notice title="페이지를 찾을 수 없어요" body="알림톡으로 받은 링크를 다시 눌러 주세요." />;
  return <SetupEditor token={params.token} info={info} />;
}
