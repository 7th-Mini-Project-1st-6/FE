"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import type { RoomDetail } from "../../types";
import { RoomChatTab } from "./RoomChatTab";
import { RoomInfoTab } from "./RoomInfoTab";
import { RoomReviewsTab } from "./RoomReviewsTab";

const TABS = [
  { id: "info", label: "장소 안내" },
  { id: "reviews", label: "이용 후기" },
  { id: "chat", label: "AI 문의" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function isTabId(value: string | null): value is TabId {
  return TABS.some((t) => t.id === value);
}

/** 장소 안내 / 이용 후기 / AI 문의 탭. 선택한 탭은 ?tab= 으로 URL에 남는다 */
export function RoomTabs({ room }: { room: RoomDetail }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const active: TabId = isTabId(tabParam) ? tabParam : "info";

  function select(tab: TabId) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "info") params.delete("tab");
    else params.set("tab", tab);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="공간 정보"
        className="border-border bg-bg sticky top-16 z-10 flex border-b"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`room-tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`room-panel-${tab.id}`}
            onClick={() => select(tab.id)}
            className={cn(
              "-mb-px flex-1 border-b-2 py-3.5 text-sm font-semibold transition sm:flex-none sm:px-6",
              active === tab.id
                ? "border-accent text-text"
                : "text-sub hover:text-text border-transparent",
            )}
          >
            {tab.label}
            {tab.id === "reviews" && (
              <span className="text-sub ml-1 font-normal">{room.reviewCount}</span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`room-panel-${active}`} aria-labelledby={`room-tab-${active}`}>
        {active === "info" && <RoomInfoTab room={room} />}
        {active === "reviews" && <RoomReviewsTab roomId={room.id} />}
        {active === "chat" && <RoomChatTab roomId={room.id} />}
      </div>
    </div>
  );
}
