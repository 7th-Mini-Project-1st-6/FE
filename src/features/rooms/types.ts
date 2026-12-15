import type { EquipmentId } from "./constants";

/** 목록 카드에 필요한 회의실 요약 정보 */
export type RoomSummary = {
  id: string;
  name: string;
  branchName: string;
  regionId: string;
  areaId: string;
  /** 예: "서울 · 강남/역삼/삼성" */
  areaLabel: string;
  address: string;
  floor: number;
  capacity: number;
  /** 일반 회원 단기 예약 가격 (시간당) */
  creditPerHour: number;
  /** 입주 회원 월 단위 예약 가격 (한 달) */
  creditPerMonth: number;
  /** 기본 구비 시설·대여 가능 장비 */
  equipment: EquipmentId[];
  rating: number;
  reviewCount: number;
  imageUrl: string | null;
};

/** 메인 목록 필터. URL 쿼리와 1:1로 대응한다 (lib/filters.ts) */
export type RoomFilters = {
  q: string;
  /** 시/도 id(전체) 또는 세부 지역 id */
  regions: string[];
  /** YYYY-MM-DD */
  date: string | null;
  /** HH:mm, date가 있을 때만 의미 있음 */
  start: string | null;
  end: string | null;
  people: number | null;
  equipment: EquipmentId[];
};

export type RoomListResponse = {
  items: RoomSummary[];
  nextCursor: string | null;
  total: number;
  /** 무작위 순서 고정용. 다음 페이지 요청에 그대로 넘긴다 */
  seed: number;
};
