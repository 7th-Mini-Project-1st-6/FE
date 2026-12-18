import { EQUIPMENT, type EquipmentId } from "@/features/rooms/constants";
import type { RoomDetail, RoomSummary, RoomType } from "@/features/rooms/types";
import { hashString, seededRandom } from "@/lib/random";

/** 목업 회의실: API 목록 항목 + 빌릴 수 있는 장비 (상세 · 시간표 응답에서 쓴다) */
export type MockRoom = RoomSummary & { equipment: EquipmentId[] };

/**
 * 공유오피스 한 곳의 층별 공간 (운영 정책 v2.1 요금표, id는 백엔드처럼 숫자 문자열).
 * 1인 좌석 750 · 6인실 2,500 · 10인실 4,000 · 20인실 6,000 크레딧 / 30분
 */
const ROOM_PLAN: Array<{
  name: string;
  type: RoomType;
  floor: number;
  capacity: number;
  pricePer30min: number;
}> = [
  ...["01", "02", "03", "04"].map((n) => ({
    name: `1인 좌석 ${n}`,
    type: "SEAT" as const,
    floor: 3,
    capacity: 1,
    pricePer30min: 750,
  })),
  ...["A", "B", "C"].map((n) => ({
    name: `6인실 ${n}`,
    type: "ROOM" as const,
    floor: 4,
    capacity: 6,
    pricePer30min: 2500,
  })),
  ...["A", "B", "C"].map((n) => ({
    name: `10인실 ${n}`,
    type: "ROOM" as const,
    floor: 5,
    capacity: 10,
    pricePer30min: 4000,
  })),
  ...["A", "B"].map((n) => ({
    name: `20인실 ${n}`,
    type: "ROOM" as const,
    floor: 6,
    capacity: 20,
    pricePer30min: 6000,
  })),
];

function generateRooms(): MockRoom[] {
  const rand = seededRandom(20261217);
  return ROOM_PLAN.map((plan, i) => {
    // 공용 장비는 회의실과 함께만 빌린다 (1인 좌석은 없음)
    const equipment =
      plan.type === "SEAT"
        ? []
        : EQUIPMENT.filter(() => rand() < 0.75).map((e) => e.id as EquipmentId);
    // 예전 별점 · 후기 수가 쓰던 난수 두 개를 건너뛰어 회의실별 장비 배치를 그대로 둔다
    rand();
    rand();
    return { id: String(i + 1), ...plan, equipment, imageUrl: null };
  });
}

export const mockRooms: MockRoom[] = generateRooms();

/** API 목록 항목 모양으로 (목업 전용 필드를 뺀다) */
export function toRoomSummary(room: MockRoom): RoomSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { equipment, ...summary } = room;
  return summary;
}

const SEAT_DESCRIPTION =
  "혼자 집중해서 일하기 좋은 1인 좌석이에요. 운영 시간 안이라면 이용 시간 제한이 없고, Pro 회원은 Pro 기간 동안 무료예요.";

const DESCRIPTIONS = [
  "외부 손님과 미팅하기 좋은 회의실이에요. 창이 넓어 낮에는 자연광이 잘 들어와요.",
  "방음이 잘 되는 독립 회의실이에요. 화상회의와 발표 연습에 많이 쓰여요.",
  "여럿이 둘러앉기 좋은 큰 테이블이 있는 회의실이에요. 워크숍과 브레인스토밍에 잘 맞아요.",
];

const RULES = [
  "음식물 반입은 뚜껑이 있는 음료만 가능해요.",
  "퇴실할 때 사용한 장비와 테이블을 정리해 주세요.",
  "비품이 파손됐다면 퇴실 리포트로 알려 주세요.",
];

/** 상세 정보 목업. 목록 데이터에 상세 항목을 붙인다 */
export function mockRoomDetail(room: MockRoom): RoomDetail {
  const h = hashString(room.id);
  return {
    ...toRoomSummary(room),
    // 사진은 관리자가 올린다. 목업에는 사진이 없어 자리 표시로 보인다
    images: [],
    description: room.type === "SEAT" ? SEAT_DESCRIPTION : DESCRIPTIONS[h % DESCRIPTIONS.length],
    openTime: "09:00",
    closeTime: "21:00",
    rules: RULES,
    equipments: EQUIPMENT.filter((e) => room.equipment.includes(e.id)).map((e) => ({
      id: e.id,
      name: e.label,
      pricePer30min: e.pricePer30min,
    })),
  };
}
