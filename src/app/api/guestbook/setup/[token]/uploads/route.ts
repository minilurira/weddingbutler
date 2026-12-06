import { NextResponse } from "next/server";
import { guestbookFetch, isSetupToken, relay } from "@/lib/guestbook/api";

export const dynamic = "force-dynamic";

// 사진 업로드 주소를 받는다. 브라우저는 그 주소로 사진을 바로 올린다 (홈페이지 서버를 거치지 않는다).
export async function POST(req: Request, { params }: { params: { token: string } }) {
  if (!isSetupToken(params.token)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { files?: unknown };
  return relay(await guestbookFetch(`p/${params.token}/uploads`, { method: "POST", body: JSON.stringify({ files: body.files }) }));
}
