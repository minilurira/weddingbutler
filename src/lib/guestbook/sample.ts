// 신랑신부가 사진을 올리지 않았을 때 태블릿 QR 화면·이미지에 쓰는 예시 웨딩 사진 (루리 결정 2026-12-19)
export const SAMPLE_PHOTO_PATH = "/img/guestbook/sample-couple.jpg";

/** 대표 사진(첫 장), 없으면 예시 사진 */
export function tabletPhoto(photos: string[], origin = ""): string {
  return photos[0] || `${origin}${SAMPLE_PHOTO_PATH}`;
}

/** 예시 사진은 얼굴이 위쪽에 있어서 위에 맞춰 자른다. 올린 사진은 위에서 25% 지점 기준 */
export const photoPosition = (photos: string[]) => (photos[0] ? "50% 25%" : "50% 0%");

/** 예시 사진의 세로/가로 비율 (505×760) */
export const SAMPLE_RATIO = 760 / 505;
