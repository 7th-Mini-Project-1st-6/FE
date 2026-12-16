import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type EmptyStateProps = {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
};

/** 빈 결과, 에러, 준비 중 화면에 공통으로 쓰는 안내 블록 */
export function EmptyState({ icon = "search", title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <span className="bg-surface text-sub flex size-14 items-center justify-center rounded-full">
        <Icon name={icon} size={26} />
      </span>
      <p className="text-base font-semibold">{title}</p>
      {description && <p className="text-sub max-w-sm text-sm">{description}</p>}
      {action}
    </div>
  );
}
