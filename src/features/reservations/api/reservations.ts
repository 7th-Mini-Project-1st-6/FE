import type { Reservation, ReservationListResponse, ReservationTab, ReviewInput } from "../types";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

type BackendReservation = {
  id: number | string;
  memberId?: number | string;
  roomId: number | string;
  roomName?: string;
  roomType?: "SEAT" | "MEETING_ROOM";
  title?: string;
  attendeeCount?: number;
  startAt: string;
  endAt: string;
  status: string;
  planAtBooking?: "BASIC" | "PRO";
  totalAmount?: number;
  cancelledAt?: string | null;
};

function mapStatusToTab(status: string): ReservationTab {
  if (status === "CANCELLED" || status === "CANCELED") return "canceled";
  if (status === "COMPLETED" || status === "NO_SHOW") return "past";
  return "upcoming";
}

function normalizeReservation(item: BackendReservation): Reservation {
  const startDate = new Date(item.startAt);
  const endDate = new Date(item.endAt);
  const pad = (n: number) => String(n).padStart(2, "0");

  const dateStr = Number.isNaN(startDate.getTime())
    ? ""
    : `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`;
  const startStr = Number.isNaN(startDate.getTime())
    ? ""
    : `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`;
  const endStr = Number.isNaN(endDate.getTime())
    ? ""
    : `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;

  return {
    id: String(item.id),
    room: {
      id: String(item.roomId),
      name: item.roomName ?? item.title ?? `회의실 #${item.roomId}`,
      branchName: item.roomType === "SEAT" ? "공용 좌석" : "회의실",
      floor: 1,
      address: "",
    },
    date: dateStr,
    start: startStr,
    end: endStr,
    people: item.attendeeCount ?? 1,
    equipments: [],
    totalPrice: item.totalAmount ?? 0,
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
  const res = await fetch("/api/reservations", { cache: "no-store" });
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

export async function createReservation(input: {
  roomId: number | string;
  title?: string;
  attendeeCount: number;
  startAt: string;
  endAt: string;
}): Promise<Reservation> {
  const res = await fetch("/api/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      roomId: Number(input.roomId),
      title: input.title ?? "회의실 예약",
      attendeeCount: input.attendeeCount,
      startAt: input.startAt,
      endAt: input.endAt,
    }),
  });
  if (!res.ok) throw await readError(res);
  return normalizeReservation(await res.json());
}

export async function cancelReservation(id: string): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw await readError(res);
  const body = await res.json().catch(() => null);
  if (body && body.id !== undefined) {
    return normalizeReservation(body);
  }
  return { id, status: "CANCELED" } as unknown as Reservation;
}

export async function submitReview(id: string, input: ReviewInput): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}