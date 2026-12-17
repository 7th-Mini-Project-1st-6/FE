import type {
  Payment,
  Reservation,
  ReservationInput,
  ReservationListResponse,
  ReservationTab,
  ReservationUpdateInput,
  ReviewInput,
} from "../types";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

export async function fetchMyReservations(
  tab: ReservationTab,
  cursor: string | null,
): Promise<ReservationListResponse> {
  const params = new URLSearchParams({ status: tab });
  if (cursor) params.set("cursor", cursor);
  const res = await fetch(`/api/reservations/me?${params}`);
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function cancelReservation(id: string): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}/cancel`, {
    method: "PATCH",
  });
  if (!res.ok) throw await readError(res);
  return res.json();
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

/** 예약 등록. 실패하면 서버 메시지와 상태 코드를 담은 에러 */
export class ReservationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function createReservation(input: ReservationInput): Promise<Reservation> {
  const res = await fetch("/api/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return res.json();
}

export async function fetchReservation(id: string): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`);
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return res.json();
}

/** 예약 변경 (같은 회의실, 결제 금액이 같을 때만). 실패하면 서버 메시지를 담은 에러 */
export async function updateReservation(
  id: string,
  input: ReservationUpdateInput,
): Promise<Reservation> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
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
  });
  if (!res.ok) throw new ReservationError((await readError(res)).message, res.status);
  return res.json();
}

export async function fetchPayments(id: string): Promise<Payment[]> {
  const res = await fetch(`/api/reservations/${encodeURIComponent(id)}/payments`);
  if (!res.ok) throw await readError(res);
  return res.json();
}
