"use client";

import { useState } from "react";
import { Modal, Stepper } from "@/components/ui";
import { MAX_PEOPLE } from "../constants";
import { FilterModalFooter } from "./FilterModalFooter";

type Props = {
  initial: number | null;
  onApply: (people: number | null) => void;
  onClose: () => void;
};

export function PeopleFilterModal({ initial, onApply, onClose }: Props) {
  const [people, setPeople] = useState(initial ?? 1);

  return (
    <Modal
      open
      onClose={onClose}
      title="인원"
      footer={
        <FilterModalFooter
          onReset={() => setPeople(1)}
          onApply={() => onApply(people > 1 ? people : null)}
        />
      }
    >
      <div className="flex flex-col items-center gap-3 px-5 py-8">
        <p className="text-sub text-sm">함께 이용할 인원을 알려 주세요.</p>
        <Stepper
          value={people}
          onChange={setPeople}
          min={1}
          max={MAX_PEOPLE}
          unit="명"
          label="인원"
        />
        <p className="text-sub text-xs">최대 수용 인원이 {people}명 이상인 회의실을 보여드려요.</p>
      </div>
    </Modal>
  );
}
