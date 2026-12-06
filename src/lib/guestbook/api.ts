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
    } & PublicInfo)
  | { state: "not_found" }
  | { state: "unavailable" };

export const isGuestbookCode = (v: string) => /^[a-z2-9]{8}$/.test(v);
export const isSetupToken = (v: string) => /^[A-Za-z0-9_-]{24}$/.test(v);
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

export async function getSetup(token: string): Promise<SetupInfo> {
  if (!isSetupToken(token)) return { state: "not_found" };
  return (await getJson(`p/${token}`)) as SetupInfo;
}

/** 어드민 응답을 그대로 브라우저에 돌려준다 */
export async function relay(res: Response | null) {
  if (!res) return Response.json({ error: "unavailable", message: "잠시 후 다시 시도해 주세요." }, { status: 503 });
  const body = await res.json().catch(() => ({ error: "unavailable" }));
  return Response.json(body, { status: res.status });
}
