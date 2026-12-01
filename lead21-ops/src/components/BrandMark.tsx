import { useId } from "react";
import { PERIOD } from "../data/seed";

/** Sidebar / drawer brand: LEAD21 + YENİBİRLİDER + period, with ember flame. */
export function BrandMark({
  compact = false,
}: {
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const core = `flame-core-${uid}`;
  const mid = `flame-mid-${uid}`;
  const glow = `flame-glow-${uid}`;

  return (
    <span className={`brand-mark-wrap ${compact ? "compact" : ""}`}>
      <span className="brand-flame" aria-hidden="true">
        <svg viewBox="0 0 32 40" className="brand-flame-svg" focusable="false">
          <defs>
            <linearGradient id={core} x1="0%" y1="100%" x2="60%" y2="0%">
              <stop offset="0%" stopColor="#7a1212" />
              <stop offset="45%" stopColor="#c81e2b" />
              <stop offset="100%" stopColor="#f0a14a" />
            </linearGradient>
            <linearGradient id={mid} x1="20%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#c81e2b" />
              <stop offset="70%" stopColor="#e85d2a" />
              <stop offset="100%" stopColor="#ffd08a" />
            </linearGradient>
            <radialGradient id={glow} cx="50%" cy="70%" r="55%">
              <stop offset="0%" stopColor="#ffb347" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#c81e2b" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#c81e2b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse className="brand-flame-glow" cx="16" cy="30" rx="11" ry="7" fill={`url(#${glow})`} />
          <path
            className="brand-flame-outer"
            fill={`url(#${core})`}
            d="M16 2c2.2 5.2-2.4 7.8-1.1 12.4 1.2 4.2 6.4 5.4 6.4 11.2 0 5.2-4.2 9.2-9.3 9.2S2.8 30.8 2.8 25.6c0-5.5 3.6-7.8 5.4-11.6C10.4 9.4 9.2 6.2 16 2z"
          />
          <path
            className="brand-flame-mid"
            fill={`url(#${mid})`}
            d="M16.2 10.5c1.1 3.1-1.2 4.6-.4 7.6.7 2.7 3.6 3.4 3.6 6.9 0 3.2-2.6 5.5-5.6 5.5s-5.5-2.3-5.5-5.5c0-3.2 2-4.6 3.1-6.8 1.2-2.4.6-4.5 4.8-7.7z"
          />
          <path
            className="brand-flame-core"
            fill="#fff3d6"
            d="M15.8 20.2c.55 1.5-.35 2.2 0 3.6.3 1.2 1.5 1.55 1.5 3 0 1.4-1.15 2.4-2.45 2.4s-2.4-1-2.4-2.4c0-1.35.85-1.95 1.35-2.95.55-1.1.3-2.05 2-3.65z"
          />
          <circle className="brand-ember e1" cx="10" cy="18" r="1.1" fill="#ffd08a" />
          <circle className="brand-ember e2" cx="21" cy="14" r="0.9" fill="#f0a14a" />
          <circle className="brand-ember e3" cx="14" cy="9" r="0.75" fill="#ffb347" />
        </svg>
      </span>
      <span className="brand-copy">
        <span className="brand-lead" aria-label="LEAD21">
          <span className="brand-lead-text">LEAD21</span>
        </span>
        <span className="brand-org">YENİBİRLİDER</span>
        {!compact ? <span className="brand-sub">{PERIOD.name}</span> : null}
      </span>
    </span>
  );
}
