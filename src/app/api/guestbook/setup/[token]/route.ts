import { NextResponse } from "next/server";
import { guestbookFetch, isSetupToken, relay } from "@/lib/guestbook/api";

export const dynamic = "force-dynamic";

// 신랑신부가 사진·감사 문구·서명을 저장한다
export async function PUT(req: Request, { params }: { params: { token: string } }) {
  if (!isSetupToken(params.token)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return relay(await guestbookFetch(`p/${params.token}`, {
    method: "PUT",
    body: JSON.stringify({ groomName: body.groomName, brideName: body.brideName, message: body.message, photos: body.photos }),
  }));
}
