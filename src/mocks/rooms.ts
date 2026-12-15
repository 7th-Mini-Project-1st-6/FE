import { EQUIPMENT, REGION_GROUPS, type EquipmentId } from "@/features/rooms/constants";
import type { RoomSummary } from "@/features/rooms/types";
import { seededRandom } from "@/lib/random";

const BRANCH_SUFFIX = ["역점", "센터점", "2호점", "타워점"];
const ROOM_NAMES = ["포커스룸", "미팅룸", "브레인스토밍룸", "보드룸", "세미나룸", "라운지룸"];
const ROOM_LETTERS = ["A", "B", "C", "D", "E"];

function pickBranchName(areaLabel: string, index: number) {
  const base = areaLabel.split("/")[index % areaLabel.split("/").length];
  return `${base}${BRANCH_SUFFIX[index % BRANCH_SUFFIX.length]}`;
}

/** 지역마다 지점 1~3개, 지점마다 회의실 2~4개를 만든다 (항상 같은 결과) */
function generateRooms(): RoomSummary[] {
  const rand = seededRandom(20261215);
  const rooms: RoomSummary[] = [];

  for (const group of REGION_GROUPS) {
    for (const area of group.areas) {
      const branchCount = 1 + Math.floor(rand() * 3);
      for (let b = 0; b < branchCount; b++) {
        const branchName = pickBranchName(area.label, b);
        const roomCount = 2 + Math.floor(rand() * 3);
        for (let r = 0; r < roomCount; r++) {
          const capacity = [4, 6, 8, 10, 12, 20][Math.floor(rand() * 6)];
          const creditPerHour = Math.round((capacity * 12 + rand() * 40) / 10) * 10;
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
            creditPerHour,
            creditPerMonth: creditPerHour * 120,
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

export const mockRooms: RoomSummary[] = generateRooms();
