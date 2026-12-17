import type { EquipmentId } from "@/features/rooms/constants";

/**
 * PENDING_PAYMENT: 결제 대기. 유료 예약은 만들면 이 상태이고, 크레딧으로 결제해야 확정된다.
 *   아직 시간을 잡지 않아 다른 사람도 같은 시간을 예약할 수 있다 (백엔드와 같음)
 * CONFIRMED: 결제가 끝난 확정 예약
 * COMPLETED: 이용 완료
 * NO_SHOW: 시작 후 15분 안에 체크인하지 않아 노쇼 처리됨 (취소 · 환불 불가)
 * CANCELED: 취소됨
 */
export type ReservationStatus =
  "PENDING_PAYMENT" | "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELED";

export type Reservation = {
  id: string;
  room: {
    id: string;
    name: string;
    floor: number;
  };
  /** YYYY-MM-DD, HH:mm (운영 시간 안, 30분 단위) */
  date: string;
  start: string;
  end: string;
  people: number;
  /** 함께 빌린 공용 장비. 없으면 빈 배열 */
  equipments: Array<{ id: EquipmentId; name: string; quantity: number }>;
  /** 결제 금액 (1크레딧 = 1원) */
  totalPrice: number;
  /**
   * 취소 기준이 되는 시작 시각 "YYYY-MM-DDTHH:mm": 처음 예약과 변경 이력 중 가장 이른 시작.
   * 예약을 바꿔도 반환 기준이 뒤로 밀리지 않게 한다. 없으면 지금 시작 시각
   */
  refundBaseStart?: string;
  /** Pro 기간에 무료로 잡은 1인 좌석. Pro 가 끝난 뒤 이용일이어도 무료이고, 바꿀 수는 없다 */
  proFree?: boolean;
  status: ReservationStatus;
  /** 크레딧으로 결제한 시각(ISO). 결제 전이면 null */
  paidAt: string | null;
  /** 취소된 예약만: 취소 시각(ISO)과 돌려받은 크레딧 */
  canceledAt: string | null;
  refundAmount: number | null;
  /** 이용 완료 예약에 후기를 썼는지. 예약 하나에 후기 하나 */
  reviewed: boolean;
};

/** 후기: 별점 1~5, 내용 10~500자 */
export const REVIEW_CONTENT_MIN = 10;
export const REVIEW_CONTENT_MAX = 500;
export const RATING_LABELS = [
  "별로예요",
  "아쉬워요",
  "보통이에요",
  "좋았어요",
  "최고예요",
] as const;

export type ReviewInput = { rating: number; content: string };

/** 입력값 검사. 문제가 없으면 null */
export function validateReview(input: Partial<ReviewInput>): string | null {
  const { rating, content } = input;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return "별점을 골라 주세요.";
  }
  const length = typeof content === "string" ? content.trim().length : 0;
  if (length < REVIEW_CONTENT_MIN) return `후기를 ${REVIEW_CONTENT_MIN}자 이상 써 주세요.`;
  if (length > REVIEW_CONTENT_MAX) return `후기는 ${REVIEW_CONTENT_MAX}자까지 쓸 수 있어요.`;
  return null;
}

/** 예약 등록 요청 (POST /api/reservations). 장비 대여도 함께 보낸다 */
export type ReservationInput = {
  roomId: string;
  date: string;
  start: string;
  end: string;
  people: number;
  equipments: Array<{ equipmentId: string; quantity: number }>;
};

/** 예약 변경: 같은 회의실 안에서 날짜 · 시간 · 인원 · 장비만 바꾼다 */
export type ReservationUpdateInput = Omit<ReservationInput, "roomId">;

export type ReservationTab = "upcoming" | "past" | "canceled";

export const RESERVATION_TABS: Array<{ id: ReservationTab; label: string }> = [
  { id: "upcoming", label: "이용 예정" },
  { id: "past", label: "지난 예약" },
  { id: "canceled", label: "취소" },
];

export function isReservationTab(value: unknown): value is ReservationTab {
  return value === "upcoming" || value === "past" || value === "canceled";
}

export type ReservationListResponse = {
  items: Reservation[];
  nextCursor: string | null;
  total: number;
};

/**
 * 결제 내역 (GET /api/reservations/{id}/payments, 백엔드 PaymentResponse 와 같은 모양).
 * 크레딧으로 결제하면 PAID, 24시간 이상 전에 취소해 돌려받으면 REFUNDED
 */
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUND_PENDING" | "REFUNDED";

export type Payment = {
  id: string;
  reservationId: string;
  amount: number;
  status: PaymentStatus;
  paidAt: string | null;
  /** 돌려준 크레딧. 환불하지 않았으면 0 */
  refundedAmount: number;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
