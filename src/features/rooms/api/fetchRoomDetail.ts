import { getBackendBaseUrl } from "@/lib/api-client";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/policy";
import type { EquipmentId } from "../constants";
import { mockRoomImage } from "../lib/room-image";
import type { RoomDetail, RoomEquipment, RoomType } from "../types";

/** 백엔드 GET /api/rooms/{id} 응답 */
type BackendRoom = {
  id: number;
  name: string;
  floor: number;
  roomType: string;
  capacity: number;
  pricePer30min: number;
  facilities?: string[];
  description?: string | null;
};

/** 백엔드 GET /api/equipment 응답 항목 */
type BackendEquipment = {
  id: number;
  name: string;
  pricePer30min: number;
};

/** 서버(페이지)에서는 백엔드 주소를 직접, 브라우저에서는 /api (rewrites → 8080)로 부른다 */
function apiUrl(path: string) {
  return typeof window === "undefined" ? `${getBackendBaseUrl()}${path}` : path;
}

const hhmm = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

function toRoomDetail(room: BackendRoom, equipments: BackendEquipment[]): RoomDetail {
  const type: RoomType = room.roomType === "SEAT" ? "SEAT" : "ROOM";
  return {
    id: String(room.id),
    name: room.name,
    type,
    floor: room.floor,
    capacity: room.capacity,
    pricePer30min: room.pricePer30min,
    // 백엔드에 사진 · 운영 시간 · 이용 수칙이 없어 목업 사진 · 운영 정책 값 · 빈 값으로 채운다
    imageUrl: mockRoomImage(type, room.capacity),
    images: [mockRoomImage(type, room.capacity)],
    description: room.description ?? "",
    openTime: hhmm(OPEN_HOUR),
    closeTime: hhmm(CLOSE_HOUR),
    rules: null,
    // 장비는 회의실 예약과 함께만 빌린다 (1인 좌석은 없음)
    equipments:
      type === "SEAT"
        ? []
        : equipments.map((e): RoomEquipment => ({
            // 백엔드 장비 id는 숫자라 문자열로 바꿔 쓴다
            id: String(e.id) as EquipmentId,
            name: e.name,
            pricePer30min: e.pricePer30min,
          })),
  };
}

/** 공간 상세 (백엔드 GET /api/rooms/{id} + 장비 목록 GET /api/equipment). 없는 공간이면 null */
export async function fetchRoomDetail(roomId: string): Promise<RoomDetail | null> {
  const [roomRes, equipmentRes] = await Promise.all([
    fetch(apiUrl(`/api/rooms/${encodeURIComponent(roomId)}`), { cache: "no-store" }),
    fetch(apiUrl("/api/equipment"), { cache: "no-store" }),
  ]);
  if (roomRes.status === 404 || roomRes.status === 400) return null;
  if (!roomRes.ok) throw new Error(`공간 정보를 불러오지 못했어요 (${roomRes.status})`);
  const room: BackendRoom = await roomRes.json();
  // 장비 목록을 못 불러와도 공간 상세는 보여 준다
  const equipments: BackendEquipment[] = equipmentRes.ok ? await equipmentRes.json() : [];
  return toRoomDetail(room, equipments);
}
