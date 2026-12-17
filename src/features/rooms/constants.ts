/**
 * 공용 장비 (운영 정책 v2.1 요금표, 30분당 크레딧).
 * 회의실 예약과 함께만 빌릴 수 있고 (단독 대여 · 1인 좌석 불가), Pro 회원도 같은 요금이다.
 * 대여 시간은 함께 예약한 회의실 이용 시간과 같고, 여러 개면 수량만큼 더한다.
 */
export const EQUIPMENT = [
  { id: "projector", label: "빔프로젝터", pricePer30min: 1000 },
  { id: "webcam", label: "화상회의 카메라", pricePer30min: 1500 },
  { id: "mac-adapter", label: "Mac 젠더", pricePer30min: 250 },
  { id: "hdmi-c", label: "HDMI-C 케이블", pricePer30min: 250 },
] as const;

export type EquipmentId = (typeof EQUIPMENT)[number]["id"];

export const EQUIPMENT_LABEL = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e.label])) as Record<
  EquipmentId,
  string
>;

export function isEquipmentId(value: string): value is EquipmentId {
  return value in EQUIPMENT_LABEL;
}

import { CLOSE_HOUR, OPEN_HOUR, SLOT_MINUTES } from "@/lib/policy";

/** 운영 시간과 예약 단위는 운영 정책(lib/policy)을 따른다 */
export { CLOSE_HOUR, OPEN_HOUR, SLOT_MINUTES };

/** "09:00" ~ "21:00" 30분 간격 */
export const TIME_OPTIONS: string[] = Array.from(
  { length: ((CLOSE_HOUR - OPEN_HOUR) * 60) / SLOT_MINUTES + 1 },
  (_, i) => {
    const minutes = OPEN_HOUR * 60 + i * SLOT_MINUTES;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  },
);

export const MAX_PEOPLE = 20;
export const PAGE_SIZE = 12;

export const EQUIPMENT_PRICE = Object.fromEntries(
  EQUIPMENT.map((e) => [e.id, e.pricePer30min]),
) as Record<EquipmentId, number>;
