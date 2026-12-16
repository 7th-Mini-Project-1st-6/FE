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
  /** 시간당 이용 요금 (원) */
  pricePerHour: number;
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
};

export type RoomListResponse = {
  items: RoomSummary[];
  nextCursor: string | null;
  total: number;
  /** 무작위 순서 고정용. 다음 페이지 요청에 그대로 넘긴다 */
  seed: number;
};

/**
 * 공간 상세. 관리자가 등록한 정보를 그대로 보여준다.
 * TODO(백엔드): 항목이 확정되면 이 타입을 API 응답에 맞춘다.
 */
/** 회의실에서 빌릴 수 있는 공용 장비 (API 명세 2-2) */
export type RoomEquipment = {
  id: EquipmentId;
  name: string;
  /** 시간당 대여료 (원) */
  pricePerHour: number;
};

export type RoomDetail = RoomSummary & {
  /** 공간 사진 URL. 첫 장이 대표 사진 */
  images: string[];
  description: string;
  /** 운영 시간 HH:mm */
  openTime: string;
  closeTime: string;
  /** 관리자가 등록한 이용 수칙. 없으면 null */
  rules: string[] | null;
  /** 이 공간과 함께 빌릴 수 있는 공용 장비 */
  equipments: RoomEquipment[];
};

export type RoomReview = {
  id: string;
  nickname: string;
  /** 1~5 */
  rating: number;
  content: string;
  /** 이용일 YYYY-MM-DD */
  usedAt: string;
};

export type RoomReviewListResponse = {
  items: RoomReview[];
  nextCursor: string | null;
  total: number;
  averageRating: number;
};

/** 하루 예약 가능 시간표. 30분 단위 칸 */
export type RoomAvailability = {
  date: string;
  /** 09:00~21:00의 30분 칸, 시간순 */
  slots: Array<{
    /** 칸 시작 · 끝 시각 HH:mm */
    start: string;
    end: string;
    available: boolean;
  }>;
  /** 이 공간과 함께 빌릴 수 있는 공용 장비와 칸별 남은 수량 (slots와 같은 순서) */
  equipments: Array<RoomEquipment & { remaining: number[] }>;
};
