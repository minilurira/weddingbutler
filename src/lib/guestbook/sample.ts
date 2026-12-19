// 신랑신부가 사진을 올리지 않았을 때 태블릿 QR 화면·이미지에 쓰는 예시 웨딩 사진 (루리 결정 2026-12-19):
// 흑백, 얼굴이 정면이 아닌 사진(눈 오는 날 뒤돌아 걷는 두 사람, 1024×1536)
export const SAMPLE_PHOTO_PATH = "/img/guestbook/sample-couple.jpg";

/** 대표 사진(첫 장), 없으면 예시 사진 */
export function tabletPhoto(photos: string[], origin = ""): string {
  return photos[0] || `${origin}${SAMPLE_PHOTO_PATH}`;
}

/** 예시 사진을 자를 때 남는 높이 중 위에서 몇 %를 잘라 낼지 (두 사람이 사진 가운데~아래에 있음) */
export const SAMPLE_FOCUS_Y = 0.38;

/** 올린 사진은 위에서 25% 지점 기준, 예시 사진은 두 사람이 들어오게 */
export const photoPosition = (photos: string[]) => (photos[0] ? "50% 25%" : `50% ${SAMPLE_FOCUS_Y * 100}%`);

/** 예시 사진의 세로/가로 비율 (1024×1536) */
export const SAMPLE_RATIO = 1536 / 1024;
