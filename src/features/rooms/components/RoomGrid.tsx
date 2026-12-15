import type { ReactNode } from "react";

/** 회의실 카드 그리드. 모바일 1열 → 태블릿 2열 → 데스크톱 3~4열 */
export function RoomGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {children}
    </div>
  );
}
