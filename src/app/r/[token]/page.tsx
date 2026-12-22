// 고객 축의 기록 페이지 (02 기획안 S14~S18). 기록은 어드민 DB에 있고 서버에서만 불러온다.
// 토큰 조회 → 관리자 서명 or 문자 인증 세션 확인(S14) → 만료(S18) → 스몰(S17) → 요약·리스트(S15·S16)
// 확정 예약이면 예식 전에도 문자 인증 뒤 "방명록" 메뉴(감사 인사 사진·문구)가 열리고, 기록이 열린 뒤에는 메뉴 하나로 들어간다.
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import "@/styles/wb-tokens.css";
import "@/styles/wb-record.css";
import { RecordView } from "@/components/record/RecordView";
import { RecordVideos } from "@/components/record/RecordVideos";
import { RecordGate } from "@/components/record/RecordGate";
import { LiveRefresh } from "@/components/record/LiveRefresh";
import { RecordFrame, SUPPORT_PHONE } from "@/components/record/RecordFrame";
import { sampleRecord, sampleSealed, sampleStandard } from "@/mocks/record-sample";
import { getRecordInfo, getRecordPayload, isRecordToken } from "@/lib/record-api";
import { SESSION_COOKIE, hasCustomerSession, isAdminPreview } from "@/lib/record-session";
import { isReportHost, recordBasePath } from "@/lib/record-host";
import { RecordMenu } from "@/components/record/RecordMenu";
import GuestbookPanel from "@/components/guestbook/GuestbookPanel";
import HandoverPanel from "@/components/guestbook/HandoverPanel";
import { getRecordGuestbook } from "@/lib/guestbook/api";
import ReviewPanel from "@/components/review/ReviewPanel";
import { getRecordReview } from "@/lib/review/api";
import { krDate } from "@/lib/format";
import type { RecordPayload } from "@/types/record";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "축의 기록 | 웨딩버틀러",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// 디자인 확인용 데모. 운영 사이트에서는 열리지 않는다.
const DEMOS: Record<string, RecordPayload> = {
  demo: sampleStandard,
  "demo-sealed": sampleSealed,
  "demo-premium": sampleRecord,
};

export default async function RecordPage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams: { admin?: string | string[]; paymentId?: string | string[] };
}) {
  const { token } = params;

  const demo = process.env.VERCEL_ENV !== "production" ? DEMOS[token] : undefined;
  if (demo) {
    return (
      <>
        <div className="wbr-sample-banner" role="note">샘플 화면이에요. 표시된 이름과 금액은 가상 데이터예요.</div>
        <RecordView {...demo} />
      </>
    );
  }

  if (!isRecordToken(token)) notFound();

  const adminParam = typeof searchParams.admin === "string" ? searchParams.admin : undefined;
  const admin = isAdminPreview(token, adminParam);
  const viewer = admin ? "admin" : "customer";

  const info = await getRecordInfo(token, viewer);
  if (info.state === "not_found") notFound();
  if (info.state === "unavailable") {
    return (
      <RecordFrame>
        <div className="wbr-empty">
          기록을 불러오지 못했어요
          <span className="wbr-muted">잠시 후 다시 열어 주세요. 계속 안 되면 고객센터 {SUPPORT_PHONE}로 연락 주세요.</span>
        </div>
      </RecordFrame>
    );
  }
  const host = headers().get("host");
  const base = recordBasePath(token, host);
  const adminQuery = admin && adminParam ? `?admin=${encodeURIComponent(adminParam)}` : "";
  const hasSession = admin || hasCustomerSession(token, cookies().get(SESSION_COOKIE)?.value);

  // 감사 인사 결제창(모바일)에서 돌아오면 방명록 메뉴를 먼저 연다
  const payReturn = typeof searchParams.paymentId === "string";

  // "방명록" 메뉴: 신랑신부 감사 인사(사진·문구)와 하객 축하 메시지. 불러오지 못하면 메뉴를 숨긴다.
  async function guestbookPanel() {
    const gb = await getRecordGuestbook(token, viewer);
    if (gb.state !== "ok") return null;
    // report 도메인에서는 /t/ 주소가 기록 주소로 바뀌므로 감사 페이지 미리보기는 홈페이지 주소로 연다
    const previewUrl = `${isReportHost(host) ? "https://weddingbutler.co.kr" : ""}/t/${gb.guestbookCode}`;
    return <GuestbookPanel info={gb} apiBase={`${base}/guestbook`} previewUrl={previewUrl} downloadUrl={`${base}/guestbook/download${adminQuery}`} canSend={!admin} />;
  }

  // 예식 전 "축의금 인계" 메뉴 (방명록 API가 함께 돌려준다). 아직 입력하지 않았으면 이 메뉴를 먼저 연다
  async function prepPanels() {
    const gb = await getRecordGuestbook(token, viewer);
    if (gb.state !== "ok") return null;
    const previewUrl = `${isReportHost(host) ? "https://weddingbutler.co.kr" : ""}/t/${gb.guestbookCode}`;
    const guestbook = <GuestbookPanel info={gb} apiBase={`${base}/guestbook`} previewUrl={previewUrl} downloadUrl={`${base}/guestbook/download${adminQuery}`} canSend={!admin} />;
    const handover = gb.handover ? <HandoverPanel info={gb.handover} apiUrl={`${base}/handover`} /> : null;
    const handoverMissing = !!gb.handover && gb.handover.editable && gb.handover.people.some((p) => !p.name);
    return { guestbook, handover, handoverMissing };
  }

  // "후기" 메뉴: 축의 기록이 열린 뒤(예식 후)에만. 불러오지 못하면 메뉴를 숨긴다.
  async function reviewPanel() {
    const rv = await getRecordReview(token, viewer);
    if (rv.state !== "ok") return null;
    return <ReviewPanel review={rv.review} editable={rv.editable} bodyMin={rv.bodyMin} bodyMax={rv.bodyMax} maxPhotos={rv.maxPhotos ?? 0} apiUrl={`${base}/review`} />;
  }

  // 예식 전(축의 기록이 열리기 전) 확정 예약: 문자 인증 뒤 방명록 메뉴만 연다 (예약 확정 알림톡이 이 주소로 안내)
  if (info.state === "preparing" && info.guestbook) {
    if (!hasSession) {
      return (
        <RecordFrame>
          <RecordGate token={token} coupleName="" phoneMasked="" lead="예식 전에는 축의금을 인계받을 분을 정하고, 방명록 메뉴에서 감사 인사 사진·문구를 올릴 수 있어요." />
        </RecordFrame>
      );
    }
    const panels = await prepPanels();
    if (panels) {
      return (
        <>
          {admin && <div className="wbr-preview-banner" role="note">관리자 미리보기 · 축의 기록이 열리기 전이라 축의금 인계·방명록 메뉴만 보여요 (보기 전용)</div>}
          <RecordFrame>
            <RecordMenu
              initial={panels.handoverMissing && !payReturn ? "handover" : "guestbook"}
              items={[
                {
                  key: "record",
                  label: "축의 기록",
                  content: (
                    <div className="wbr-empty">
                      축의 기록이 아직 준비 중이에요
                      <span className="wbr-muted">
                        예식 당일 접수가 시작되면 이 주소에서 {info.plan === "small" ? "축의 기록 엑셀을 내려받을" : "실시간으로 볼"} 수 있어요.
                      </span>
                    </div>
                  ),
                },
                ...(panels.handover ? [{ key: "handover", label: "축의금 인계", content: panels.handover }] : []),
                { key: "guestbook", label: "방명록", content: panels.guestbook },
              ]}
            />
          </RecordFrame>
        </>
      );
    }
  }
  if (info.state === "preparing") {
    return (
      <RecordFrame>
        <div className="wbr-empty">
          축의 기록이 아직 준비 중이에요
          <span className="wbr-muted">
            예식 당일 접수가 시작되면 이 주소에서 실시간으로 볼 수 있어요. 잠시 후 다시 열어 주세요. 궁금하신 점은 고객센터 {SUPPORT_PHONE}로 연락 주세요.
          </span>
        </div>
      </RecordFrame>
    );
  }
  if (info.state === "expired") {
    return (
      <RecordFrame>
        <div className="wbr-empty">
          보관 기간이 끝나 기록이 삭제됐어요
          <span className="wbr-muted">
            {info.expiresAt ? `${krDate(info.expiresAt)}까지 열람할 수 있었어요. ` : ""}
            필요하시면 고객센터 {SUPPORT_PHONE}로 문의해 주세요.
          </span>
        </div>
      </RecordFrame>
    );
  }

  if (!hasSession) {
    return (
      <RecordFrame>
        <RecordGate token={token} coupleName={info.coupleName} phoneMasked={info.phoneMasked} />
      </RecordFrame>
    );
  }

  const downloadUrl = `${base}/download${adminQuery}`;
  const banner = admin && (
    <div className="wbr-preview-banner" role="note">
      관리자 미리보기{info.status === "published" ? "" : info.status === "live" ? " · 실시간 공유 중 (게시 전)" : " · 아직 게시 전이라 고객은 볼 수 없어요"}
    </div>
  );

  // 스몰케어·스몰양가는 엑셀 다운로드 + 방명록 메뉴만 제공 (S17) — 어드민이 스몰양가도 plan "small"로 보낸다
  if (info.plan === "small") {
    const record = (
      <>
        <section className="wbr-card wbr-gate">
          {/* 예약번호 주소로 열면 이름을 받지 않는다 (추측하기 쉬운 주소라 인증 전 정보 보호) */}
          <h1>{info.coupleName ? `${info.coupleName} 님의 축의 기록` : "축의 기록"}</h1>
          <p className="wbr-gate__lead">
            이 상품은 축의 기록을 엑셀 파일로 드려요.
            {info.expiresAt ? ` ${krDate(info.expiresAt)}에 삭제되니 내려받아 보관해 주세요.` : ""}
          </p>
          <a className="wbr-btn wbr-btn--primary wbr-btn--block" href={downloadUrl}>엑셀 다운로드</a>
        </section>
        <RecordVideos videos={info.videos ?? []} />
      </>
    );
    const [panel, review] = await Promise.all([guestbookPanel(), reviewPanel()]);
    const items = [
      { key: "record", label: "축의 기록", content: record },
      ...(panel ? [{ key: "guestbook", label: "방명록", content: panel }] : []),
      ...(review ? [{ key: "review", label: "후기", content: review }] : []),
    ];
    return (
      <>
        {banner}
        <RecordFrame>
          {items.length > 1 ? <RecordMenu initial={payReturn && panel ? "guestbook" : undefined} items={items} /> : record}
        </RecordFrame>
      </>
    );
  }

  // 실시간 공유 중에는 화면이 자동으로 새로고침되므로 열람 기록은 남기지 않는다 (새로고침마다 쌓이는 것을 막음)
  const live = info.status === "live";
  const [payload, panel, review] = await Promise.all([getRecordPayload(token, viewer, { log: !live }), guestbookPanel(), reviewPanel()]);
  if (!payload) {
    return (
      <RecordFrame>
        <div className="wbr-empty">
          기록을 불러오지 못했어요
          <span className="wbr-muted">잠시 후 다시 열어 주세요.</span>
        </div>
      </RecordFrame>
    );
  }

  return (
    <>
      {banner}
      {live && <LiveRefresh />}
      <RecordView meta={{ ...payload.meta, downloadUrl, supportPhone: SUPPORT_PHONE }} entries={payload.entries} guestbook={panel ?? undefined} review={review ?? undefined} initialTab={payReturn && panel ? "guestbook" : undefined} />
    </>
  );
}
