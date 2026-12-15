/** 날짜는 모두 로컬 시간 기준 "YYYY-MM-DD" 문자열로 다룬다 */

export function toDateString(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseDate(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(value: string, days: number) {
  const d = parseDate(value);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

/** 시작일부터 n개월 이용할 때 마지막 날 (예: 12/15 + 1개월 → 1/14) */
export function monthlyEndDate(start: string, months: number) {
  const d = parseDate(start);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  d.setDate(d.getDate() - 1);
  return toDateString(d);
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026년 12월 20일 (일)" */
export function formatLongDate(value: string) {
  const d = parseDate(value);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

/** "HH:mm"에 분을 더한다 */
export function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** 달력에 실제로 있는 날짜인지 (예: 2026-02-31, 2026-13-01은 아님) */
export function isValidDateString(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateString(parseDate(value)) === value;
}

/** 이용 시간 표시: 0.5 → "30분", 1.5 → "1시간 30분" */
export function formatDuration(hours: number) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}분`;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}
