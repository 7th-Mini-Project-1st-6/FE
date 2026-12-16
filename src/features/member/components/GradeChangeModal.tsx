"use client";

import { useState } from "react";
import { Button, Icon, Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useUpdateMe } from "../hooks/useUpdateMe";
import { GRADE_LABEL, MEMBER_GRADES, type MemberGrade } from "../types";

type Props = {
  current: MemberGrade;
  onClose: () => void;
};

/**
 * 회원 등급 변경. 지금은 별도 정책 없이 바로 바뀐다.
 * TODO: 변경 조건 · 승인 절차 등 정책이 정해지면 여기서 안내하고 막는다.
 */
export function GradeChangeModal({ current, onClose }: Props) {
  const [selected, setSelected] = useState<MemberGrade>(current);
  const update = useUpdateMe();

  return (
    <Modal
      open
      onClose={onClose}
      title="회원 등급 변경"
      footer={
        <Button
          size="lg"
          block
          disabled={selected === current || update.isPending}
          onClick={() => update.mutate({ grade: selected }, { onSuccess: onClose })}
        >
          {update.isPending ? "변경 중…" : `${GRADE_LABEL[selected]}으로 변경`}
        </Button>
      }
    >
      <div className="space-y-2 px-5 py-5" role="radiogroup" aria-label="회원 등급">
        {MEMBER_GRADES.map((grade) => {
          const checked = grade === selected;
          return (
            <button
              key={grade}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => setSelected(grade)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border px-4 py-4 text-left transition",
                checked ? "border-accent bg-accent-soft" : "border-border hover:bg-surface",
              )}
            >
              <span className="font-semibold">
                {GRADE_LABEL[grade]}
                {grade === current && (
                  <span className="text-sub ml-2 text-xs font-normal">현재 등급</span>
                )}
              </span>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border",
                  checked ? "border-accent bg-accent text-on-accent" : "border-border",
                )}
              >
                {checked && <Icon name="check" size={12} />}
              </span>
            </button>
          );
        })}
        {update.isError && <p className="text-danger pt-2 text-sm">{update.error.message}</p>}
      </div>
    </Modal>
  );
}
