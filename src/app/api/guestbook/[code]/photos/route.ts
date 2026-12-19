import { NextResponse } from "next/server";
import { guestbookFetch, isGuestbookCode, relay } from "@/lib/guestbook/api";

export const dynamic = "force-dynamic";

// 하객이 방명록을 남긴 뒤 예식 사진을 올린다. token = 방명록을 남길 때 받은 하객 토큰. 검사는 어드민이 한다.
//  { action: "uploads", token, files: [{type, size}] } / { action: "commit", token, paths: [...] }
export async function POST(req: Request, { params }: { params: { code: string } }) {
  if (!isGuestbookCode(params.code)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = body.action === "uploads" || body.action === "commit" ? body.action : null;
  if (!action || typeof body.token !== "string") return NextResponse.json({ error: "bad_request" }, { status: 400 });
  return relay(await guestbookFetch(`g/${params.code}/photos`, {
    method: "POST",
    body: JSON.stringify({ action, token: body.token, files: body.files, paths: body.paths }),
  }));
}
