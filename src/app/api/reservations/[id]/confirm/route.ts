import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { verifyPortOnePayment } from "@/lib/portone";
import { syncReservationToAdmin } from "@/lib/admin-sync";
import { releaseSpecialOffer, markSpecialOfferUsed } from "@/lib/special-offer";
import { paymentTypeOf, type PlanKey } from "@/lib/plans";
import type { ConfirmReservationResponse } from "@/lib/reservation-types";

import { logError } from "@/lib/error-log";
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  let body: { paymentId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON body." }, { status: 400 });
  }

  const paymentId = body.paymentId;
  if (!paymentId) {
    return NextResponse.json({ ok: false, message: "paymentId is required." }, { status: 400 });
  }

  try {
    const db = supabaseAdmin();
    const { data: reservation, error: fetchError } = await db
      .from("reservations")
      .select("*")
      .eq("id", params.id)
      .single();

    if (fetchError || !reservation) {
      return NextResponse.json({ ok: false, message: "예약을 찾을 수 없습니다." }, { status: 404 });
    }

    if (reservation.portone_payment_id !== paymentId) {
      return NextResponse.json(
        { ok: false, message: "결제 정보가 예약과 일치하지 않습니다." },
        { status: 400 }
      );
    }

    if (reservation.payment_status === "paid") {
      const res: ConfirmReservationResponse = { ok: true, bookingNo: reservation.booking_no };
      return NextResponse.json(res);
    }

    const payment = await verifyPortOnePayment(paymentId);

    if (payment.status !== "PAID" || payment.amountTotal !== reservation.deposit_amount) {
      logError(
        `[reservations/confirm] payment not accepted for ${reservation.booking_no}: ` +
          `portoneStatus=${payment.status} portoneAmount=${payment.amountTotal} expectedAmount=${reservation.deposit_amount} paymentId=${paymentId}`
      );
      await db
        .from("reservations")
        .update({ payment_status: "failed" })
        .eq("id", params.id);
      // 결제에 실패한 스페셜 예약은 링크 점유를 풀어 다시 시도할 수 있게 한다.
      if (reservation.special_token) await releaseSpecialOffer(reservation.special_token, reservation.booking_no);
      const res: ConfirmReservationResponse = {
        ok: false,
        message: "결제가 확인되지 않았습니다. 결제 내역을 확인 후 다시 시도해 주세요.",
      };
      return NextResponse.json(res, { status: 402 });
    }

    await db
      .from("reservations")
      .update({
        payment_status: "paid",
        portone_tx_id: payment.txId ?? null,
        paid_at: new Date().toISOString(),
      })
      .eq("id", params.id);

    // 스페셜 링크는 결제가 확인되면 사용 완료로 바꾼다. 실패해도 결제·예약은 이미 확정됐으므로 기록만 남긴다.
    if (reservation.special_token && !(await markSpecialOfferUsed(reservation.special_token, reservation.booking_no))) {
      logError(`[reservations/confirm] could not mark special offer used for ${reservation.booking_no}`);
    }

    // Awaited (not fire-and-forget): this Next.js version has no after()/
    // waitUntil() to keep a serverless function alive past its response, so
    // an un-awaited call here was getting cut off mid-flight once the
    // response below was sent. syncReservationToAdmin never throws (it
    // catches its own errors and only logs), so awaiting it still can't
    // fail or block the customer's booking — it just makes sure the admin
    // sync actually finishes before the function exits.
    await syncReservationToAdmin({
      bookingNo: reservation.booking_no,
      plan: reservation.plan as PlanKey,
      year: reservation.ceremony_year,
      month: reservation.ceremony_month,
      day: reservation.ceremony_day,
      time: reservation.ceremony_time,
      name: reservation.couple_name,
      side: reservation.side ?? null,
      phone: reservation.phone,
      email: reservation.email ?? null,
      venue: reservation.venue ?? "",
      customerMemo: reservation.memo ?? null,
      source: reservation.source ?? null,
      guests: reservation.guests,
      payMethod: reservation.pay_method,
      depositAmount: reservation.deposit_amount,
      paymentType: paymentTypeOf(reservation.balance_amount),
      extraButlers: reservation.extra_butlers ?? 0,
      totalAmount: reservation.total_amount,
      onsiteAmount: reservation.balance_amount,
      region: reservation.region ?? null,
      travelFee: reservation.travel_fee ?? 0,
      envelopeMode: reservation.envelope_mode ?? null,
    });

    const res: ConfirmReservationResponse = { ok: true, bookingNo: reservation.booking_no };
    return NextResponse.json(res);
  } catch (err) {
    logError("[reservations/confirm] verification failed", err);
    const res: ConfirmReservationResponse = {
      ok: false,
      message: "결제 확인 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    };
    return NextResponse.json(res, { status: 500 });
  }
}
