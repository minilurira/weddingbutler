"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/Reveal";
import { OpenModalButton } from "@/components/OpenModalButton";
import { INSTAGRAM_URL } from "@/lib/seo";
import { trackInstagramClick } from "@/lib/analytics";
import { fontDisplay, fontSerif } from "@/lib/style";

// 공식 인스타그램(@wedding_butler2026)에 올린 현장 영상. 원본 파일을 720p H.264(무음)로 줄여 public/video에 둔다.
// 영상을 바꾸려면 같은 이름으로 파일만 교체하면 된다.
const VIDEO_SRC = "/video/field.mp4";
const POSTER_SRC = "/video/field-poster.jpg";

const POINTS = [
  "버틀러 2명이 봉투를 받는 즉시 번호를 붙여 기록합니다",
  "접수부터 정산까지 2인 교차 검수로 금액을 맞춥니다",
  "엑셀 리포트를 예식 당일 바로 전달해 드립니다",
];

export function FieldVideoShowcase() {
  const videoRef = useRef<HTMLVideoElement>(null);
  // 화면 가까이 왔을 때만 영상을 불러온다(메인 첫 로딩에 영향 없게).
  const [load, setLoad] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoad(true);
          if (!reduceMotion) el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!load || !el) return;
    el.load();
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) el.play().catch(() => {});
  }, [load]);

  return (
    <section id="video" style={{ padding: "0 clamp(18px,5vw,24px) clamp(64px,10vw,110px)" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <Reveal style={{ textAlign: "center", marginBottom: "clamp(36px,6vw,56px)" }}>
          <p style={{ fontFamily: fontDisplay, fontSize: 14, letterSpacing: "0.4em", color: "#A9647E", margin: "0 0 16px" }}>ON SITE</p>
          <h2 style={{ fontFamily: fontSerif, fontSize: "clamp(26px,5vw,38px)", fontWeight: 400, margin: 0, letterSpacing: "-0.025em" }}>실제 축의대 현장은 이렇습니다</h2>
        </Reveal>

        <Reveal
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,340px), 1fr))",
            gap: "clamp(28px,5vw,56px)",
            alignItems: "center",
          }}
        >
          <div
            style={{
              gridColumn: "span 1",
              borderRadius: 6,
              overflow: "hidden",
              background: "#33232A",
              aspectRatio: "16 / 9",
              boxShadow: "0 18px 40px -22px rgba(51,35,42,0.45)",
            }}
          >
            <video
              ref={videoRef}
              poster={POSTER_SRC}
              muted
              loop
              playsInline
              preload="none"
              aria-label="웨딩버틀러 축의대 현장 영상"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            >
              {load && <source src={VIDEO_SRC} type="video/mp4" />}
            </video>
          </div>

          <div>
            <h3 style={{ fontFamily: fontSerif, fontSize: "clamp(21px,4vw,28px)", fontWeight: 400, margin: "0 0 24px", lineHeight: 1.45, letterSpacing: "-0.02em" }}>
              가족과 친구는 하객으로,
              <br />
              축의대는 웨딩버틀러에게
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 30 }}>
              {POINTS.map((p, i) => (
                <div
                  key={p}
                  style={{
                    display: "flex",
                    gap: 14,
                    padding: "14px 0",
                    borderTop: "1px solid #E7D5DA",
                    borderBottom: i === POINTS.length - 1 ? "1px solid #E7D5DA" : undefined,
                  }}
                >
                  <span style={{ color: "#A9647E", fontSize: 15 }}>✓</span>
                  <span style={{ fontSize: 15, lineHeight: 1.7, color: "#473A3F" }}>{p}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <OpenModalButton
                className="btn-accent-hover"
                style={{ background: "#A9647E", color: "#FFFFFF", padding: "15px 30px", border: "none", borderRadius: 999, fontSize: 15, fontWeight: 500, cursor: "pointer" }}
              >
                예약하기
              </OpenModalButton>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackInstagramClick("home_video")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#33232A",
                  padding: "14px 26px",
                  border: "1px solid #CDB3BB",
                  borderRadius: 999,
                  fontSize: 15,
                  fontWeight: 500,
                  textDecoration: "none",
                  background: "#FFFFFF",
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                인스타그램에서 더 보기
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
