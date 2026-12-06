import type { PlanCode, RecordPayload, RecordVideo } from "@/types/record";

import { logError } from "@/lib/error-log";
// 축의 기록은 어드민 DB에 있다. 홈페이지 서버만 이 함수들로 어드민 /api/public/records/* 를 부른다.

export type Viewer = "customer" | "admin";

export type RecordInfo =
  | { state: "ok"; status: string; plan: PlanCode; coupleName: string; phoneMasked: string; expiresAt: string | null; videos?: RecordVideo[] }
  | { state: "expired"; expiresAt?: string }
  | { state: "not_found" }
  /** 예약번호로 연 주소인데 기록이 아직 열리지 않음(작성 전·작성 중). 확정 예약이면 guestbook: true → 문자 인증 뒤 방명록 메뉴만 연다 */
  | { state: "preparing"; guestbook?: boolean; plan?: PlanCode }
  | { state: "unavailable" };

/** 어드민이 만드는 토큰은 base64url 24자 */
/** 주소 코드: 어드민 토큰(24자) 또는 예약번호(WB-YYYYMMDD-XXXX, WBYYYYMMDD-NNNN) */
export const isRecordToken = (token: string) => /^(?:[A-Za-z0-9_-]{16,64}|WB\d{8}-\d{4})$/.test(token);

export function recordSecret() {
  return process.env.RECORD_API_KEY || process.env.ADMIN_API_KEY || "";
}

function adminOrigin() {
  const url = process.env.ADMIN_API_URL;
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

async function adminFetch(path: string, init?: RequestInit): Promise<Response | null> {
  const origin = adminOrigin();
  const key = recordSecret();
  if (!origin || !key) {
    console.warn("[record-api] ADMIN_API_URL/ADMIN_API_KEY not set - records unavailable.");
    return null;
  }
  try {
    return await fetch(`${origin}/api/public/records/${path}`, {
      ...init,
      cache: "no-store",
      headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${key}` },
    });
  } catch (err) {
    logError(`[record-api] failed to reach admin for ${path}`, err);
    return null;
  }
}

const q = (viewer: Viewer, extra = "") => `?viewer=${viewer}${extra}`;

export async function getRecordInfo(token: string, viewer: Viewer): Promise<RecordInfo> {
  const res = await adminFetch(`${encodeURIComponent(token)}${q(viewer)}`);
  if (!res) return { state: "unavailable" };
  if (res.status === 404) return { state: "not_found" };
  if (res.status === 409) {
    const body = (await res.json().catch(() => ({}))) as { guestbook?: boolean; plan?: PlanCode };
    return { state: "preparing", ...(body.guestbook ? { guestbook: true, plan: body.plan } : {}) };
  }
  if (res.status === 410) return { state: "expired", ...(await res.json().catch(() => ({}))) };
  if (!res.ok) {
    logError(`[record-api] info responded ${res.status}`);
    return { state: "unavailable" };
  }
  return res.json();
}

/** 명단 포함 전체 기록. downloadUrl·supportPhone은 홈페이지가 채운다. */
export async function getRecordPayload(
  token: string,
  viewer: Viewer,
  opts: { log?: boolean } = {}
): Promise<{ meta: Omit<RecordPayload["meta"], "downloadUrl" | "supportPhone">; entries: RecordPayload["entries"] } | null> {
  const res = await adminFetch(`${encodeURIComponent(token)}/entries${q(viewer, opts.log === false ? "&log=0" : "")}`);
  if (!res || !res.ok) {
    if (res) logError(`[record-api] entries responded ${res.status}`);
    return null;
  }
  return res.json();
}

export async function requestRecordOtp(token: string) {
  const res = await adminFetch(`${encodeURIComponent(token)}/otp`, { method: "POST" });
  if (!res) return { status: 503, body: { error: "unavailable" } };
  return { status: res.status, body: await res.json().catch(() => ({ error: "unavailable" })) };
}

export async function verifyRecordOtp(token: string, code: string) {
  const res = await adminFetch(`${encodeURIComponent(token)}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res) return { status: 503, body: { error: "unavailable" } };
  return { status: res.status, body: await res.json().catch(() => ({ error: "unavailable" })) };
}
