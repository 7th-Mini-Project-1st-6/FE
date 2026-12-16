"use client";

import { useState } from "react";
import { Button, Icon, Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatLongDate } from "@/lib/date";
import { useSubmitReview } from "../hooks/useSubmitReview";
import {
  RATING_LABELS,
  REVIEW_CONTENT_MAX,
  REVIEW_CONTENT_MIN,
  validateReview,
  type Reservation,
} from "../types";

/**
 * 이용 완료한 예약의 후기 쓰기: 별점(필수) + 내용 10~500자(필수).
 * 쓰던 내용이 있으면 닫기 전에 한 번 더 묻는다.
 */
export function ReviewModal({
  reservation: r,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const submit = useSubmitReview(r);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [content, setContent] = useState("");
  const [confirmingClose, setConfirmingClose] = useState(false);

  const length = content.trim().length;
  const invalid = validateReview({ rating, content });
  const dirty = rating > 0 || content.trim().length > 0;
  const shownRating = hovered || rating;

  function requestClose() {
    if (submit.isPending) return;
    if (dirty) setConfirmingClose(true);
    else onClose();
  }

  const footer = confirmingClose ? (
    <div>
      <p className="mb-3 text-sm">작성 중인 내용이 사라져요. 닫을까요?</p>
      <div className="flex gap-2">
        <Button size="lg" variant="secondary" block onClick={() => setConfirmingClose(false)}>
          계속 쓰기
        </Button>
        <Button size="lg" block onClick={onClose}>
          닫기
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex gap-2">
      <Button size="lg" variant="secondary" block onClick={requestClose}>
        취소
      </Button>
      <Button
        size="lg"
        block
        disabled={!!invalid || submit.isPending}
        onClick={() => submit.mutate({ rating, content: content.trim() }, { onSuccess: onClose })}
      >
        {submit.isPending ? "등록하는 중…" : "등록하기"}
      </Button>
    </div>
  );

  return (
    <Modal open onClose={requestClose} title="후기 쓰기" footer={footer}>
      <div className="space-y-6 px-5 py-5">
        <div className="text-sm">
          <p className="font-bold">
            {r.room.branchName} {r.room.name}
          </p>
          <p className="text-sub mt-1">
            {formatLongDate(r.date)} {r.start} ~ {r.end} 이용
          </p>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">별점</legend>
          <div className="flex items-center gap-3">
            <div
              className="flex"
              role="radiogroup"
              aria-label="별점"
              onMouseLeave={() => setHovered(0)}
            >
              {RATING_LABELS.map((label, i) => {
                const value = i + 1;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value}점 ${label}`}
                    onMouseEnter={() => setHovered(value)}
                    onClick={() => setRating(value)}
                    className="p-0.5"
                  >
                    <Icon
                      name="star"
                      size={32}
                      className={cn(
                        "transition",
                        value <= shownRating ? "text-accent fill-current" : "text-surface-strong",
                      )}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-sub text-sm">
              {shownRating ? RATING_LABELS[shownRating - 1] : "별을 눌러 주세요"}
            </span>
          </div>
        </fieldset>

        <label className="block">
          <span className="mb-2 flex justify-between text-sm font-semibold">
            후기
            <span
              className={cn(
                "font-normal tabular-nums",
                length > REVIEW_CONTENT_MAX ? "text-danger" : "text-sub",
              )}
            >
              {length} / {REVIEW_CONTENT_MAX}
            </span>
          </span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            maxLength={REVIEW_CONTENT_MAX + 50}
            placeholder="공간의 분위기, 장비 상태, 좋았던 점이나 아쉬웠던 점을 알려 주세요."
            className="bg-bg border-border focus:border-accent w-full resize-none rounded-lg border px-3 py-2.5 text-sm leading-6 outline-none"
          />
          <p className="text-sub mt-1 text-xs">
            {REVIEW_CONTENT_MIN}자 이상 써 주세요. 등록한 후기는 공간 상세의 이용 후기에 보여요.
          </p>
        </label>

        {submit.isError && <p className="text-danger text-sm">{submit.error.message}</p>}
      </div>
    </Modal>
  );
}
