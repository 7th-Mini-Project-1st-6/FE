import { Button } from "@/components/ui";

/** 결제 금액 + 결제하기 버튼. 필수 선택이 끝나야 활성화된다 */
export function PayFooter({
  total,
  disabled,
  hint,
  onPay,
}: {
  total: number | null;
  disabled: boolean;
  hint: string | null;
  onPay: () => void;
}) {
  return (
    <div className="border-border bg-bg sticky bottom-0 border-t pt-4 pb-1">
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-sm">결제 금액</span>
        <span>
          <strong className="text-xl font-bold tabular-nums">
            {total === null ? "-" : total.toLocaleString()}
          </strong>{" "}
          크레딧
        </span>
      </div>
      <Button size="lg" block disabled={disabled} onClick={onPay}>
        결제하기
      </Button>
      {hint && <p className="text-sub mt-2 text-center text-xs">{hint}</p>}
    </div>
  );
}
