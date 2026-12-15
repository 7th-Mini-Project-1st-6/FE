"use client";

import { useState } from "react";
import { Chip, Modal } from "@/components/ui";
import { EQUIPMENT, type EquipmentId } from "../constants";
import { FilterModalFooter } from "./FilterModalFooter";

type Props = {
  initial: EquipmentId[];
  onApply: (equipment: EquipmentId[]) => void;
  onClose: () => void;
};

/** 필수 장비. 고른 장비를 모두 갖춘(구비 또는 대여 가능) 회의실만 보여준다 */
export function EquipmentFilterModal({ initial, onApply, onClose }: Props) {
  const [selected, setSelected] = useState<EquipmentId[]>(initial);

  function toggle(id: EquipmentId) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="필수 장비"
      footer={
        <FilterModalFooter onReset={() => setSelected([])} onApply={() => onApply(selected)} />
      }
    >
      <div className="px-5 py-5">
        <p className="text-sub mb-4 text-sm">고른 장비를 모두 쓸 수 있는 회의실만 보여드려요.</p>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT.map((item) => (
            <Chip
              key={item.id}
              selected={selected.includes(item.id)}
              onClick={() => toggle(item.id)}
            >
              {item.label}
            </Chip>
          ))}
        </div>
      </div>
    </Modal>
  );
}
