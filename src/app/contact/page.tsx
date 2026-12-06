import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactSection } from "@/components/contact/ContactSection";
import { fontDisplay, fontSerif } from "@/lib/style";

export const metadata: Metadata = {
  title: "문의하기",
  description: "웨딩버틀러 문의는 카카오톡 채널 채팅으로 받습니다. 요금·지역·예식 일정 등 궁금한 점을 남겨 주세요.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div style={{ width: "100%", overflowX: "hidden", background: "#F3E9EB", minHeight: "100vh" }}>
      <Header active="contact" />

      <section style={{ padding: "clamp(54px,9vw,90px) clamp(18px,5vw,24px) clamp(36px,6vw,60px)", textAlign: "center" }}>
        <p style={{ fontFamily: fontDisplay, fontSize: 14, letterSpacing: "0.4em", color: "#A9647E", margin: "0 0 16px" }}>CONTACT</p>
        <h1 style={{ fontFamily: fontSerif, fontSize: "clamp(27px,6.2vw,40px)", fontWeight: 400, margin: "0 0 18px", letterSpacing: "-0.025em" }}>문의하기</h1>
        <p style={{ fontSize: 16, lineHeight: 1.9, color: "#5E4D53", fontWeight: 300, margin: 0 }}>문의는 카카오톡 채널로 받고 있어요.</p>
      </section>

      <ContactSection />

      <Footer />
    </div>
  );
}
