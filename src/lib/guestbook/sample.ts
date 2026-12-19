// 태블릿 QR 화면·이미지의 사진 자리. 신랑신부가 사진을 올리지 않았으면 사진 대신
// 연분홍 바탕에 웨딩버틀러 로고(WB 아이콘 + WEDDING BUTLER 글자)를 보여 준다 (루리 결정 2026-12-19).
export const LOGO_ICON_PATH = "/brand/wb-logo-512.png";
export const LOGO_PANEL_BG = "#FBF3F5";

/** 대표 사진(첫 장). 없으면 "" → 로고 패널 */
export const tabletPhoto = (photos: string[]): string => photos[0] || "";
