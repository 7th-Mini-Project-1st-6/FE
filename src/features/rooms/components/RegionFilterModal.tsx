"use client";

import { useState } from "react";
import { Chip, Icon, Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import { findRegionLabel, REGION_GROUPS } from "../constants";
import { FilterModalFooter } from "./FilterModalFooter";

type Props = {
  initial: string[];
  onApply: (regions: string[]) => void;
  onClose: () => void;
};

const MAX_SELECT = 5;

/**
 * 지역 선택. 왼쪽에서 시/도를 고르고 오른쪽에서 세부 지역을 여러 개 고른다.
 * "서울 전체"를 고르면 서울의 세부 지역 선택은 풀린다.
 */
export function RegionFilterModal({ initial, onApply, onClose }: Props) {
  const [selected, setSelected] = useState<string[]>(initial);
  const firstSelectedGroup = REGION_GROUPS.find((g) =>
    selected.some((id) => id === g.id || id.startsWith(`${g.id}-`)),
  );
  const [activeGroupId, setActiveGroupId] = useState(firstSelectedGroup?.id ?? REGION_GROUPS[0].id);
  const activeGroup = REGION_GROUPS.find((g) => g.id === activeGroupId) ?? REGION_GROUPS[0];
  const reachedMax = selected.length >= MAX_SELECT;

  function toggleGroupAll() {
    const groupId = activeGroup.id;
    setSelected((prev) => {
      const others = prev.filter((id) => id !== groupId && !id.startsWith(`${groupId}-`));
      return prev.includes(groupId) ? others : [...others, groupId];
    });
  }

  function toggleArea(areaId: string) {
    setSelected((prev) => {
      if (prev.includes(areaId)) return prev.filter((id) => id !== areaId);
      return [...prev.filter((id) => id !== activeGroup.id), areaId];
    });
  }

  const countIn = (groupId: string) =>
    selected.filter((id) => id === groupId || id.startsWith(`${groupId}-`)).length;

  return (
    <Modal
      open
      onClose={onClose}
      title="지역"
      className="sm:w-[560px]"
      footer={
        <FilterModalFooter
          onReset={() => setSelected([])}
          onApply={() => onApply(selected)}
          applyLabel={selected.length ? `${selected.length}개 지역 적용` : "전체 지역 보기"}
        />
      }
    >
      {selected.length > 0 && (
        <div className="border-border flex flex-wrap gap-2 border-b px-5 py-3">
          {selected.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelected((prev) => prev.filter((v) => v !== id))}
              className="bg-accent-soft text-accent inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
            >
              {findRegionLabel(id)}
              <Icon name="close" size={12} />
              <span className="sr-only">선택 해제</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex h-[360px]">
        <ul
          className="border-border bg-surface w-28 shrink-0 overflow-y-auto border-r"
          role="tablist"
        >
          {REGION_GROUPS.map((group) => {
            const count = countIn(group.id);
            const active = group.id === activeGroup.id;
            return (
              <li key={group.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveGroupId(group.id)}
                  className={cn(
                    "flex w-full items-center justify-between px-4 py-3 text-left text-sm",
                    active ? "bg-bg text-text font-bold" : "text-sub hover:text-text",
                  )}
                >
                  {group.label}
                  {count > 0 && (
                    <span className="bg-accent text-on-accent rounded-full px-1.5 text-xs font-semibold">
                      {count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex-1 overflow-y-auto p-4" role="tabpanel">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Chip
              selected={selected.includes(activeGroup.id)}
              onClick={toggleGroupAll}
              disabled={!selected.includes(activeGroup.id) && reachedMax}
              className="justify-center"
            >
              {activeGroup.label} 전체
            </Chip>
            {activeGroup.areas.map((area) => {
              const isSelected = selected.includes(area.id);
              return (
                <Chip
                  key={area.id}
                  selected={isSelected}
                  onClick={() => toggleArea(area.id)}
                  disabled={!isSelected && reachedMax}
                  className="justify-center disabled:opacity-40"
                >
                  {area.label}
                </Chip>
              );
            })}
          </div>
          {reachedMax && (
            <p className="text-sub mt-3 text-xs">지역은 최대 {MAX_SELECT}개까지 고를 수 있어요.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
