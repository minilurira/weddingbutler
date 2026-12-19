"use client";

import { resizeToJpeg } from "@/lib/invitation/resize";

// 하객 예식 사진 올리기: 긴 변 1600px JPEG로 줄인 뒤 서명된 주소로 바로 올리고, 방명록 줄에 붙인다.

export async function shrinkPhotos(files: File[]): Promise<Blob[]> {
  const out: Blob[] = [];
  for (const f of files) {
    try {
      out.push(await resizeToJpeg(f));
    } catch {
      throw new Error("사진을 읽지 못했어요. JPG·PNG 사진으로 올려 주세요.");
    }
  }
  return out;
}

/** 올린 뒤 이 사람의 사진 수(count)와 못 올린 장수(failed)를 돌려준다 */
export async function uploadGuestPhotos(code: string, token: string, blobs: Blob[]): Promise<{ count: number; failed: number }> {
  const post = async (payload: object) => {
    const res = await fetch(`/api/guestbook/${code}/photos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...payload }) });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new Error(String(body.message || "사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요."));
    return body;
  };
  const signed = (await post({ action: "uploads", files: blobs.map((b) => ({ type: "image/jpeg", size: b.size })) })) as { uploads?: { path: string; uploadUrl: string }[] };
  const uploads = signed.uploads ?? [];
  const done: string[] = [];
  for (let i = 0; i < uploads.length; i++) {
    const up = await fetch(uploads[i].uploadUrl, { method: "PUT", headers: { "Content-Type": "image/jpeg", "x-upsert": "false" }, body: blobs[i] }).catch(() => null);
    if (up?.ok) done.push(uploads[i].path);
  }
  if (!done.length) throw new Error("사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.");
  const committed = (await post({ action: "commit", paths: done })) as { photoCount?: number };
  return { count: committed.photoCount ?? done.length, failed: blobs.length - done.length };
}
