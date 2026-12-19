import { logError } from "@/lib/error-log";
import { recordSecret } from "@/lib/record-api";

// 고객 후기 데이터는 어드민 DB에 있다. 홈페이지 서버만 이 함수들로 어드민 /api/public/reviews/* 를 부른다.

export interface MyReview {
  rating: number;
  side: string;
  body: string;
  consent: boolean;
  /** 어드민이 홈페이지 메인에 올림 → 고칠 수 없음 */
  published: boolean;
  updatedAt: string;
  /** 후기 사진 (없으면 빈 배열, 이전 어드민 응답이면 없음) */
  photoItems?: { path: string; url: string }[];
}
export type ReviewInfo =
  | { state: "ok"; review: MyReview | null; editable: boolean; bodyMin: number; bodyMax: number; maxPhotos?: number }
  | { state: "not_found" }
  | { state: "unavailable" };

const QUOTE_MAX = 180;

export interface PublicReview {
  quote: string;
  who: string;
  tag: string;
  rating: number;
}

function adminOrigin() {
  try {
    return process.env.ADMIN_API_URL ? new URL(process.env.ADMIN_API_URL).origin : null;
  } catch {
    return null;
  }
}

export async function reviewFetch(path: string, init?: RequestInit & { next?: { revalidate: number } }): Promise<Response | null> {
  const origin = adminOrigin();
  const key = recordSecret();
  if (!origin || !key) {
    console.warn("[review-api] ADMIN_API_URL/ADMIN_API_KEY not set - reviews unavailable.");
    return null;
  }
  try {
    return await fetch(`${origin}/api/public/reviews${path}`, {
      cache: init?.next ? undefined : "no-store",
      ...init,
      headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${key}`, ...(init?.body ? { "Content-Type": "application/json" } : {}) },
    });
  } catch (err) {
    logError(`[review-api] failed to reach admin for ${path}`, err);
    return null;
  }
}

/**
 * 축의 기록 주소(예약번호 또는 기록 토큰)의 "후기" 메뉴 데이터.
 * 호출하는 쪽이 문자 인증 쿠키나 관리자 미리보기 서명을 먼저 확인해야 한다.
 */
export async function getRecordReview(token: string, viewer: "customer" | "admin"): Promise<ReviewInfo> {
  const res = await reviewFetch(`/r/${encodeURIComponent(token)}?viewer=${viewer}`);
  if (!res) return { state: "unavailable" };
  if (res.status === 404) return { state: "not_found" };
  if (!res.ok) {
    logError(`[review-api] r/${token} responded ${res.status}`);
    return { state: "unavailable" };
  }
  return res.json();
}

/** 홈페이지 메인 후기 영역에 붙일 실제 고객 후기 (10분마다 새로 받음). 실패하면 빈 목록 */
export async function getPublicReviews(): Promise<PublicReview[]> {
  const res = await reviewFetch("", { next: { revalidate: 600 }, signal: AbortSignal.timeout(5000) });
  if (!res?.ok) return [];
  const body = (await res.json().catch(() => null)) as { reviews?: PublicReview[] } | null;
  if (!Array.isArray(body?.reviews)) return [];
  // 카드가 너무 길어지지 않게 긴 후기는 줄인다
  return body.reviews.map((r) => ({ ...r, quote: r.quote.length > QUOTE_MAX ? `${r.quote.slice(0, QUOTE_MAX).trimEnd()}…` : r.quote }));
}
