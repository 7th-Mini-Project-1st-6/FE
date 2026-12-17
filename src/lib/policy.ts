/**
 * 서비스 운영 정책 (운영 매뉴얼 기준).
 * 정책 숫자가 바뀌면 여기만 고친다. 화면 문구도 이 값을 그대로 쓴다.
 */

/** 기본 운영 시간 09:00 ~ 21:00. 운영 시간 밖에는 예약할 수 없다 */
export const OPEN_HOUR = 9;
export const CLOSE_HOUR = 21;

/** 예약은 30분 단위 */
export const SLOT_MINUTES = 30;

/** 회의실 · 공용 장비는 1회 예약당 최대 5시간 (1인 좌석은 제한 없음) */
export const MAX_BOOKING_HOURS = 5;

/** 이용일 기준 최대 14일 전부터 예약할 수 있다 */
export const BOOKING_WINDOW_DAYS = 14;

/** 체크인은 예약 시작 시각부터, 시작 후 15분 안에 해야 한다. 넘기면 노쇼 */
export const CHECK_IN_GRACE_MINUTES = 15;

/**
 * 누적 노쇼가 3회에 닿으면 168시간 신규 예약 정지. 정지 중 노쇼가 또 나면 정지 종료에 168시간을 더한다.
 * 누적 횟수는 정지 해제 720시간 뒤 초기화 (달력이 아니라 지난 시간으로 센다)
 */
export const NO_SHOW_LIMIT = 3;
export const SUSPEND_HOURS = 168;
export const NO_SHOW_RESET_HOURS = 720;

/**
 * 예약 시작 24시간 이상 전에 취소하면 사용한 크레딧 100% 반환, 그 뒤에는 반환 없음.
 * 예약 당일인지가 아니라 시작까지 남은 실제 시간으로만 판단한다
 */
export const FULL_REFUND_HOURS = 24;

/** Pro: 30일 이용료 99,000크레딧. 전환일을 1일 차로 30일째가 끝나는 다음 날 00:00에 Basic 으로 돌아간다 */
export const PRO_FEE = 99_000;
export const PRO_DAYS = 30;

/** 예약 변경은 지금 예약과 바꿀 예약 모두 시작까지 24시간 이상 남아야 한다 */
export const CHANGE_MIN_HOURS = 24;

/** 공간 상세 · 예약 화면에 보여 주는 예약 · 취소 규정 */
export const BOOKING_RULES = [
  `운영 시간은 ${String(OPEN_HOUR).padStart(2, "0")}:00 ~ ${CLOSE_HOUR}:00이고, ${SLOT_MINUTES}분 단위로 예약할 수 있어요.`,
  `회의실은 1회 예약당 최대 ${MAX_BOOKING_HOURS}시간까지 이용할 수 있어요. 1인 좌석은 시간 제한이 없어요.`,
  `이용일 기준 최대 ${BOOKING_WINDOW_DAYS}일 전부터 예약할 수 있어요.`,
  `체크인은 예약 시작 시각부터 가능하고, 시작 후 ${CHECK_IN_GRACE_MINUTES}분 안에 하지 않으면 노쇼로 처리돼요.`,
  "공용 장비는 회의실 예약과 함께만 빌릴 수 있고, Pro 회원도 같은 요금이에요.",
  "서로 시간이 겹치는 예약은 함께 가질 수 없어요. 하루 예약 건수 제한은 없어요.",
];

export const REFUND_RULES = [
  `예약 시작 ${FULL_REFUND_HOURS}시간 이상 전에 취소하면 결제한 크레딧을 100% 돌려드려요.`,
  `예약 시작까지 ${FULL_REFUND_HOURS}시간이 남지 않았으면 취소는 되지만 크레딧을 돌려받을 수 없어요.`,
  "예약 시작 시각이 지난 뒤에는 취소할 수 없어요.",
  `예약을 바꿔도 취소 기준은 처음 예약 시각의 ${FULL_REFUND_HOURS}시간 전으로 그대로예요.`,
];

/** 예약 변경 규정 */
export const CHANGE_RULES = [
  `지금 예약과 바꿀 예약 모두 시작까지 ${CHANGE_MIN_HOURS}시간 이상 남아야 바꿀 수 있어요.`,
  "요금이 달라지는 변경은 할 수 없어요. 취소한 뒤 다시 예약해 주세요.",
];
