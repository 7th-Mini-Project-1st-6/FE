"use client";

import { useState } from "react";
import { Chip, Icon } from "@/components/ui";
import { useRoomFilters } from "../hooks/useRoomFilters";
import { formatDateLabel, hasAnyFilter } from "../lib/filters";
import { DateTimeFilterModal } from "./DateTimeFilterModal";
import { PeopleFilterModal } from "./PeopleFilterModal";

type Panel = "datetime" | "people" | null;

/** 헤더 아래 필터 칩 줄: 날짜·시간 / 인원 */
export function FilterBar() {
  const { filters, setFilters, resetFilters } = useRoomFilters();
  const [panel, setPanel] = useState<Panel>(null);
  const close = () => setPanel(null);

  const dateLabel = filters.date
    ? `${formatDateLabel(filters.date)}${filters.start ? ` ${filters.start}~${filters.end}` : ""}`
    : "날짜 · 시간";
  const peopleLabel = filters.people ? `${filters.people}명 이상` : "인원";
  const anyFilter = hasAnyFilter({ ...filters, q: "" });

  return (
    <div className="border-border bg-bg sticky top-16 z-20 border-b">
      <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 [&::-webkit-scrollbar]:hidden">
        <Chip
          icon="calendar"
          dropdown
          selected={!!filters.date}
          onClick={() => setPanel("datetime")}
        >
          {dateLabel}
        </Chip>
        <Chip icon="users" dropdown selected={!!filters.people} onClick={() => setPanel("people")}>
          {peopleLabel}
        </Chip>
        {anyFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-sub hover:text-text inline-flex shrink-0 items-center gap-1 px-2 text-sm"
          >
            <Icon name="refresh" size={14} />
            초기화
          </button>
        )}
      </div>

      {panel === "datetime" && (
        <DateTimeFilterModal
          initial={{ date: filters.date, start: filters.start, end: filters.end }}
          onClose={close}
          onApply={(value) => {
            setFilters(value);
            close();
          }}
        />
      )}
      {panel === "people" && (
        <PeopleFilterModal
          initial={filters.people}
          onClose={close}
          onApply={(people) => {
            setFilters({ people });
            close();
          }}
        />
      )}
    </div>
  );
}
