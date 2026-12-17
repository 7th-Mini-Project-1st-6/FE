import "server-only";
import { randomUUID } from "crypto";
import { getMe } from "@/features/member/server/member-repository";
import { getCancelInfo } from "@/features/reservations/policy";
import {
  cancelMyReservation,
  createReservation,
  payReservation,
  getMyReservation,
  listMyReservations,
} from "@/features/reservations/server/reservation-repository";
import type { ReservationInput } from "@/features/reservations/types";
import { EQUIPMENT } from "@/features/rooms/constants";
import { bookableDateRange } from "@/features/rooms/lib/filters";
import { searchRooms } from "@/features/rooms/server/room-repository";
import { formatCredit } from "@/lib/credit";
import { addDays, addMinutes, formatLongDate, toDateString } from "@/lib/date";
import {
  BOOKING_RULES,
  CHECK_IN_GRACE_MINUTES,
  CLOSE_HOUR,
  NO_SHOW_LIMIT,
  OPEN_HOUR,
  PRO_DAYS,
  PRO_FEE,
  REFUND_RULES,
  NO_SHOW_RESET_HOURS,
  SUSPEND_HOURS,
} from "@/lib/policy";
import { mockRooms } from "@/mocks/rooms";
import type { ConfirmResult, PreparedAction } from "../types";

/**
 * AI 상담 목업 (서버 전용).
 * TODO(AI 담당): 실제로는 백엔드 /api/v1/ai/** (Gemini + 운영 정책 RAG)가 답한다.
 * 여기서는 키워드로 의도를 나눠 같은 이벤트 모양으로 답해, 화면을 백엔드 없이 만들고 시험한다.
 */

type Reply = {
  status: string;
  answer: string;
  action?: PreparedAction;
};

type Pending = {
  userId: string;
  conversationId: string;
  expiresAt: number;
} & (
  | { type: "CREATE_BOOKING"; input: ReservationInput }
  | { type: "CANCEL_BOOKING"; reservationId: string }
);

const store = globalThis as unknown as { __meetroomAiPending?: Map<string, Pending> };
const pending = (store.__meetroomAiPending ??= new Map());
const ACTION_TTL_MS = 5 * 60_000;

const LOGIN_REPLY: Reply = {
  status: "",
  answer: "로그인하면 내 예약을 조회하고 예약 · 취소도 할 수 있어요. 메뉴(☰)에서 로그인해 주세요.",
};

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const has = (text: string, ...words: string[]) => words.some((w) => text.includes(w));

/** "오늘 · 내일 · 모레 · 12월 18일 · 12/18" → YYYY-MM-DD */
function parseDate(text: string, now: Date): string | null {
  const today = toDateString(now);
  if (text.includes("모레")) return addDays(today, 2);
  if (text.includes("내일")) return addDays(today, 1);
  if (text.includes("오늘")) return today;
  const m = text.match(/(\d{1,2})\s*(?:월|\/)\s*(\d{1,2})\s*일?/);
  if (!m) return null;
  const year = now.getFullYear();
  const date = `${year}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  // 이미 지난 달이면 내년으로 본다 (12월에 "1월 3일")
  return date < today ? `${year + 1}${date.slice(4)}` : date;
}

/** "오후 2시 · 14시 · 2시 반 · 2시부터 4시" → { start, end } (끝이 없으면 1시간) */
function parseTime(text: string): { start: string; end: string } | null {
  const re = /(오전|오후)?\s*(\d{1,2})\s*시\s*(반|30분)?/g;
  const times: string[] = [];
  let pm = false;
  for (const m of text.matchAll(re)) {
    if (m[1] === "오후") pm = true;
    if (m[1] === "오전") pm = false;
    let hour = Number(m[2]);
    // "오후"가 없어도 1~8시는 오후로 본다 (운영 시간 9~21시)
    if ((pm || hour < OPEN_HOUR) && hour < 12) hour += 12;
    times.push(`${String(hour).padStart(2, "0")}:${m[3] ? "30" : "00"}`);
  }
  if (!times.length) return null;
  const start = times[0];
  const end = times[1] && times[1] > start ? times[1] : addMinutes(start, 60);
  return { start, end };
}

function parsePeople(text: string) {
  const m = text.match(/(\d{1,2})\s*(명|인)/);
  return m ? Number(m[1]) : null;
}

function findRoom(text: string) {
  const compact = text.replace(/\s+/g, "");
  return mockRooms.find((r) => compact.includes(r.name.replace(/\s+/g, ""))) ?? null;
}

function prepare(entry: Pending, action: Omit<PreparedAction, "confirmationToken">) {
  const token = randomUUID();
  pending.set(token, entry);
  return { ...action, confirmationToken: token };
}

/** 요금표 (운영 정책 v2.1, 30분당 크레딧) */
function answerPrices(): Reply {
  const kinds = new Map<string, number>();
  for (const r of mockRooms) kinds.set(r.name.replace(/\s+\S+$/, ""), r.pricePer30min);
  const rooms = [...kinds].map(([name, price]) => `• ${name} ${formatCredit(price)} / 30분`);
  const equipment = EQUIPMENT.map((e) => `• ${e.label} ${formatCredit(e.pricePer30min)} / 30분`);
  return {
    status: "운영 정책을 찾는 중",
    answer: [
      "요금표예요 (1크레딧 = 1원, 30분 단위로 계산해요).",
      ...rooms,
      "공용 장비 (회의실과 함께만, 예약 시간만큼 수량별로 더해요)",
      ...equipment,
      "Pro 회원은 Pro 기간 동안 1인 좌석이 무료이고, 회의실 · 장비는 같은 요금이에요. 별도 할인율은 없어요.",
    ].join("\n"),
  };
}

/** Pro 이용 규칙 (운영 정책 v2.1) */
function answerPro(): Reply {
  return {
    status: "운영 정책을 찾는 중",
    answer: [
      `Pro는 ${PRO_DAYS}일에 ${formatCredit(PRO_FEE)}이에요. 신청할 때 한 번에 빠져요.`,
      "• Pro 기간 동안 1인 좌석을 시간 제한 없이 무료로 쓸 수 있어요.",
      "• 회의실과 공용 장비는 Basic과 같은 요금이에요. 별도 할인율은 없어요.",
      `• 신청한 날을 1일 차로 ${PRO_DAYS}일째가 끝나면(다음 날 00:00) Basic으로 돌아가요. 자동 갱신은 없어요.`,
      "• 중간에 그만둬도 남은 기간 이용료는 돌려받을 수 없어요.",
    ].join("\n"),
  };
}

async function answerPolicy(text: string): Promise<Reply> {
  if (has(text, "노쇼", "정지", "체크인")) {
    return {
      status: "운영 정책을 찾는 중",
      answer: [
        `예약 시작 후 ${CHECK_IN_GRACE_MINUTES}분 안에 체크인하지 않으면 노쇼로 처리돼요.`,
        `예약 시작 시각부터 체크인할 수 있어요. 미리 체크인할 수는 없어요.`,
        `노쇼가 ${NO_SHOW_LIMIT}번 쌓이면 ${SUSPEND_HOURS}시간(7일) 동안 새 예약을 할 수 없어요. ${NO_SHOW_LIMIT}번이 되기 전에는 정지되지 않아요.`,
        `정지 중에도 이미 확정된 예약은 취소되지 않고 체크인할 수 있어요. 정지 중에 노쇼가 또 나면 정지가 ${SUSPEND_HOURS}시간 더 늘어나요.`,
        `노쇼 횟수는 정지가 풀리고 ${NO_SHOW_RESET_HOURS}시간(30일) 뒤에 초기화돼요.`,
        "노쇼 처리된 예약은 취소하거나 환불받을 수 없어요.",
      ].join("\n"),
    };
  }
  if (has(text, "환불", "돌려받", "취소 규정", "위약금")) {
    return {
      status: "운영 정책을 찾는 중",
      answer: `취소 · 환불 규정이에요.\n${REFUND_RULES.map((r) => `• ${r}`).join("\n")}\n\n취소는 마이페이지 › 예약 현황에서 할 수 있어요. "R로 시작하는 예약 번호 취소해 줘"라고 말해도 돼요.`,
    };
  }
  return {
    status: "운영 정책을 찾는 중",
    answer: `예약 규정이에요.\n${BOOKING_RULES.map((r) => `• ${r}`).join("\n")}`,
  };
}

async function answerMyReservations(): Promise<Reply> {
  const { items, total } = await listMyReservations("upcoming", null, 5);
  if (!total) {
    return { status: "내 예약을 조회하는 중", answer: "이용 예정인 예약이 없어요." };
  }
  const lines = items.map(
    (r) =>
      `• ${r.id} · ${r.room.name} (${r.room.floor}층) · ${formatLongDate(r.date)} ${r.start}~${r.end}${r.status === "PENDING_PAYMENT" ? " · 결제 대기" : ""}`,
  );
  const more =
    total > items.length ? `\n외 ${total - items.length}건은 예약 현황에서 볼 수 있어요.` : "";
  return {
    status: "내 예약을 조회하는 중",
    answer: `이용 예정인 예약이 ${total}건 있어요.\n${lines.join("\n")}${more}`,
  };
}

async function answerAvailability(text: string, now: Date): Promise<Reply> {
  const date = parseDate(text, now);
  const time = parseTime(text);
  const people = parsePeople(text);
  if (!date) {
    return {
      status: "빈 공간을 찾는 중",
      answer: '언제 쓰실지 알려 주세요. 예: "내일 오후 2시부터 4시, 4명"',
    };
  }
  const { min, max } = bookableDateRange(now);
  if (date < min || date > max) {
    return { status: "빈 공간을 찾는 중", answer: "오늘부터 14일 뒤까지만 예약할 수 있어요." };
  }
  const { items } = await searchRooms(
    { q: "", date, start: time?.start ?? null, end: time?.end ?? null, people },
    { cursor: null, size: 5 },
  );
  const when = `${formatLongDate(date)}${time ? ` ${time.start}~${time.end}` : ""}`;
  if (!items.length) {
    return {
      status: "빈 공간을 찾는 중",
      answer: `${when}에 비어 있는 공간이 없어요. 다른 시간을 알려 주세요.`,
    };
  }
  const lines = items.map(
    (r) =>
      `• ${r.name} (${r.floor}층) · 최대 ${r.capacity}명 · ${formatCredit(r.pricePer30min)} / 30분`,
  );
  return {
    status: "빈 공간을 찾는 중",
    answer: `${when}에 예약할 수 있는 공간이에요.\n${lines.join("\n")}\n\n"6인실 A 예약해 줘"처럼 말하면 예약을 도와드릴게요.`,
  };
}

async function answerCreate(
  text: string,
  now: Date,
  userId: string,
  creditBalance: number,
  grade: string,
  conversationId: string,
): Promise<Reply> {
  const status = "예약을 준비하는 중";
  const room = findRoom(text);
  const date = parseDate(text, now);
  const time = parseTime(text);
  if (!room || !date || !time) {
    const missing = [!room && "공간 이름", !date && "날짜", !time && "시간"].filter(Boolean);
    return {
      status,
      answer: `예약하려면 ${missing.join(", ")}을 알려 주세요. 예: "6인실 A 내일 오후 2시부터 4시 예약해 줘"`,
    };
  }
  if (time.start < `${String(OPEN_HOUR).padStart(2, "0")}:00` || time.end > `${CLOSE_HOUR}:00`) {
    return { status, answer: `운영 시간(${OPEN_HOUR}:00~${CLOSE_HOUR}:00) 안에서 골라 주세요.` };
  }
  const people = Math.min(parsePeople(text) ?? 1, room.capacity);
  const slots = (toMinutes(time.end) - toMinutes(time.start)) / 30;
  // Pro 기간에는 1인 좌석이 무료 (회의실 · 장비는 같은 요금)
  const proFree = room.type === "SEAT" && grade === "PRO";
  const price = proFree ? 0 : room.pricePer30min * slots;
  if (price > 0 && creditBalance < price) {
    return {
      status,
      answer: `크레딧이 부족해 예약할 수 없어요. 필요한 크레딧은 ${formatCredit(price)}, 보유 크레딧은 ${formatCredit(creditBalance)}이에요.`,
    };
  }
  const input: ReservationInput = {
    roomId: room.id,
    date,
    start: time.start,
    end: time.end,
    people,
    equipments: [],
  };
  const action = prepare(
    {
      type: "CREATE_BOOKING",
      input,
      userId,
      conversationId,
      expiresAt: Date.now() + ACTION_TTL_MS,
    },
    {
      actionType: "CREATE_BOOKING",
      summary: `${room.name} (${room.floor}층) · ${formatLongDate(date)} ${time.start}~${time.end} · ${people}명 · ${formatCredit(price)}`,
      instruction: proFree
        ? "내용이 맞으면 [예약 확정]을 눌러 주세요. Pro 기간이라 1인 좌석은 무료예요."
        : `내용이 맞으면 [예약 확정]을 눌러 주세요. 보유 크레딧 ${formatCredit(creditBalance)}에서 ${formatCredit(price)}이 결제돼요.`,
    },
  );
  return {
    status,
    answer: "아래 내용으로 예약할까요? 장비 대여는 공간 상세 화면에서 함께 신청할 수 있어요.",
    action,
  };
}

async function answerCancel(text: string, userId: string, conversationId: string): Promise<Reply> {
  const status = "취소를 준비하는 중";
  const id = text.match(/R\d{8}-\d+/i)?.[0].toUpperCase();
  if (!id) {
    return {
      status,
      answer: '취소할 예약 번호를 알려 주세요. "내 예약 보여 줘"로 번호를 확인할 수 있어요.',
    };
  }
  const r = await getMyReservation(id);
  if (!r) return { status, answer: `${id} 예약을 찾을 수 없어요.` };
  const info = getCancelInfo(r);
  if (!info.cancellable) return { status, answer: info.reason };
  const action = prepare(
    {
      type: "CANCEL_BOOKING",
      reservationId: id,
      userId,
      conversationId,
      expiresAt: Date.now() + ACTION_TTL_MS,
    },
    {
      actionType: "CANCEL_BOOKING",
      summary: `${r.id} · ${r.room.name} · ${formatLongDate(r.date)} ${r.start}~${r.end} · ${info.paid ? `돌려받을 크레딧 ${info.refund.toLocaleString()}` : "결제 전"}`,
      instruction: !info.paid
        ? "아직 결제하지 않은 예약이라 빠지는 크레딧이 없어요. 취소하려면 [취소 확정]을 눌러 주세요."
        : info.fullRefund
          ? "지금 취소하면 결제한 크레딧을 모두 돌려받아요. 취소하려면 [취소 확정]을 눌러 주세요."
          : "반환 기한(시작 24시간 전)이 지나 크레딧을 돌려받을 수 없어요. 그래도 취소하려면 [취소 확정]을 눌러 주세요.",
    },
  );
  return { status, answer: "아래 예약을 취소할까요?", action };
}

/** 메시지 하나에 대한 답. 로그인이 필요한 질문은 로그인 안내로 답한다 */
export async function reply(
  conversationId: string,
  message: string,
  now = new Date(),
): Promise<Reply> {
  const text = message.trim();
  const me = await getMe();

  if (has(text, "변경", "바꿔", "바꾸고", "옮겨", "옮기고")) {
    return {
      status: "",
      answer:
        "예약 변경은 마이페이지 › 예약 현황에서 [예약 변경]을 눌러 할 수 있어요.\n• 같은 공간 안에서 날짜 · 시간 · 인원 · 장비를 바꿀 수 있어요.\n• 지금 예약과 바꿀 예약 모두 시작까지 24시간 이상 남아야 해요.\n• 요금이 달라지는 변경은 할 수 없어요. 취소한 뒤 다시 예약해 주세요.\n• 바꿔도 크레딧을 모두 돌려받는 취소 기한은 처음 예약 시각의 24시간 전으로 그대로예요.",
    };
  }
  if (has(text, "크레딧", "잔액", "결제")) {
    const how =
      "회의실 · 장비 요금은 크레딧으로 결제해요 (1크레딧 = 1원). 예약을 만들면 결제 대기가 되고, 크레딧으로 결제해야 확정돼요. 시작 24시간 이상 전에 취소하면 결제한 크레딧을 모두 돌려받아요.";
    return {
      status: me ? "내 크레딧을 확인하는 중" : "운영 정책을 찾는 중",
      answer:
        me && typeof me.creditBalance === "number"
          ? `지금 보유 크레딧은 ${formatCredit(me.creditBalance)}이에요.\n${how}`
          : how,
    };
  }
  if (has(text, "취소해", "취소 해", "취소할래", "취소하고 싶")) {
    return me ? answerCancel(text, me.id, conversationId) : LOGIN_REPLY;
  }
  if (has(text, "예약해", "예약 해", "예약할래", "잡아 줘", "잡아줘")) {
    return me
      ? answerCreate(text, now, me.id, me.creditBalance ?? 0, me.grade, conversationId)
      : LOGIN_REPLY;
  }
  if (has(text, "내 예약", "예약 내역", "예약 목록", "예약 현황")) {
    return me ? answerMyReservations() : LOGIN_REPLY;
  }
  if (has(text, "빈 ", "비어", "예약 가능", "남은", "자리")) {
    return answerAvailability(text, now);
  }
  if (has(text, "환불", "돌려받")) return answerPolicy(text);
  if (has(text, "요금", "가격", "요금표")) return answerPrices();
  if (has(text, "Pro", "pro", "프로", "입주 회원")) return answerPro();
  if (
    has(
      text,
      "환불",
      "취소",
      "노쇼",
      "정지",
      "체크인",
      "규정",
      "정책",
      "운영 시간",
      "몇 시간",
      "장비",
    )
  ) {
    return answerPolicy(text);
  }
  if (has(text, "안녕", "hi", "hello")) {
    return { status: "", answer: "안녕하세요! 예약 규정, 내 예약, 빈 공간을 물어보세요." };
  }
  return {
    status: "",
    answer:
      "아직 그 질문에는 답하기 어려워요. 이런 걸 물어볼 수 있어요.\n• 예약 · 취소 · 환불 규정\n• 내 예약 보여 줘\n• 내일 오후 2시에 빈 회의실 있어?\n• 6인실 A 내일 2시 예약해 줘\n• 요금표 알려 줘",
  };
}

/** 확인 카드의 [확정]. 토큰은 한 번만 쓸 수 있고 5분 뒤 만료된다 */
export async function confirmAction(token: string, conversationId: string): Promise<ConfirmResult> {
  const entry = pending.get(token);
  pending.delete(token);
  const me = await getMe();
  if (!entry || entry.expiresAt < Date.now()) {
    return {
      success: false,
      errorCode: "ACTION_EXPIRED",
      message: "확인 시간이 지났어요. 다시 요청해 주세요.",
    };
  }
  if (!me || me.id !== entry.userId || entry.conversationId !== conversationId) {
    return { success: false, errorCode: "FORBIDDEN", message: "이 요청을 확정할 수 없어요." };
  }
  if (entry.type === "CREATE_BOOKING") {
    // 화면과 같은 흐름: 예약을 만들고(결제 대기) 바로 크레딧으로 결제해 확정한다
    const created = await createReservation(entry.input);
    if (!created.ok)
      return { success: false, errorCode: "RESERVATION_FAILED", message: created.message };
    const id = created.reservation.id;
    if (created.reservation.status === "PENDING_PAYMENT") {
      const paid = await payReservation(id);
      if (!paid.ok) {
        return {
          success: false,
          errorCode: "PAYMENT_FAILED",
          message: `${paid.message} 예약 ${id}은 결제 대기로 남아 있어요. 예약 현황에서 결제할 수 있어요.`,
        };
      }
    }
    const after = (await getMe())?.creditBalance;
    return {
      success: true,
      reservationId: id,
      message: `예약이 확정됐어요. 예약 번호는 ${id}예요.${typeof after === "number" ? ` 남은 크레딧은 ${formatCredit(after)}이에요.` : ""}`,
    };
  }
  const result = await cancelMyReservation(entry.reservationId);
  if (!result) return { success: false, errorCode: "NOT_FOUND", message: "예약을 찾을 수 없어요." };
  if (!result.ok) return { success: false, errorCode: "CANCEL_FAILED", message: result.message };
  const refund = result.reservation.refundAmount ?? 0;
  return {
    success: true,
    reservationId: result.reservation.id,
    message: `${result.reservation.id} 예약을 취소했어요.${refund ? ` ${formatCredit(refund)}을 돌려받았어요.` : ""}`,
  };
}

/** 대화 새로 시작: 그 대화에서 기다리던 확인도 버린다 */
export function clearConversation(conversationId: string) {
  for (const [token, entry] of pending) {
    if (entry.conversationId === conversationId) pending.delete(token);
  }
}
