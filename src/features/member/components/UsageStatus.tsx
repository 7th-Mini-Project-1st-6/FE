import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/date";
import { CHECK_IN_GRACE_MINUTES } from "@/lib/policy";
import {
  isSuspended,
  NO_SHOW_LIMIT,
  NO_SHOW_RESET_HOURS,
  SUSPEND_HOURS,
  type CurrentUser,
} from "../types";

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
          {formatDateTime(new Date(user.suspendedUntil!))}까지 신규 예약이 제한돼요
        </p>
        <p className="text-sub mt-1 text-sm leading-6">
          노쇼가 {NO_SHOW_LIMIT}회 쌓여 {SUSPEND_HOURS}시간 동안 새로 예약할 수 없어요. 이미 확정된
          예약은 취소되지 않고 그대로 체크인할 수 있어요. 정지 중에 노쇼가 또 나면 정지가{" "}
          {SUSPEND_HOURS}시간 더 늘어나요. 노쇼 횟수는 정지가 풀리고 {NO_SHOW_RESET_HOURS}시간 뒤에
          초기화돼요.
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
        {NO_SHOW_LIMIT}회가 되면 {SUSPEND_HOURS}시간 동안 신규 예약이 제한돼요.
      </p>
    </div>
  );
}
