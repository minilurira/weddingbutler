import tls from "node:tls";
import { NextRequest, NextResponse } from "next/server";
import { checkApiKey } from "@/lib/approvals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const APEX = "weddingbutler.co.kr";
const WWW = "www.weddingbutler.co.kr";
const ADMIN = "admin.weddingbutler.co.kr";
const NAVER_TAG = "d714f906d1ed62c2d1468a07a7e41f032cf2126b";
const SSL_WARN_DAYS = 30;

interface Check {
  ok: boolean;
  line: string;
}

/** 인증서 만료까지 남은 일수. 접속이 안 되면 null */
function sslDaysLeft(host: string): Promise<number | null> {
  return new Promise((resolve) => {
    const socket = tls.connect({ host, port: 443, servername: host, timeout: 8000 }, () => {
      const cert = socket.getPeerCertificate();
      socket.end();
      resolve(cert?.valid_to ? Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86_400_000) : null);
    });
    socket.on("error", () => resolve(null));
    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });
  });
}

async function get(url: string): Promise<Response | null> {
  return fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(10_000) }).catch(() => null);
}

async function sslCheck(host: string, label: string): Promise<Check> {
  const days = await sslDaysLeft(host);
  if (days === null) return { ok: false, line: `${label} SSL 확인 실패` };
  return { ok: days > SSL_WARN_DAYS, line: `${label} SSL ${days}일 남음${days > SSL_WARN_DAYS ? "" : " (갱신 필요)"}` };
}

async function siteChecks(): Promise<{ home: Check[]; admin: Check[] }> {
  const [apex, www, admin, apexSsl, wwwSsl, adminSsl] = await Promise.all([
    get(`https://${APEX}/`),
    get(`https://${WWW}/`),
    get(`https://${ADMIN}/login`),
    sslCheck(APEX, "apex"),
    sslCheck(WWW, "www"),
    sslCheck(ADMIN, ""),
  ]);

  const home: Check[] = [];
  const html = apex?.status === 200 ? await apex.text() : "";
  home.push({ ok: apex?.status === 200, line: apex ? `응답 ${apex.status}` : "응답 없음" });
  const location = www?.headers.get("location") ?? "";
  const redirected = !!www && (www.status === 301 || www.status === 308) && location.startsWith(`https://${APEX}`);
  home.push({ ok: redirected, line: redirected ? `www → apex 리다이렉트 (${www!.status})` : www ? `www 리다이렉트 이상 (${www.status}${location ? ` ${location}` : ""})` : "www 응답 없음" });
  home.push(apexSsl, wwwSsl);
  home.push({ ok: html.includes(NAVER_TAG), line: html.includes(NAVER_TAG) ? "네이버 인증 태그 있음" : "네이버 인증 태그 없음" });

  const adminChecks: Check[] = [
    { ok: !!admin && admin.status < 400, line: admin ? `응답 ${admin.status}` : "응답 없음" },
    { ...adminSsl, line: adminSsl.line.trimStart() },
  ];
  return { home, admin: adminChecks };
}

const mark = (c: Check) => `${c.ok ? "✅" : "⚠️"} ${c.line}`;

/**
 * 주간 점검 루틴이 부른다. 사이트(홈페이지·www·어드민) 점검은 여기서 하고,
 * 루틴이 보낸 동기화 점검 결과와 합쳐 어드민 오류 알림방에 "점검 리포트"로 보낸다.
 * 인증은 배포 승인 게이트와 같은 APPROVAL_API_KEY.
 */
export async function POST(req: NextRequest) {
  const auth = checkApiKey(req);
  if (!auth.ok) return NextResponse.json({ ok: false, message: auth.message }, { status: auth.status });

  const b = (await req.json().catch(() => ({}))) as { sync?: string; syncOk?: boolean };
  const sync = typeof b.sync === "string" && b.sync.trim() ? b.sync.trim().slice(0, 600) : "동기화 점검 결과 없음";
  const syncOk = b.syncOk === true;

  const { home, admin } = await siteChecks();
  const ok = [...home, ...admin].every((c) => c.ok) && syncOk;
  const body = [
    ok ? "이번 주 점검 이상 없음" : "확인이 필요한 항목이 있어요",
    "",
    "[홈페이지]",
    ...home.map(mark),
    "",
    "[어드민]",
    ...admin.map(mark),
    "",
    "[동기화]",
    syncOk ? "✅ 홈페이지 예약 항목과 어드민 일치" : `⚠️ ${sync}`,
  ].join("\n");

  const base = process.env.ADMIN_API_URL;
  const key = process.env.ADMIN_API_KEY;
  let sent = false;
  if (base && key) {
    const res = await fetch(new URL("/api/public/report-notice", base), {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ok, body }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    sent = !!res && res.ok;
  }

  return NextResponse.json({ ok, sent, body }, { status: sent ? 200 : 502 });
}
