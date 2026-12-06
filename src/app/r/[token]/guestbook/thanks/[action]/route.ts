import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { guestbookFetch, relay } from "@/lib/guestbook/api";
import { verifyPortOnePayment } from "@/lib/portone";
import { isRecordToken } from "@/lib/record-api";
import { SESSION_COOKIE, recordViewer } from "@/lib/record-session";
import { logError } from "@/lib/error-log";

export const dynamic = "force-dynamic";
// 하객 수백 명에게 보낼 때 시간이 걸린다
export const maxDuration = 60;

const ACTIONS = new Set(["test", "order", "confirm", "resend"]);

// 축의 기록 "방명록" 메뉴의 감사 인사 직접 보내기 (문자 인증한 고객만, 관리자 미리보기는 불가)
//  test: 내 번호로 무료 테스트 · order: 결제 주문 · confirm: 포트원 결제 확인 후 발송 · resend: 못 받은 하객 무료 재발송
export async function POST(req: Request, { params }: { params: { token: string; action: string } }) {
  const { token, action } = params;
  if (!isRecordToken(token) || !ACTIONS.has(action)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (recordViewer(token, null, cookies().get(SESSION_COOKIE)?.value) !== "customer") {
    return NextResponse.json({ error: "unauthorized", message: "본인 확인이 끝났어요. 화면을 새로고침해 다시 인증해 주세요." }, { status: 401 });
  }
  const path = `r/${encodeURIComponent(token)}/thanks/${action}`;

  if (action !== "confirm") return relay(await guestbookFetch(path, { method: "POST", body: "{}" }));

  // 결제 확인: 브라우저 말만 믿지 않고 포트원에서 직접 상태·금액을 조회해 어드민에 넘긴다
  const body = (await req.json().catch(() => ({}))) as { paymentId?: unknown };
  const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(paymentId)) return NextResponse.json({ error: "not_found", message: "결제 정보를 찾을 수 없어요." }, { status: 400 });
  let paid: { status: string; amountTotal: number };
  try {
    paid = await verifyPortOnePayment(paymentId);
  } catch (err) {
    logError("[guestbook-thanks] PortOne lookup failed", err);
    return NextResponse.json({ error: "verify_failed", message: "결제를 확인하지 못했어요. 잠시 후 [결제 확인하기]를 다시 눌러 주세요." }, { status: 502 });
  }
  return relay(await guestbookFetch(path, { method: "POST", body: JSON.stringify({ paymentId, status: paid.status, amount: paid.amountTotal }) }));
}
