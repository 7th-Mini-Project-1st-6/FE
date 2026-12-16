import { EQUIPMENT, REGION_GROUPS, type EquipmentId } from "@/features/rooms/constants";
import type { RoomDetail, RoomReview, RoomSummary } from "@/features/rooms/types";

/** 목업 회의실: API 목록 항목 + 빌릴 수 있는 장비 (상세 · 시간표 응답에서 쓴다) */
export type MockRoom = RoomSummary & { equipment: EquipmentId[] };
import { hashString, seededRandom } from "@/lib/random";

const BRANCH_SUFFIX = ["역점", "센터점", "2호점", "타워점"];
const ROOM_NAMES = ["포커스룸", "미팅룸", "브레인스토밍룸", "보드룸", "세미나룸", "라운지룸"];
const ROOM_LETTERS = ["A", "B", "C", "D", "E"];

function pickBranchName(areaLabel: string, index: number) {
  const base = areaLabel.split("/")[index % areaLabel.split("/").length];
  return `${base}${BRANCH_SUFFIX[index % BRANCH_SUFFIX.length]}`;
}

/** 지역마다 지점 1~3개, 지점마다 회의실 2~4개를 만든다 (항상 같은 결과) */
function generateRooms(): MockRoom[] {
  const rand = seededRandom(20261215);
  const rooms: MockRoom[] = [];

  for (const group of REGION_GROUPS) {
    for (const area of group.areas) {
      const branchCount = 1 + Math.floor(rand() * 3);
      for (let b = 0; b < branchCount; b++) {
        const branchName = pickBranchName(area.label, b);
        const roomCount = 2 + Math.floor(rand() * 3);
        for (let r = 0; r < roomCount; r++) {
          const capacity = [4, 6, 8, 10, 12, 20][Math.floor(rand() * 6)];
          const pricePerHour = Math.round((capacity * 2500 + rand() * 8000) / 1000) * 1000;
          const equipment = EQUIPMENT.filter(() => rand() < 0.55).map((e) => e.id as EquipmentId);
          rooms.push({
            id: `${area.id}-${b}-${r}`,
            name: `${ROOM_LETTERS[r]} ${ROOM_NAMES[Math.floor(rand() * ROOM_NAMES.length)]}`,
            branchName,
            regionId: group.id,
            areaId: area.id,
            areaLabel: `${group.label} · ${area.label}`,
            address: `${group.label} ${area.label.split("/")[0]} ${10 + Math.floor(rand() * 300)}`,
            floor: 2 + Math.floor(rand() * 15),
            capacity,
            pricePerHour,
            equipment,
            rating: Math.round((3.8 + rand() * 1.2) * 10) / 10,
            reviewCount: Math.floor(rand() * 180),
            imageUrl: null,
          });
        }
      }
    }
  }
  return rooms;
}

export const mockRooms: MockRoom[] = generateRooms();

/** API 목록 항목 모양으로 (목업 전용 필드를 뺀다) */
export function toRoomSummary(room: MockRoom): RoomSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { equipment, ...summary } = room;
  return summary;
}

const DESCRIPTIONS = [
  "역에서 가까워 외부 손님과 미팅하기 좋은 회의실이에요. 창이 넓어 낮에는 자연광이 잘 들어와요.",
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
  "역에서 가까워서 외부 미팅 장소로 좋았어요.",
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
