import { IconButton } from "./IconButton";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  unit?: string;
  label: string;
};

export function Stepper({ value, onChange, min = 0, max = 99, unit = "", label }: StepperProps) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <IconButton
        icon="minus"
        label={`${label} 줄이기`}
        className="border-border border disabled:opacity-30"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      />
      <span className="min-w-14 text-center text-lg font-semibold tabular-nums" aria-live="polite">
        {value}
        {unit}
      </span>
      <IconButton
        icon="plus"
        label={`${label} 늘리기`}
        className="border-border border disabled:opacity-30"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      />
    </div>
  );
}
