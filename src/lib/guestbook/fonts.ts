import { EB_Garamond, Gowun_Batang } from "next/font/google";

// QR 방명록·감사 인사 화면 전용 글꼴 (청첩장 느낌의 명조 + 영문 라벨)
export const gowunBatang = Gowun_Batang({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });
export const ebGaramond = EB_Garamond({ subsets: ["latin"], weight: ["400"], display: "swap" });
