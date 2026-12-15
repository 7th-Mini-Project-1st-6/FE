import type { EquipmentId } from "../../../constants";

/** 결제하기를 누를 때 넘기는 예약 내용 */
export type BookingSummary = {
  date: string;
  start: string;
  end: string;
  hours: number;
  people: number;
  /** 함께 빌리는 공용 장비 (대여 시간 = 회의실 이용 시간) */
  equipment: Array<{ id: EquipmentId; label: string; quantity: number; price: number }>;
  roomPrice: number;
  equipmentPrice: number;
  totalPrice: number;
};
