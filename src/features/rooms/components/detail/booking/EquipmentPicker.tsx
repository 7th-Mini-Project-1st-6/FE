"use client";

import { formatCredit } from "@/lib/credit";
import { Stepper } from "@/components/ui";
import type { EquipmentId } from "../../../constants";

export type EquipmentOption = {
  id: EquipmentId;
  label: string;
  pricePer30min: number;
  /** 고른 시간 동안 빌릴 수 있는 수량 (칸별 남은 수량의 최솟값) */
  available: number;
};

type Props = {
  /** 이용 시간을 고르기 전이면 null */
  options: EquipmentOption[] | null;
  quantities: Partial<Record<EquipmentId, number>>;
  onChange: (id: EquipmentId, quantity: number) => void;
};

/**
 * 공용 장비 대여 (선택). 회의실 예약과 함께만 빌릴 수 있고, 회원 등급과 관계없이 유료다.
 * 남은 수량보다 많이 고를 수 없다.
 */
export function EquipmentPicker({ options, quantities, onChange }: Props) {
  if (options === null) {
    return <p className="text-sub text-sm">이용 시간을 고르면 빌릴 수 있는 장비가 보여요.</p>;
  }
  if (options.length === 0) {
    return <p className="text-sub text-sm">이 공간에서 빌릴 수 있는 장비가 없어요.</p>;
  }

  return (
    <ul className="space-y-3">
      {options.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">{item.label}</p>
            <p className="text-sub text-xs">
              {formatCredit(item.pricePer30min)} / 30분 ·{" "}
              {item.available > 0 ? `남은 수량 ${item.available}개` : "이 시간에는 대여 불가"}
            </p>
          </div>
          <Stepper
            value={Math.min(quantities[item.id] ?? 0, item.available)}
            onChange={(q) => onChange(item.id, q)}
            min={0}
            max={item.available}
            unit="개"
            label={item.label}
          />
        </li>
      ))}
    </ul>
  );
}
