import type { ReactNode } from "react";

/** 예약 선택 항목 한 칸: 제목 + 현재 선택값 + 입력 */
export function FormField({
  title,
  value,
  children,
}: {
  title: string;
  value?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-border border-t py-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold">{title}</h3>
        {value && <span className="text-accent text-sm font-semibold">{value}</span>}
      </div>
      {children}
    </section>
  );
}
