"use client";

import { useState } from "react";
import { Chip, Icon } from "@/components/ui";
import { EQUIPMENT_LABEL, findRegionLabel } from "../constants";
import { useRoomFilters } from "../hooks/useRoomFilters";
import { formatDateLabel, hasAnyFilter } from "../lib/filters";
import { DateTimeFilterModal } from "./DateTimeFilterModal";
import { EquipmentFilterModal } from "./EquipmentFilterModal";
import { PeopleFilterModal } from "./PeopleFilterModal";
import { RegionFilterModal } from "./RegionFilterModal";

type Panel = "region" | "datetime" | "people" | "equipment" | null;

function summarize(labels: string[], fallback: string) {
  if (labels.length === 0) return fallback;
  return labels.length === 1 ? labels[0] : `${labels[0]} 외 ${labels.length - 1}`;
}

/** 헤더 아래 필터 칩 줄: 지역 / 날짜·시간 / 인원 / 필수 장비 */
export function FilterBar() {
  const { filters, setFilters, resetFilters } = useRoomFilters();
  const [panel, setPanel] = useState<Panel>(null);
  const close = () => setPanel(null);

  const regionLabel = summarize(
    filters.regions.map((id) => findRegionLabel(id) ?? id),
    "지역",
  );
  const dateLabel = filters.date
    ? `${formatDateLabel(filters.date)}${filters.start ? ` ${filters.start}~${filters.end}` : ""}`
    : "날짜 · 시간";
  const peopleLabel = filters.people ? `${filters.people}명 이상` : "인원";
  const equipmentLabel = summarize(
    filters.equipment.map((id) => EQUIPMENT_LABEL[id]),
    "필수 장비",
  );
  const anyFilter = hasAnyFilter({ ...filters, q: "" });

  return (
    <div className="border-border bg-bg sticky top-16 z-20 border-b">
      <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 [&::-webkit-scrollbar]:hidden">
        <Chip
          icon="pin"
          dropdown
          selected={filters.regions.length > 0}
          onClick={() => setPanel("region")}
        >
          {regionLabel}
        </Chip>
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
        <Chip
          icon="device"
          dropdown
          selected={filters.equipment.length > 0}
          onClick={() => setPanel("equipment")}
        >
          {equipmentLabel}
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

      {panel === "region" && (
        <RegionFilterModal
          initial={filters.regions}
          onClose={close}
          onApply={(regions) => {
            setFilters({ regions });
            close();
          }}
        />
      )}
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
      {panel === "equipment" && (
        <EquipmentFilterModal
          initial={filters.equipment}
          onClose={close}
          onApply={(equipment) => {
            setFilters({ equipment });
            close();
          }}
        />
      )}
    </div>
  );
}
