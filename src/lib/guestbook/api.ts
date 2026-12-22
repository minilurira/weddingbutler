import { logError } from "@/lib/error-log";
import { recordSecret } from "@/lib/record-api";

// QR 방명록·감사 인사 데이터는 어드민 DB에 있다. 홈페이지 서버만 이 함수들로 어드민 /api/public/guestbook/* 를 부른다.

export interface PublicInfo {
  groom: string;
  bride: string;
  weddingLabel: string;
  venue: string;
  /** 사진 주소 (첫 장이 대표) */
  photos: string[];
}

export type GuestbookInfo = ({ state: "ok"; write: "open" | "before" | "closed"; count: number } & PublicInfo) | { state: "not_found" } | { state: "unavailable" };
export type ThanksInfo = ({ state: "ok"; guestName: string; message: string } & PublicInfo) | { state: "not_found" } | { state: "expired" } | { state: "unavailable" };
export interface ThanksOrderView {
  paymentId: string;
  count: number;
  amount: number;
  status: "paid" | "sent";
  paidAt: string | null;
  sentAt: string | null;
  result: { ok: number; failed: number; skipped: number; channel: string; configured: boolean } | null;
}
/** 신랑신부가 직접 결제하고 보내는 감사 인사 요약 (예식 시작 후). 하객 번호는 없다 */
export interface ThanksSummary {
  price: number;
  minAmount: number;
  targetCount: number;
  amount: number;
  sentCount: number;
  failedCount: number;
  resendCount: number;
  testLeft: number;
  testPerDay: number;
  pendingPaymentId: string | null;
  orders: ThanksOrderView[];
  payerName?: string;
  payerPhone?: string;
}
export interface HandoverPerson { side: "신랑측" | "신부측" | "양가 통합" | ""; name: string; relation: string; phone: string }
export interface HandoverInfo { people: HandoverPerson[]; editable: boolean; savedAt: string | null }
export interface SetupEntry { id: string; side: string; name: string; message: string; createdAt: string }
export type SetupInfo =
  | ({
      state: "ok";
      groomName: string;
      brideName: string;
      message: string;
      photoItems: { path: string; url: string }[];
      editable: boolean;
      thanksSent: boolean;
      started: boolean;
      entries: SetupEntry[];
      guestbookCode: string;
      /** prep: 축의 기록이 열리기 전(예식 전), open: 축의 기록이 열림 */
      phase: "prep" | "open";
      plan: "small" | "standard" | "premium";
      coupleName: string;
      thanks: ThanksSummary | null;
      /** 하객이 올린 예식 사진 (예식 시작 후, 올린 순서) */
      guestPhotos?: { entryId: string; name: string; side: string; path: string; url: string }[];
      guestPhotoRetentionDays?: number;
      /** 예식 후 축의금을 인계받을 분 (예식 시작 전까지 신랑신부가 입력). 어드민이 아직 안 보내면 없음 */
      handover?: HandoverInfo;
    } & PublicInfo)
  | { state: "not_found" }
  | { state: "unavailable" };

export const isGuestbookCode = (v: string) => /^[a-z2-9]{8}$/.test(v);
export const isThanksToken = (v: string) => /^(?:[a-z2-9]{8}|[A-Za-z0-9_-]{12})$/.test(v);

function adminOrigin() {
  try {
    return process.env.ADMIN_API_URL ? new URL(process.env.ADMIN_API_URL).origin : null;
  } catch {
    return null;
  }
}

export async function guestbookFetch(path: string, init?: RequestInit): Promise<Response | null> {
  const origin = adminOrigin();
  const key = recordSecret();
  if (!origin || !key) {
    console.warn("[guestbook-api] ADMIN_API_URL/ADMIN_API_KEY not set - guestbook unavailable.");
    return null;
  }
  try {
    return await fetch(`${origin}/api/public/guestbook/${path}`, {
      ...init,
      cache: "no-store",
      headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${key}`, ...(init?.body ? { "Content-Type": "application/json" } : {}) },
    });
  } catch (err) {
    logError(`[guestbook-api] failed to reach admin for ${path}`, err);
    return null;
  }
}

async function getJson<T>(path: string): Promise<T | { state: "not_found" } | { state: "expired" } | { state: "unavailable" }> {
  const res = await guestbookFetch(path);
  if (!res) return { state: "unavailable" };
  if (res.status === 404) return { state: "not_found" };
  if (res.status === 410) return { state: "expired" };
  if (!res.ok) {
    logError(`[guestbook-api] ${path} responded ${res.status}`);
    return { state: "unavailable" };
  }
  return res.json();
}

export async function getGuestbook(code: string): Promise<GuestbookInfo> {
  if (!isGuestbookCode(code)) return { state: "not_found" };
  return (await getJson(`g/${code}`)) as GuestbookInfo;
}

export async function getThanks(token: string): Promise<ThanksInfo> {
  if (!isThanksToken(token)) return { state: "not_found" };
  return (await getJson(`t/${token}`)) as ThanksInfo;
}

/**
 * 축의 기록 주소(예약번호 또는 기록 토큰)의 "방명록" 메뉴 데이터.
 * 호출하는 쪽이 문자 인증 쿠키나 관리자 미리보기 서명을 먼저 확인해야 한다.
 */
export async function getRecordGuestbook(token: string, viewer: "customer" | "admin"): Promise<SetupInfo> {
  return (await getJson(`r/${encodeURIComponent(token)}?viewer=${viewer}`)) as SetupInfo;
}

/** 어드민 응답을 그대로 브라우저에 돌려준다 */
export async function relay(res: Response | null) {
  if (!res) return Response.json({ error: "unavailable", message: "잠시 후 다시 시도해 주세요." }, { status: 503 });
  const body = await res.json().catch(() => ({ error: "unavailable" }));
  return Response.json(body, { status: res.status });
}
