import { cn } from "@/lib/cn";
import { CHECK_IN_GRACE_MINUTES } from "@/lib/policy";
import {
  isSuspended,
  NO_SHOW_LIMIT,
  NO_SHOW_RESET_MONTHS,
  SUSPEND_DAYS,
  type CurrentUser,
} from "../types";

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 누적 노쇼 횟수와 이용 정지 상태 */
export function UsageStatus({
  user,
}: {
  user: Pick<CurrentUser, "noShowCount" | "suspendedUntil">;
}) {
  const suspended = isSuspended(user);
  const count = Math.min(user.noShowCount, NO_SHOW_LIMIT);

  if (suspended) {
    return (
      <div className="bg-surface rounded-xl px-4 py-3">
        <p className="text-danger font-semibold">
          {formatDate(user.suspendedUntil!)}까지 신규 예약이 제한돼요
        </p>
        <p className="text-sub mt-1 text-sm leading-6">
          노쇼가 {NO_SHOW_LIMIT}회 쌓여 {SUSPEND_DAYS}일간 새로 예약할 수 없어요. 이미 확정된 예약은
          그대로 이용할 수 있고, 체크인하지 않으면 노쇼로 처리돼요. 노쇼 횟수는 정지가 풀리고{" "}
          {NO_SHOW_RESET_MONTHS}개월 뒤에 초기화돼요.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="font-semibold">
          노쇼 <span className="tabular-nums">{user.noShowCount}</span> / {NO_SHOW_LIMIT}회
        </span>
        <span className="flex gap-1" aria-hidden="true">
          {Array.from({ length: NO_SHOW_LIMIT }, (_, i) => (
            <span
              key={i}
              className={cn("size-2.5 rounded-full", i < count ? "bg-danger" : "bg-surface-strong")}
            />
          ))}
        </span>
      </div>
      <p className="text-sub mt-1 text-sm leading-6">
        예약 시작 후 {CHECK_IN_GRACE_MINUTES}분 안에 체크인하지 않으면 노쇼로 기록돼요.{" "}
        {NO_SHOW_LIMIT}회가 되면 {SUSPEND_DAYS}일간 신규 예약이 제한돼요.
      </p>
    </div>
  );
}
