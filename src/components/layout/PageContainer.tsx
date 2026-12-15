import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type PageContainerProps = {
  children: ReactNode;
  /** 화면 상단 제목. 마이페이지 하위 화면 등에서 사용 */
  title?: string;
  description?: string;
  /** narrow: 폼·상세처럼 폭이 좁은 화면 (768px) */
  width?: "wide" | "narrow";
  className?: string;
};

/** 모든 페이지 본문을 감싸는 컨테이너. 좌우 여백과 최대 폭을 통일한다. */
export function PageContainer({
  children,
  title,
  description,
  width = "wide",
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-6 sm:px-6",
        width === "wide" ? "max-w-6xl" : "max-w-3xl",
        className,
      )}
    >
      {title && (
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{title}</h1>
          {description && <p className="text-sub mt-1 text-sm">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
}
