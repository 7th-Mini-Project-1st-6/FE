import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  icon?: IconName;
  /** 오른쪽에 ▾ 표시 (눌렀을 때 선택 창이 열리는 칩) */
  dropdown?: boolean;
};

/** 필터 칩, 선택 토글 칩에 공통으로 쓴다. */
export function Chip({
  selected,
  icon,
  dropdown,
  className,
  children,
  type = "button",
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={dropdown ? undefined : selected}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition",
        selected
          ? "border-accent bg-accent-soft text-accent font-semibold"
          : "border-border bg-bg text-text hover:bg-surface",
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
      {dropdown && <Icon name="chevronDown" size={14} />}
    </button>
  );
}
