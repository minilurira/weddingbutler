import { NextResponse } from "next/server";

// 2026-12-06부터 홈페이지 문의 양식은 없애고 카카오톡 채널로만 문의를 받는다.
// 예전 화면이나 스팸이 보내는 요청은 저장하지 않고 안내만 돌려준다.
export async function POST() {
  return NextResponse.json(
    { ok: false, message: "문의는 카카오톡 채널(@웨딩버틀러)로 받고 있어요. https://pf.kakao.com/_AIhxnX/chat" },
    { status: 410 }
  );
}
