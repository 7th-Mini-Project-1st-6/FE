import { cn } from "@/lib/cn";
import type { ReservationStatus } from "../types";

const STATUS: Record<ReservationStatus | "IN_USE", { label: string; className: string }> = {
  PENDING_PAYMENT: { label: "결제 대기", className: "border-accent text-accent border" },
  CONFIRMED: { label: "예약 확정", className: "bg-accent-soft text-accent" },
  IN_USE: { label: "이용 중", className: "bg-accent text-on-accent" },
  COMPLETED: { label: "이용 완료", className: "bg-surface text-sub" },
  NO_SHOW: { label: "노쇼", className: "bg-surface text-danger" },
  CANCELED: { label: "취소됨", className: "bg-surface text-sub" },
};

export function ReservationStatusBadge({ status }: { status: ReservationStatus | "IN_USE" }) {
  const s = STATUS[status];
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", s.className)}>
      {s.label}
    </span>
  );
}
