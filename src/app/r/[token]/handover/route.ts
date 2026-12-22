import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { guestbookFetch, relay } from "@/lib/guestbook/api";
import { isRecordToken } from "@/lib/record-api";
import { SESSION_COOKIE, recordViewer } from "@/lib/record-session";

export const dynamic = "force-dynamic";

// 축의 기록 "축의금 인계" 메뉴: 신랑신부가 예식 후 축의금을 인계받을 분을 저장한다 (문자 인증한 고객만, 예식 시작 전까지)
export async function PUT(req: Request, { params }: { params: { token: string } }) {
  const { token } = params;
  if (!isRecordToken(token)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (recordViewer(token, null, cookies().get(SESSION_COOKIE)?.value) !== "customer") {
    return NextResponse.json({ error: "unauthorized", message: "본인 확인이 끝났어요. 화면을 새로고침해 다시 인증해 주세요." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return relay(await guestbookFetch(`r/${encodeURIComponent(token)}/handover`, {
    method: "PUT",
    body: JSON.stringify({ people: body.people }),
  }));
}
