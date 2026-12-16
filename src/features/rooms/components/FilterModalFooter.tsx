import { Button, Icon } from "@/components/ui";

type Props = {
  onReset: () => void;
  onApply: () => void;
  applyLabel?: string;
  applyDisabled?: boolean;
};

export function FilterModalFooter({
  onReset,
  onApply,
  applyLabel = "적용하기",
  applyDisabled,
}: Props) {
  return (
    <div className="flex gap-2">
      <Button variant="secondary" size="lg" onClick={onReset} className="shrink-0">
        <Icon name="refresh" size={16} />
        초기화
      </Button>
      <Button size="lg" block onClick={onApply} disabled={applyDisabled}>
        {applyLabel}
      </Button>
    </div>
  );
}
