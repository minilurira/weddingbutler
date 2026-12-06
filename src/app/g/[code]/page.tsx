import type { Metadata } from "next";
import { getGuestbook } from "@/lib/guestbook/api";
import { Notice } from "@/components/guestbook/ui";
import GuestbookForm from "@/components/guestbook/GuestbookForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const info = await getGuestbook(params.code);
  const title = info.state === "ok" ? `${[info.groom, info.bride].filter(Boolean).join(" ♥ ")} 방명록` : "방명록";
  return { title, robots: { index: false, follow: false } };
}

// 하객이 QR을 찍으면 열리는 방명록 작성 화면
export default async function GuestbookPage({ params }: { params: { code: string } }) {
  const info = await getGuestbook(params.code);
  if (info.state === "unavailable") return <Notice title="잠시 후 다시 열어 주세요" body="방명록을 불러오지 못했어요." />;
  if (info.state !== "ok") return <Notice title="방명록을 찾을 수 없어요" body="QR 코드를 다시 찍어 주세요." />;
  if (info.write === "before") return <Notice title="방명록이 아직 열리지 않았어요" body="예식 전날부터 남길 수 있어요." />;
  if (info.write === "closed") return <Notice title="방명록이 마감됐어요" body="함께해 주셔서 감사합니다." />;
  return <GuestbookForm code={params.code} groom={info.groom} bride={info.bride} photo={info.photos[0] ?? ""} />;
}
