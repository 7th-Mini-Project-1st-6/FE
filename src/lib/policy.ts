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

/** 누적 노쇼가 3회에 닿으면 7일간 신규 예약 제한. 정지 해제 1개월 뒤 횟수 초기화 */
export const NO_SHOW_LIMIT = 3;
export const SUSPEND_DAYS = 7;
export const NO_SHOW_RESET_MONTHS = 1;

/** 예약 시작 24시간 이상 전에 취소하면 100% 환불, 그 뒤에는 환불 없음 */
export const FULL_REFUND_HOURS = 24;

/** 공간 상세 · 예약 화면에 보여 주는 예약 · 취소 규정 */
export const BOOKING_RULES = [
  `운영 시간은 ${String(OPEN_HOUR).padStart(2, "0")}:00 ~ ${CLOSE_HOUR}:00이고, ${SLOT_MINUTES}분 단위로 예약할 수 있어요.`,
  `1회 예약당 최대 ${MAX_BOOKING_HOURS}시간까지 이용할 수 있어요.`,
  `이용일 기준 최대 ${BOOKING_WINDOW_DAYS}일 전부터 예약할 수 있어요.`,
  `체크인은 예약 시작 시각부터 가능하고, 시작 후 ${CHECK_IN_GRACE_MINUTES}분 안에 하지 않으면 노쇼로 처리돼요.`,
  "공용 장비는 회의실 예약과 함께 신청해야 하고, 입주 회원도 별도 요금이 있어요.",
];

export const REFUND_RULES = [
  `예약 시작 ${FULL_REFUND_HOURS}시간 이상 전에 취소하면 결제한 크레딧을 100% 돌려드려요.`,
  `예약 시작까지 ${FULL_REFUND_HOURS}시간이 남지 않았거나 예약 당일에 취소하면 크레딧을 돌려받을 수 없어요.`,
  "예약 시작 시각이 지난 뒤에는 취소할 수 없어요.",
];
