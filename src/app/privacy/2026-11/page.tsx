import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PRIVACY_HTML_2026_11 } from "@/lib/legal/privacy-content-2026-11";

export const metadata: Metadata = {
  title: "개인정보처리방침 (이전 버전 · 2026년 11월 22일 시행)",
  alternates: { canonical: "/privacy/2026-11" },
  robots: { index: false, follow: true },
};

export default function PrivacyArchivePage() {
  return (
    <div style={{ width: "100%", overflowX: "hidden", background: "#F3E9EB" }}>
      <Header />
      <div style={{ background: "#FFFFFF" }} dangerouslySetInnerHTML={{ __html: PRIVACY_HTML_2026_11 }} />
      <Footer />
    </div>
  );
}
