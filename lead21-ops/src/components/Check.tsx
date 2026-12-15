type Props = {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
};

/** Custom checkbox — native white box yok */
export function Check({ checked, onChange, label, className = "" }: Props) {
  return (
    <label className={`check-ui ${className}`.trim()}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        className={`check-box ${checked ? "on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        {checked ? (
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
            <path
              d="M3.5 8.2 6.6 11.2 12.5 4.8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </button>
      <span>{label}</span>
    </label>
  );
}
