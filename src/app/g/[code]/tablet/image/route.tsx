import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { getGuestbook } from "@/lib/guestbook/api";
import { loadGoogleFont } from "@/lib/guestbook/og-font";
import { SITE_URL } from "@/lib/seo";
import { LOGO_ICON_PATH, LOGO_PANEL_BG, tabletPhoto } from "@/lib/guestbook/sample";

export const dynamic = "force-dynamic";

// 태블릿 QR 화면 이미지(PNG). ?o=landscape(2360×1640) | portrait(1640×2360), ?download=1이면 파일로 받는다.
// 사진이 없으면 사진 자리에 웨딩버틀러 로고를 넣는다 (사진 없는 세로형에서 로고가 이름에 겹치던 배치는 없앰)
export async function GET(req: Request, { params }: { params: { code: string } }) {
  const info = await getGuestbook(params.code);
  if (info.state !== "ok") return new Response("Not found", { status: info.state === "not_found" ? 404 : 503 });
  const url = new URL(req.url);
  const portrait = url.searchParams.get("o") === "portrait";
  const download = url.searchParams.get("download") === "1";
  const W = portrait ? 1640 : 2360;
  const H = portrait ? 2360 : 1640;
  const photo = tabletPhoto(info.photos);
  const logoIcon = `${url.origin}${LOGO_ICON_PATH}`;
  // 사진 자리: 올린 사진, 없으면 연분홍 바탕에 웨딩버틀러 로고
  const photoBox = (w: number, h: number) =>
    photo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo} width={w} height={h} style={{ objectFit: "cover", objectPosition: "50% 25%" }} alt="" />
    ) : (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: w, height: h, background: LOGO_PANEL_BG, gap: 56 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoIcon} width={Math.round(Math.min(w, h) * 0.34)} height={Math.round(Math.min(w, h) * 0.34)} style={{ borderRadius: Math.round(Math.min(w, h) * 0.075) }} alt="" />
        <div style={{ display: "flex", fontFamily: "Garamond", fontSize: 60, letterSpacing: 19, color: "#2B2B2B", paddingLeft: 19 }}>WEDDING BUTLER</div>
      </div>
    );
  const qr = await QRCode.toDataURL(`${SITE_URL}/g/${params.code}`, { margin: 1, width: 900, color: { dark: "#2B2B2BFF", light: "#FFFFFFFF" } });

  const names = [info.groom, info.bride].filter(Boolean);
  const dateLine = [info.weddingLabel, info.venue].filter(Boolean).join(" · ");
  const ko = `${names.join("")}${dateLine}휴대폰 카메라로 QR을 비춰 주세요123카메라로 QR 찍기방명록·사진 남기기예식 후 감사 인사 도착&`;
  const [serif, latin] = await Promise.all([loadGoogleFont("Gowun Batang", 400, ko), loadGoogleFont("EB Garamond", 400, "WEDDING BUTLERGUESTBOOK&123")]);
  const fonts = [
    ...(serif ? [{ name: "Gowun", data: serif, weight: 400 as const, style: "normal" as const }] : []),
    ...(latin ? [{ name: "Garamond", data: latin, weight: 400 as const, style: "normal" as const }] : []),
  ];

  const s = portrait ? 1.15 : 1; // 세로형은 글자를 조금 키운다
  const logo = (color: string, lines: boolean) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 36, fontFamily: "Garamond", fontSize: 48 * s, letterSpacing: 15, color }}>
      {lines && <div style={{ width: 90, height: 2, background: "#C9A3B2" }} />}
      WEDDING BUTLER
      {lines && <div style={{ width: 90, height: 2, background: "#C9A3B2" }} />}
    </div>
  );

  const content = (withLogo: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: portrait ? "flex-start" : "center", flex: 1, position: "relative", paddingTop: portrait ? 0 : 0 }}>
      {withLogo && <div style={{ display: "flex", position: "absolute", top: 80, left: 0, right: 0, justifyContent: "center" }}>{logo("#2B2B2B", true)}</div>}
      <div style={{ display: "flex", fontFamily: "Garamond", fontSize: 34 * s, letterSpacing: 7, color: "#BBBBBB" }}>GUESTBOOK</div>
      <div style={{ display: "flex", alignItems: "center", fontFamily: "Gowun", fontSize: 72 * s, color: "#2B2B2B", margin: "22px 0 14px", letterSpacing: 4 }}>
        {names[0] ?? ""}
        {names.length === 2 && <span style={{ fontSize: 50 * s, color: "#999999", margin: "0 30px" }}>&amp;</span>}
        {names[1] ?? ""}
      </div>
      <div style={{ display: "flex", fontFamily: "Gowun", fontSize: 38 * s, color: "#444444", marginBottom: 56 }}>{dateLine}</div>
      <div style={{ display: "flex", padding: 36, background: "#FFFFFF", border: "2px solid #EEEEEE", borderRadius: 36 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} width={portrait ? 600 : 560} height={portrait ? 600 : 560} alt="" />
      </div>
      <div style={{ display: "flex", fontFamily: "Gowun", fontSize: 48 * s, color: "#2C2C2E", marginTop: 56 }}>휴대폰 카메라로 QR을 비춰 주세요</div>
      <div style={{ display: "flex", gap: 56, marginTop: 40, fontFamily: "Gowun", fontSize: 32 * s, color: "#777777" }}>
        {["카메라로 QR 찍기", "방명록·사진 남기기", "예식 후 감사 인사 도착"].map((t, i) => (
          <div key={t} style={{ display: "flex", alignItems: "center" }}>
            <span style={{ fontFamily: "Garamond", color: "#D27096", fontSize: 40 * s, marginRight: 14 }}>{i + 1}</span>{t}
          </div>
        ))}
      </div>
    </div>
  );

  const body = portrait ? (
    <div style={{ display: "flex", flexDirection: "column", width: W, height: H, background: "#FFFFFF" }}>
      <div style={{ display: "flex", position: "relative", width: W, height: Math.round(H * 0.44), overflow: "hidden" }}>
        {photoBox(W, Math.round(H * 0.44))}
        {photo && <div style={{ display: "flex", position: "absolute", left: 0, right: 0, bottom: 0, height: Math.round(H * 0.18), backgroundImage: "linear-gradient(to bottom, rgba(255,255,255,0), #FFFFFF)" }} />}
        {photo && <div style={{ display: "flex", position: "absolute", top: 90, left: 0, right: 0, justifyContent: "center" }}>{logo("#FFFFFF", false)}</div>}
      </div>
      <div style={{ display: "flex", flex: 1, marginTop: photo ? -30 : 60 }}>{content(false)}</div>
    </div>
  ) : (
    <div style={{ display: "flex", width: W, height: H, background: "#FFFFFF" }}>
      <div style={{ display: "flex", position: "relative", width: Math.round(W * 0.512), height: H, overflow: "hidden" }}>
        {photoBox(Math.round(W * 0.512), H)}
        {photo && <div style={{ display: "flex", position: "absolute", top: 0, bottom: 0, right: 0, width: Math.round(W * 0.16), backgroundImage: "linear-gradient(90deg, rgba(255,255,255,0), #FFFFFF)" }} />}
      </div>
      {content(!!photo)}
    </div>
  );

  const img = new ImageResponse(body, { width: W, height: H, fonts });
  const headers = new Headers(img.headers);
  headers.set("Content-Disposition", `${download ? "attachment" : "inline"}; filename="guestbook-qr-${portrait ? "portrait" : "landscape"}.png"`);
  headers.set("Cache-Control", "no-store");
  return new Response(img.body, { status: 200, headers });
}
