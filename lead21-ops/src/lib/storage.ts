/** v8: Excel Skor + bonus nedenleri + light surface fix */
const KEY = "lead21-ops-v8";
const LEGACY_KEYS = [
  "lead21-ops-v7",
  "lead21-ops-v6",
  "lead21-ops-v5",
  "lead21-ops-v4",
  "lead21-ops-v3",
  "lead21-ops-v2",
];

export type Persisted = {
  /** Manuel puan override — yoksa aşamalardan türetilir */
  scoreOverrides: Record<string, Record<string, number>>;
  bonuses: import("../data/seed").BonusEntry[];
  tasks: import("../data/seed").OpsTask[];
  fellows: import("../data/seed").FellowMeta[];
  activities: import("../data/seed").Activity[];
  stages: import("../data/seed").StageProgress[];
  mentors: import("../data/seed").MentorMatch[];
  mailLog: import("../data/seed").MailLog[];
};

function purgeLegacy() {
  for (const k of LEGACY_KEYS) localStorage.removeItem(k);
}

export function loadState(): Partial<Persisted> | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      purgeLegacy();
      return null;
    }
    return JSON.parse(raw) as Partial<Persisted>;
  } catch {
    return null;
  }
}

export function saveState(state: Persisted): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export function clearState(): void {
  localStorage.removeItem(KEY);
  purgeLegacy();
}
