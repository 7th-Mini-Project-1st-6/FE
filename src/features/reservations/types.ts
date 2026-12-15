import type { EquipmentId } from "@/features/rooms/constants";

/**
 * CONFIRMED: 결제가 끝난 확정 예약
 * COMPLETED: 이용 완료
 * NO_SHOW: 시작 후 15분 안에 체크인하지 않아 노쇼 처리됨 (취소 · 환불 불가)
 * CANCELED: 취소됨
 */
export type ReservationStatus = "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELED";

export type Reservation = {
  id: string;
  room: {
    id: string;
    name: string;
    branchName: string;
    floor: number;
    address: string;
  };
  /** YYYY-MM-DD, HH:mm (운영 시간 안, 30분 단위) */
  date: string;
  start: string;
  end: string;
  people: number;
  equipment: Array<{ id: EquipmentId; label: string; quantity: number }>;
  /** 실제 결제 금액 (원) */
  totalPrice: number;
  status: ReservationStatus;
  /** 취소된 예약만: 취소 시각(ISO)과 환불 금액 */
  canceledAt: string | null;
  refundAmount: number | null;
};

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
