import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { guestbookFetch } from "@/lib/guestbook/api";
import { isRecordToken } from "@/lib/record-api";
import { recordBasePath } from "@/lib/record-host";
import { SESSION_COOKIE, recordViewer } from "@/lib/record-session";

export const dynamic = "force-dynamic";

// 방명록 엑셀 (신랑측·신부측 탭, 하객 번호 제외). 어드민이 만든 파일을 그대로 내려준다.
export async function GET(req: Request, { params }: { params: { token: string } }) {
  const { token } = params;
  if (!isRecordToken(token)) return new NextResponse("Not found", { status: 404 });
  const viewer = recordViewer(token, new URL(req.url).searchParams.get("admin"), cookies().get(SESSION_COOKIE)?.value);
  if (!viewer) return NextResponse.redirect(new URL(recordBasePath(token, req.headers.get("host")), req.url));

  const res = await guestbookFetch(`r/${encodeURIComponent(token)}/xlsx?viewer=${viewer}`);
  if (!res || !res.ok) return new NextResponse("방명록 엑셀을 만들지 못했어요. 잠시 후 다시 시도해 주세요.", { status: 502 });
  return new NextResponse(await res.arrayBuffer(), {
    headers: {
      "Content-Type": res.headers.get("Content-Type") ?? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": res.headers.get("Content-Disposition") ?? 'attachment; filename="guestbook.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
