import { cn } from "@/lib/cn";
import { GRADE_LABEL, type MemberGrade } from "../types";

export function GradeBadge({ grade, className }: { grade: MemberGrade; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-xs font-semibold",
        grade === "PRO" ? "bg-accent text-on-accent" : "bg-accent-soft text-accent",
        className,
      )}
    >
      {GRADE_LABEL[grade]}
    </span>
  );
}
