/** 지역: 시/도 → 세부 지역 2단계 (스페이스클라우드 지역 선택 방식) */
export type RegionGroup = {
  id: string;
  label: string;
  areas: Array<{ id: string; label: string }>;
};

export const REGION_GROUPS: RegionGroup[] = [
  {
    id: "seoul",
    label: "서울",
    areas: [
      { id: "seoul-gangnam", label: "강남/역삼/삼성" },
      { id: "seoul-sinsa", label: "신사/논현/압구정" },
      { id: "seoul-seocho", label: "서초/교대/사당" },
      { id: "seoul-jamsil", label: "잠실/송파/강동" },
      { id: "seoul-hongdae", label: "홍대/합정/마포" },
      { id: "seoul-sinchon", label: "신촌/이대/서대문" },
      { id: "seoul-yeouido", label: "여의도/영등포" },
      { id: "seoul-jongno", label: "종로/중구/을지로" },
      { id: "seoul-seongsu", label: "성수/건대/광진" },
      { id: "seoul-yongsan", label: "용산/이태원" },
      { id: "seoul-guro", label: "구로/가산/금천" },
      { id: "seoul-nowon", label: "노원/도봉/강북" },
    ],
  },
  {
    id: "gyeonggi",
    label: "경기",
    areas: [
      { id: "gyeonggi-pangyo", label: "판교/분당" },
      { id: "gyeonggi-suwon", label: "수원/광교" },
      { id: "gyeonggi-ilsan", label: "일산/고양" },
      { id: "gyeonggi-bucheon", label: "부천/광명" },
      { id: "gyeonggi-anyang", label: "안양/평촌" },
    ],
  },
  {
    id: "incheon",
    label: "인천",
    areas: [
      { id: "incheon-songdo", label: "송도/연수" },
      { id: "incheon-bupyeong", label: "부평/계양" },
    ],
  },
  {
    id: "busan",
    label: "부산",
    areas: [
      { id: "busan-seomyeon", label: "서면/부산진" },
      { id: "busan-haeundae", label: "해운대/센텀" },
    ],
  },
  {
    id: "daejeon",
    label: "대전",
    areas: [{ id: "daejeon-dunsan", label: "둔산/유성" }],
  },
  {
    id: "daegu",
    label: "대구",
    areas: [{ id: "daegu-dongseongno", label: "동성로/수성" }],
  },
];

export function findRegionLabel(id: string): string | null {
  for (const group of REGION_GROUPS) {
    if (group.id === id) return `${group.label} 전체`;
    const area = group.areas.find((a) => a.id === id);
    if (area) return area.label;
  }
  return null;
}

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
