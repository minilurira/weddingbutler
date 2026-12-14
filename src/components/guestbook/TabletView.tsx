"use client";

import { useEffect, useState } from "react";
import type { PublicInfo } from "@/lib/guestbook/api";
import { GB } from "./ui";

// 태블릿 QR 화면. 방명록 수를 30초마다 새로 받고, 화면이 꺼지지 않게 한다(Wake Lock, 지원하는 기기만).
export default function TabletView({ code, info, qrSvg }: { code: string; info: PublicInfo & { count: number }; qrSvg: string }) {
  const [count, setCount] = useState(info.count);
  const photo = info.photos[0] ?? "";

  useEffect(() => {
    const t = setInterval(async () => {
      const res = await fetch(`/api/guestbook/${code}`, { cache: "no-store" }).catch(() => null);
      const body = res?.ok ? ((await res.json().catch(() => null)) as { count?: number } | null) : null;
      if (typeof body?.count === "number") setCount(body.count);
    }, 30000);
    return () => clearInterval(t);
  }, [code]);

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const acquire = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === "visible") lock = await nav.wakeLock.request("screen");
      } catch {
        /* 지원하지 않거나 거절됨 */
      }
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      document.removeEventListener("visibilitychange", acquire);
      lock?.release().catch(() => undefined);
    };
  }, []);

  const names = [info.groom, info.bride].filter(Boolean);

  return (
    <main className={photo ? "gbt" : "gbt nophoto"} style={{ color: GB.text, background: "#FFFFFF" }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .gbt{position:fixed;inset:0;display:flex;overflow:hidden}
        .gbt-ph{flex:1.05;position:relative;min-width:0}
        .gbt-ph img{width:100%;height:100%;object-fit:cover;object-position:50% 25%;display:block}
        .gbt-ph::after{content:"";position:absolute;top:0;bottom:0;right:0;width:30%;background:linear-gradient(90deg,rgba(255,255,255,0),#fff)}
        .gbt-r{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 3vw;position:relative;text-align:center}
        .gbt-logo{position:absolute;left:0;right:0;top:4.5vh;display:flex;align-items:center;justify-content:center;gap:18px;font-size:clamp(16px,2vw,26px);letter-spacing:.32em;color:${GB.text}}
        .gbt-logo::before,.gbt-logo::after{content:"";width:46px;height:1px;background:#C9A3B2}
        .gbt-plogo{display:none}
        .gbt-qr{width:min(36vh,30vw);aspect-ratio:1;padding:16px;background:#fff;border:1px solid #eee;border-radius:16px;box-shadow:0 6px 30px rgba(0,0,0,.06)}
        .gbt-qr svg{width:100%;height:100%;display:block}
        .gbt-steps{display:flex;gap:26px;flex-wrap:wrap;justify-content:center;margin-top:3vh;font-size:clamp(13px,1.3vw,17px);color:#777}
        .gbt-steps b{color:${GB.pink};font-family:${GB.latin};font-size:1.2em;margin-right:6px;font-weight:400}
        .gbt.nophoto .gbt-ph{background:#FBF3F5;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 3vw;text-align:center;font-family:${GB.serif}}
        .gbt.nophoto .gbt-ph::after,.gbt.nophoto .gbt-plogo{display:none}
        .gbt-of{font-family:${GB.latin};font-size:clamp(12px,1.3vw,18px);letter-spacing:.3em;color:${GB.pink}}
        .gbt-nm{font-size:min(8.5vh,6vw);line-height:1.35;word-break:keep-all}
        .gbt-amp{font-size:min(4.5vh,3.2vw);color:#C9A3B2}
        .gbt-rule{width:44px;height:1px;background:#C9A3B2;margin:3vh 0 2vh}
        .gbt-date{font-size:clamp(14px,1.6vw,21px);color:#777;letter-spacing:.04em}
        .gbt-venue{font-size:clamp(13px,1.4vw,18px);color:#999;margin-top:.6vh}
        @media (orientation: portrait){
          .gbt{flex-direction:column}
          .gbt-ph{flex:none;height:44vh}
          .gbt-ph::after{top:auto;left:0;width:auto;height:40%;background:linear-gradient(rgba(255,255,255,0),#fff)}
          .gbt-plogo{display:block;position:absolute;top:4vh;left:0;right:0;text-align:center;font-size:clamp(18px,3vw,28px);letter-spacing:.32em;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.3);z-index:2}
          .gbt-r{justify-content:flex-start;margin-top:-2vh;flex:1}
          .gbt:not(.nophoto) .gbt-r .gbt-logo{display:none}
          .gbt.nophoto .gbt-r{justify-content:center;margin-top:0}
          .gbt.nophoto .gbt-ph{height:32vh}
          .gbt.nophoto .gbt-r .gbt-logo{position:static;margin-bottom:2vh}
          .gbt-nm{font-size:min(5vh,8vw)}
          .gbt-amp{font-size:min(2.6vh,4vw)}
          .gbt-rule{margin:1.4vh 0 1vh}
          .gbt-qr{width:min(30vh,52vw)}
        }
      ` }} />
      <div className="gbt-ph">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="" />}
        {!photo && (
          <>
            <div className="gbt-of">THE WEDDING OF</div>
            <div className="gbt-nm" style={{ marginTop: "2.4vh" }}>{names[0]}</div>
            {names.length === 2 && <><div className="gbt-amp">&amp;</div><div className="gbt-nm">{names[1]}</div></>}
            <div className="gbt-rule" />
            <div className="gbt-date">{info.weddingLabel}</div>
            <div className="gbt-venue">{info.venue}</div>
          </>
        )}
        <div className="gbt-plogo" style={{ fontFamily: GB.latin }}>WEDDING BUTLER</div>
      </div>
      <div className="gbt-r">
        <div className="gbt-logo" style={{ fontFamily: GB.latin }}>WEDDING BUTLER</div>
        <div style={{ fontFamily: GB.latin, fontSize: "clamp(14px,1.4vw,18px)", letterSpacing: "0.2em", color: "#BBBBBB", marginBottom: photo ? 0 : "2.4vh" }}>GUESTBOOK</div>
        {/* 사진이 없으면 이름·날짜는 왼쪽(세로면 위) 패널에 있다 */}
        {photo && (
          <>
            <div style={{ fontFamily: GB.serif, fontSize: "clamp(26px,3vw,40px)", letterSpacing: "1.8px", margin: "1.2vh 0 0.8vh" }}>
              {names[0]}{names.length === 2 && <span style={{ fontSize: "0.7em", color: "#999", margin: "0 14px" }}>&amp;</span>}{names[1]}
            </div>
            <div style={{ fontFamily: GB.serif, fontSize: "clamp(14px,1.5vw,19px)", color: GB.soft, marginBottom: "3vh" }}>
              {[info.weddingLabel, info.venue].filter(Boolean).join(" · ")}
            </div>
          </>
        )}
        <div className="gbt-qr" dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <div style={{ fontFamily: GB.serif, fontSize: "clamp(18px,2vw,26px)", marginTop: "3vh" }}>휴대폰 카메라로 QR을 비춰 주세요</div>
        <div className="gbt-steps"><span><b>1</b>카메라로 QR 찍기</span><span><b>2</b>방명록 작성</span><span><b>3</b>예식 후 감사 인사 도착</span></div>
        {count > 0 && (
          <div style={{ marginTop: "2.4vh", fontSize: "clamp(13px,1.3vw,17px)", color: "#999" }}>
            지금까지 <span style={{ color: GB.pink }}>{count}분</span>이 축하를 남겨 주셨어요
          </div>
        )}
      </div>
    </main>
  );
}
