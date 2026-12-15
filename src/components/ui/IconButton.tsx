import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  /** 스크린리더용 이름. 아이콘만 있는 버튼이라 필수 */
  label: string;
};

export function IconButton({ icon, label, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "text-text hover:bg-surface inline-flex size-10 items-center justify-center rounded-full transition",
        className,
      )}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}
