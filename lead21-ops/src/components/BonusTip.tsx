import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { BonusEntry } from "../data/seed";
import { formatTrDate } from "../lib/dates";

type Pos = { top: number; left: number };

export function BonusTip({
  bonuses,
  children,
}: {
  bonuses: BonusEntry[];
  children: ReactNode;
}) {
  const tipId = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const place = () => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const tipW = 260;
      const approxH = Math.min(280, 40 + bonuses.length * 58);
      const spaceBelow = window.innerHeight - r.bottom - 12;
      const preferBelow = spaceBelow >= approxH || spaceBelow >= r.top;
      const top = preferBelow
        ? Math.min(r.bottom + 8, window.innerHeight - approxH - 8)
        : Math.max(8, r.top - approxH - 8);
      const left = Math.min(Math.max(12, r.left + r.width / 2 - tipW / 2), window.innerWidth - tipW - 12);
      setPos({ top, left });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, bonuses.length]);

  useEffect(() => {
    if (!open) setPos(null);
  }, [open]);

  if (!bonuses.length) {
    return <span className="mono">{children}</span>;
  }

  const total = bonuses.reduce((s, b) => s + b.points, 0);

  return (
    <>
      <span
        ref={anchorRef}
        className="bonus-tip-anchor"
        tabIndex={0}
        role="button"
        aria-describedby={open ? tipId : undefined}
        aria-label={`Bonus ${total}, detay için üzerine gel`}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <span className="mono bonus-tip-value">{children}</span>
      </span>
      {open && pos
        ? createPortal(
            <div
              id={tipId}
              role="tooltip"
              className="bonus-tip-pop"
              style={{ top: pos.top, left: pos.left }}
            >
              <p className="bonus-tip-head">
                Ekstra puan · {total > 0 ? `+${total}` : total} p
              </p>
              <ul className="bonus-tip-list">
                {bonuses.map((b) => (
                  <li key={b.id}>
                    <strong className={b.points >= 0 ? "ok" : "danger"}>
                      {b.points > 0 ? `+${b.points}` : b.points} p
                    </strong>
                    <span className="bonus-tip-reason">{b.reason}</span>
                    <span className="muted tiny">{formatTrDate(b.at)}</span>
                  </li>
                ))}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
