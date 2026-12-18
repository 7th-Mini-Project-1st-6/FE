import type {
  Payment,
  Reservation,
  ReservationInput,
  ReservationListResponse,
  ReservationTab,
  ReservationUpdateInput,
} from "../types";

import { withAuthHeaders } from "@/features/member/api/me";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

type BackendReservation = {
  id: number | string;
  memberId?: number | string;
  roomId?: number | string;
  roomName?: string;
  roomType?: "SEAT" | "MEETING_ROOM" | "ROOM" | string;
  floor?: number;
  title?: string;
  attendeeCount?: number;
  startAt?: string;
  endAt?: string;
  date?: string;
  start?: string;
  end?: string;
  status: string;
  planAtBooking?: "BASIC" | "PRO";
  totalAmount?: number;
  totalPrice?: number;
  paidAt?: string | null;
  cancelledAt?: string | null;
  equipments?: Reservation["equipments"];
  room?: {
    id?: number | string;
    name?: string;
    floor?: number;
    address?: string;
    branchName?: string;
  };
};

function mapStatusToTab(status: string): ReservationTab {
  if (status === "CANCELLED" || status === "CANCELED") return "canceled";
  if (status === "COMPLETED" || status === "NO_SHOW") return "past";
  return "upcoming";
}

type RawEquipmentItem = {
  id?: number | string;
  equipmentId?: number | string;
  name?: string;
  equipmentName?: string;
  quantity?: number;
  count?: number;
};

function normalizeEquipments(rawEquipments: unknown): Reservation["equipments"] {
  if (!Array.isArray(rawEquipments)) return [];
  return rawEquipments
    .map((item) => {
      const e = (item ?? {}) as RawEquipmentItem;
      const id = String(e.id ?? e.equipmentId ?? "");
      const quantity = Number(e.quantity ?? e.count ?? 0);
      const name = e.name ?? e.equipmentName ?? (id ? `장비 #${id}` : "대여 장비");
      return {
        id: id as Reservation["equipments"][number]["id"],
        name,
        quantity,
      };
    })
    .filter((e) => e.quantity > 0);
}

function normalizeReservation(item: BackendReservation): Reservation {
  const startDate = item.startAt ? new Date(item.startAt) : null;
  const endDate = item.endAt ? new Date(item.endAt) : null;
  const pad = (n: number) => String(n).padStart(2, "0");

  const dateStr =
    item.date ??
    (startDate && !Number.isNaN(startDate.getTime())
      ? `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`
      : "");
  const startStr =
    item.start ??
    (startDate && !Number.isNaN(startDate.getTime())
      ? `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`
      : "");
  const endStr =
    item.end ??
    (endDate && !Number.isNaN(endDate.getTime())
      ? `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`
      : "");

  const roomId = String(item.room?.id ?? item.roomId ?? "");
  const roomName = item.room?.name ?? item.roomName ?? item.title ?? (roomId ? `회의실 #${roomId}` : "예약 공간");
  const roomFloor = item.room?.floor ?? item.floor ?? 1;
  const amount = item.totalPrice ?? item.totalAmount ?? 0;

  return {
    id: String(item.id),
    room: {
      id: roomId,
      name: roomName,
      branchName:
        item.room?.branchName ?? (item.roomType === "SEAT" ? "공용 좌석" : "회의실"),
      floor: roomFloor,
      address: item.room?.address ?? "",
    },
    date: dateStr,
    start: startStr,
    end: endStr,
    people: item.attendeeCount ?? 1,
    equipments: normalizeEquipments((item as { equipments?: unknown }).equipments),
    totalPrice: amount,
    totalAmount:
      item.totalAmount ??
      (item as { totalPrice?: number }).totalPrice ??
      0,
    paidAt: item.paidAt ?? null,
    status: item.status === "CANCELLED" ? "CANCELED" : item.status,
    canceledAt: item.cancelledAt ?? null,
    refundAmount: null,
    reviewed: false,
  } as unknown as Reservation;
}

export async function fetchMyReservations(
  tab: ReservationTab,
  cursor: string | null,
): Promise<ReservationListResponse> {
  const res = await fetch("/api/reservations", { cache: "no-store", headers: withAuthHeaders() });
  if (!res.ok) throw await readError(res);

  const data = await res.json();
  const rawList: BackendReservation[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : [];

  const filtered = rawList
    .filter((item) => mapStatusToTab(item.status) === tab)
    .map(normalizeReservation);

  return {
    items: filtered,
    nextCursor: null,
    total: filtered.length,
  } as ReservationListResponse;
}

function toIsoDateTime(date: string, time: string): string {
  // "YYYY-MM-DD", "HH:mm" -> 로컬 기준 ISO 문자열 또는 백엔드 포맷에 맞게 변환
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return `${date}T${time}:00`;
  return new Date(y, m - 1, d, hh, mm, 0).toISOString();
}

/**
 * 예약 등록 (백엔드 POST /api/reservations).
 * 화면 입력(날짜 · 시작 · 끝 · 인원)을 백엔드 모양(startAt · endAt · attendeeCount)으로 바꿔 보낸다.
 * TODO: 장비는 백엔드 장비 id(숫자)를 알아야 보낼 수 있어 아직 보내지 않는다
 */
export async function createReservation(input: {
  roomId: number | string;
  title?: string;
  date?: string;
  start?: string;
  end?: string;
  people?: number;
  attendeeCount?: number;
  startAt?: string;
  endAt?: string;
  equipments?: Array<{ equipmentId: string | number; quantity: number }>;
}): Promise<Reservation> {
  const startAt =
    input.startAt ??
    (input.date && input.start ? toIsoDateTime(input.date, input.start) : undefined);
  const endAt =
    input.endAt ??
    (input.date && input.end ? toIsoDateTime(input.date, input.end) : undefined);
  const attendeeCount = input.attendeeCount ?? input.people ?? 1;
  const equipments = (input.equipments ?? [])
    .filter((e) => e.quantity > 0)
    .map((e) => ({
      equipmentId: Number.isNaN(Number(e.equipmentId)) ? e.equipmentId : Number(e.equipmentId),
      quantity: e.quantity,
    }));

  const res = await fetch("/api/reservations", {
    method: "POST",
    headers: withAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      roomId: Number(input.roomId),
      title: input.title ?? "회의실 예약",
      attendeeCount,
      startAt,
      endAt,
      equipments,
    }),
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return normalizeReservation(await res.json());
}

/** 예약 취소 (백엔드 DELETE /api/reservations/{id}). 성공하면 204, 본문 없음 */
export async function cancelReservation(id: string): Promise<void> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw await readError(res);
}

/** 예약 등록. 실패하면 서버 메시지와 상태 코드를 담은 에러 */
export class ReservationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/*
export async function createReservation(input: ReservationInput): Promise<Reservation> {
  const res = await fetch("/api/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return res.json();
}*/

export async function fetchReservation(id: string): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return normalizeReservation(await res.json());
}

/** 예약 변경 (같은 회의실, 결제 금액이 같을 때만). 실패하면 서버 메시지를 담은 에러 */
export async function updateReservation(
  id: string,
  input: ReservationUpdateInput,
): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: withAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return res.json();
}

/** 결제 대기 예약을 크레딧으로 결제한다. 크레딧이 모자라면 409 에러 */
/** 크레딧 결제. 응답은 결제 기록이라, 확정된 예약은 fetchReservation 으로 다시 불러온다 */
export async function payReservation(id: string): Promise<Payment> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}/payment`, {
    method: "POST",
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return res.json();
}

export async function fetchPayments(id: string): Promise<Payment[]> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}/payments`, {
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}
