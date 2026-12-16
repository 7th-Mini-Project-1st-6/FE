"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";

/**
 * 헤더 가운데 검색창. 입력 중에는 조회하지 않고 제출할 때만 `/?q=`로 이동한다.
 * 메인에서 검색하면 지금 걸린 필터는 그대로 두고 검색어만 바꾼다.
 */
export function HeaderSearch({ className }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQ = searchParams.get("q") ?? "";
  const [value, setValue] = useState(currentQ);
  const [syncedQ, setSyncedQ] = useState(currentQ);

  // 뒤로가기 등으로 URL의 검색어가 바뀌면 입력값도 맞춘다
  if (syncedQ !== currentQ) {
    setSyncedQ(currentQ);
    setValue(currentQ);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(pathname === "/" ? searchParams.toString() : "");
    const q = value.trim();
    if (q) params.set("q", q);
    else params.delete("q");
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={cn("relative", className)}>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="지역, 지점, 회의실 이름으로 찾아보세요"
        aria-label="회의실 검색"
        className="border-border bg-surface placeholder:text-sub focus:border-accent focus:bg-bg h-11 w-full rounded-full border pr-12 pl-5 text-sm outline-none"
      />
      <button
        type="submit"
        aria-label="검색"
        className="bg-accent text-on-accent absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-full"
      >
        <Icon name="search" size={16} />
      </button>
    </form>
  );
}
