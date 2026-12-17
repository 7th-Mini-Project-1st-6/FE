import { EQUIPMENT, type EquipmentId } from "@/features/rooms/constants";
import type { RoomDetail, RoomReview, RoomSummary } from "@/features/rooms/types";
import { hashString, seededRandom } from "@/lib/random";

/** 목업 회의실: API 목록 항목 + 빌릴 수 있는 장비 (상세 · 시간표 응답에서 쓴다) */
export type MockRoom = RoomSummary & { equipment: EquipmentId[] };

/** 공유오피스 한 곳의 층별 공간 (id는 백엔드처럼 숫자 문자열) */
const ROOM_PLAN: Array<{ name: string; floor: number; capacity: number; pricePerHour: number }> = [
  { name: "포커스룸 A", floor: 3, capacity: 2, pricePerHour: 6000 },
  { name: "포커스룸 B", floor: 3, capacity: 2, pricePerHour: 6000 },
  { name: "미팅룸 301", floor: 3, capacity: 4, pricePerHour: 11000 },
  { name: "미팅룸 302", floor: 3, capacity: 4, pricePerHour: 11000 },
  { name: "미팅룸 401", floor: 4, capacity: 6, pricePerHour: 16000 },
  { name: "미팅룸 402", floor: 4, capacity: 6, pricePerHour: 16000 },
  { name: "브레인스토밍룸", floor: 4, capacity: 8, pricePerHour: 22000 },
  { name: "화상회의룸", floor: 5, capacity: 4, pricePerHour: 12000 },
  { name: "라운지룸", floor: 5, capacity: 8, pricePerHour: 20000 },
  { name: "보드룸", floor: 5, capacity: 10, pricePerHour: 30000 },
  { name: "세미나룸 S", floor: 6, capacity: 20, pricePerHour: 45000 },
  { name: "세미나룸 L", floor: 6, capacity: 30, pricePerHour: 60000 },
];

function generateRooms(): MockRoom[] {
  const rand = seededRandom(20261217);
  return ROOM_PLAN.map((plan, i) => ({
    id: String(i + 1),
    ...plan,
    equipment: EQUIPMENT.filter(() => rand() < 0.6).map((e) => e.id as EquipmentId),
    rating: Math.round((3.8 + rand() * 1.2) * 10) / 10,
    reviewCount: 3 + Math.floor(rand() * 60),
    imageUrl: null,
  }));
}

export const mockRooms: MockRoom[] = generateRooms();

/** API 목록 항목 모양으로 (목업 전용 필드를 뺀다) */
export function toRoomSummary(room: MockRoom): RoomSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { equipment, ...summary } = room;
  return summary;
}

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
    description: DESCRIPTIONS[h % DESCRIPTIONS.length],
    openTime: "09:00",
    closeTime: "21:00",
    rules: RULES,
    equipments: EQUIPMENT.filter((e) => room.equipment.includes(e.id)).map((e) => ({
      id: e.id,
      name: e.label,
      pricePerHour: e.pricePerHour,
    })),
  };
}

const REVIEW_NICKNAMES = ["회의왕", "브레인", "스프린트", "데일리", "킥오프", "리뷰어", "스탠드업"];
const REVIEW_CONTENTS = [
  "깨끗하고 조용해서 집중이 잘 됐어요. 모니터 연결도 바로 됐어요.",
  "외부 미팅 장소로 좋았어요. 안내가 친절했어요.",
  "화상회의 캠 화질이 괜찮았어요. 다음에도 이용할게요.",
  "테이블이 넓어서 여럿이 쓰기 좋았어요. 다만 에어컨이 조금 셌어요.",
  "체크인이 간단하고 안내가 잘 돼 있었어요.",
];

/** 후기 목업. 회의실 id로 항상 같은 후기를 만든다 */
export function mockRoomReviews(room: RoomSummary): RoomReview[] {
  const rand = seededRandom(hashString(room.id));
  return Array.from({ length: room.reviewCount }, (_, i) => {
    const day = 1 + Math.floor(rand() * 28);
    const month = 1 + Math.floor(rand() * 11);
    return {
      id: `${room.id}-review-${i}`,
      nickname: REVIEW_NICKNAMES[Math.floor(rand() * REVIEW_NICKNAMES.length)],
      rating: Math.max(1, Math.min(5, Math.round(room.rating + (rand() - 0.5) * 2))),
      content: REVIEW_CONTENTS[Math.floor(rand() * REVIEW_CONTENTS.length)],
      usedAt: `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    };
  }).sort((a, b) => b.usedAt.localeCompare(a.usedAt));
}
