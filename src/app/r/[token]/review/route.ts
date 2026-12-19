import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { relay } from "@/lib/guestbook/api";
import { reviewFetch } from "@/lib/review/api";
import { isRecordToken } from "@/lib/record-api";
import { SESSION_COOKIE, recordViewer } from "@/lib/record-session";

export const dynamic = "force-dynamic";

// 축의 기록 "후기" 메뉴: 신랑신부가 별점·후기를 저장한다 (문자 인증한 고객만, 관리자 미리보기는 보기 전용)
export async function PUT(req: Request, { params }: { params: { token: string } }) {
  const { token } = params;
  if (!isRecordToken(token)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (recordViewer(token, null, cookies().get(SESSION_COOKIE)?.value) !== "customer") {
    return NextResponse.json({ error: "unauthorized", message: "본인 확인 시간이 지났어요. 화면을 새로고침해 다시 인증해 주세요." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return relay(await reviewFetch(`/r/${encodeURIComponent(token)}`, {
    method: "PUT",
    body: JSON.stringify({ rating: body.rating, side: body.side, body: body.body, consent: body.consent === true, photos: body.photos }),
  }));
}

// 후기 사진 업로드 주소를 받는다. 브라우저는 그 주소로 사진을 바로 올린다 (홈페이지 서버를 거치지 않는다).
export async function POST(req: Request, { params }: { params: { token: string } }) {
  const { token } = params;
  if (!isRecordToken(token)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (recordViewer(token, null, cookies().get(SESSION_COOKIE)?.value) !== "customer") {
    return NextResponse.json({ error: "unauthorized", message: "본인 확인 시간이 지났어요. 화면을 새로고침해 다시 인증해 주세요." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { files?: unknown };
  return relay(await reviewFetch(`/r/${encodeURIComponent(token)}`, { method: "POST", body: JSON.stringify({ files: body.files }) }));
}
