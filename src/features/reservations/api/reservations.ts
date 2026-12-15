import type { Reservation, ReservationListResponse, ReservationTab, ReviewInput } from "../types";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

export async function fetchMyReservations(
  tab: ReservationTab,
  cursor: string | null,
): Promise<ReservationListResponse> {
  const params = new URLSearchParams({ tab });
  if (cursor) params.set("cursor", cursor);
  const res = await fetch(`/api/me/reservations?${params}`);
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function cancelReservation(id: string): Promise<Reservation> {
  const res = await fetch(`/api/me/reservations/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function submitReview(id: string, input: ReviewInput): Promise<Reservation> {
  const res = await fetch(`/api/me/reservations/${encodeURIComponent(id)}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}
