// [파일 설명] 오프닝 준비 문구의 글자색과 깜빡임 최저 불투명도. 스타일(opening.css.ts)과 대비 테스트가 같은 값을 씁니다.

/** 준비 문구 글자색(RGB)과 그 투명도 */
export const STATUS_RGB = [198, 245, 255] as const;
export const STATUS_ALPHA = 0.75;

/**
 * 깜빡임에서 가장 흐린 순간의 불투명도.
 * 글자 투명도(0.75)와 곱해져도 문구 뒤에 올 수 있는 모든 배경에서 대비 4.5:1을 넘는 가장 작은 값입니다
 * (0.66일 때 가장 낮은 곳이 4.53:1, 0.65면 4.43:1). 더 낮추면 ui.test.tsx가 알려 줍니다.
 */
export const PULSE_MIN_OPACITY = 0.66;
