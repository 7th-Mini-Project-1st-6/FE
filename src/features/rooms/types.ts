import type { EquipmentId } from "./constants";

/** SEAT: 1인 좌석 (이용 시간 제한 없음, Pro 기간 무료) · ROOM: 회의실 (1회 최대 5시간) */
export type RoomType = "SEAT" | "ROOM";

/** 목록 카드에 필요한 회의실 요약 정보 */
export type RoomSummary = {
  id: string;
  name: string;
  type: RoomType;
  /** 공유오피스 안의 층 */
  floor: number;
  capacity: number;
  /** 30분당 이용 요금 (크레딧, 1크레딧 = 1원). 백엔드 pricePer30min */
  pricePer30min: number;
  rating: number;
  reviewCount: number;
  imageUrl: string | null;
};

/** 메인 목록 필터. URL 쿼리와 1:1로 대응한다 (lib/filters.ts) */
export type RoomFilters = {
  /** 공간 이름 검색어 */
  q: string;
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
};

/**
 * 공간 상세. 관리자가 등록한 정보를 그대로 보여준다.
 * TODO(백엔드): 항목이 확정되면 이 타입을 API 응답에 맞춘다.
 */
/** 회의실에서 빌릴 수 있는 공용 장비 (API 명세 2-2) */
export type RoomEquipment = {
  id: EquipmentId;
  name: string;
  /** 30분당 대여료 (크레딧) */
  pricePer30min: number;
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
