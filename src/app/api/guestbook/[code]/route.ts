import { NextResponse } from "next/server";
import { clientIp } from "@/lib/invitation/api";
import { guestbookProblem } from "@/lib/invitation/guard";
import { getGuestbook, guestbookFetch, isGuestbookCode, relay } from "@/lib/guestbook/api";

export const dynamic = "force-dynamic";

type Ctx = { params: { code: string } };

// 태블릿 화면이 30초마다 방명록 수를 새로 받는다
export async function GET(_req: Request, { params }: Ctx) {
  const info = await getGuestbook(params.code);
  if (info.state !== "ok") return NextResponse.json({ state: info.state }, { status: info.state === "not_found" ? 404 : 503 });
  return NextResponse.json({ count: info.count, write: info.write });
}

// 하객이 방명록을 남긴다. 욕설·광고 문구는 거절하고, 나머지 검사는 어드민이 한다.
export async function POST(req: Request, { params }: Ctx) {
  if (!isGuestbookCode(params.code)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 20) : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 300) : "";
  if (name && guestbookProblem(name, message)) {
    return NextResponse.json({ error: "problem", message: "남길 수 없는 표현이 들어 있어요. 문구를 고쳐 주세요." }, { status: 422 });
  }
  // 개인정보 수집·이용 동의와 휴대폰 번호는 필수 (2026-12-06 루리 결정)
  if (body.privacy !== true) return NextResponse.json({ error: "consent_required", message: "[필수] 개인정보 수집·이용에 동의해 주세요." }, { status: 400 });
  return relay(await guestbookFetch(`g/${params.code}`, {
    method: "POST",
    body: JSON.stringify({
      side: body.side, name, message, phone: typeof body.phone === "string" ? body.phone : "",
      privacy: body.privacy === true, marketing: body.marketing === true, ip: clientIp(),
    }),
  }));
}
