/**
 * 공용 장비. 회의실 예약과 함께만 빌릴 수 있고 (단독 대여 불가), 회원 등급과 관계없이 유료다.
 * 대여 시간은 함께 예약한 회의실 이용 시간과 같다.
 * TODO(백엔드): 장비 목록 · 요금은 관리자 등록 값으로 바꾼다.
 */
export const EQUIPMENT = [
  { id: "projector", label: "빔프로젝터", pricePerHour: 5000 },
  { id: "monitor", label: "대형 모니터", pricePerHour: 4000 },
  { id: "webcam", label: "화상회의 카메라", pricePerHour: 3000 },
  { id: "speakerphone", label: "스피커폰", pricePerHour: 3000 },
  { id: "mac-adapter", label: "Mac 젠더", pricePerHour: 1000 },
  { id: "whiteboard", label: "이동식 화이트보드", pricePerHour: 2000 },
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

export const MAX_PEOPLE = 30;
export const PAGE_SIZE = 12;

export const EQUIPMENT_PRICE = Object.fromEntries(
  EQUIPMENT.map((e) => [e.id, e.pricePerHour]),
) as Record<EquipmentId, number>;
