import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { useToast } from "../components/Toast";
import { FELLOWS_10 } from "../data/seed";
import {
  formatExamRange,
  universityForFellow,
  windowsActiveOn,
} from "../data/examWeeks";
import { formatTrDate } from "../lib/dates";

const STORE_KEY = "lead21-ybl-busy-v2";
const ROLE_KEY = "lead21-ybl-role-v1";
const FELLOW_KEY = "lead21-ybl-fellow-v1";

const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];
const DOW = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"];
const ADMIN_NAME = "Erşen İkibudak";

type BusyMap = Record<string, boolean>;
type AllBusy = Record<string, BusyMap>;
type Role = "fellow" | "admin";

type HeatLevel = {
  max: number;
  label: string;
  color: string;
  fg: string;
};

const HEAT_LEVELS_DARK: HeatLevel[] = [
  { max: 0, label: "Boş", color: "#202024", fg: "#a1a1aa" },
  { max: 2, label: "1–2", color: "#3f1218", fg: "#f5f5f7" },
  { max: 5, label: "3–5", color: "#6f1520", fg: "#fff" },
  { max: 10, label: "6–10", color: "#a81824", fg: "#fff" },
  { max: 15, label: "11–15", color: "#8b74e8", fg: "#fff" },
  { max: Infinity, label: "16+", color: "#ff453a", fg: "#fff" },
];

const HEAT_LEVELS_LIGHT: HeatLevel[] = [
  { max: 0, label: "Boş", color: "#f0f0f3", fg: "#6b6560" },
  { max: 2, label: "1–2", color: "#f7d4d7", fg: "#5c1a1f" },
  { max: 5, label: "3–5", color: "#ef9aa3", fg: "#3f1014" },
  { max: 10, label: "6–10", color: "#e15a67", fg: "#fff" },
  { max: 15, label: "11–15", color: "#8b74e8", fg: "#fff" },
  { max: Infinity, label: "16+", color: "#b91c28", fg: "#fff" },
];

function heatLevelsForTheme(): HeatLevel[] {
  if (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "light") {
    return HEAT_LEVELS_LIGHT;
  }
  return HEAT_LEVELS_DARK;
}

function heatFor(count: number, levels: HeatLevel[] = heatLevelsForTheme()): HeatLevel {
  return levels.find((l) => count <= l.max) ?? levels[levels.length - 1];
}

function loadAll(): AllBusy {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return seedBusy();
    const parsed = JSON.parse(raw) as AllBusy;
    if (!parsed || typeof parsed !== "object" || !Object.keys(parsed).length) return seedBusy();
    return parsed;
  } catch {
    return seedBusy();
  }
}

function saveAll(data: AllBusy) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function seedBusy(): AllBusy {
  const out: AllBusy = {};
  for (const name of FELLOWS_10) {
    const busy: BusyMap = {};
    const uni = universityForFellow(name);
    for (const w of uni.windows) {
      const start = new Date(w.start + "T12:00:00");
      const end = new Date(w.end + "T12:00:00");
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        if (d.getDay() === 0 || d.getDay() === 6) continue;
        const iso = d.toISOString().slice(0, 10);
        if ((name.length + d.getDate()) % 3 !== 0) busy[iso] = true;
      }
    }
    for (let i = 0; i < 4; i++) {
      const m = ((name.length + i * 3) % 10) + 1;
      const day = ((name.charCodeAt(0) + i * 5) % 24) + 1;
      const iso = `2026-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      busy[iso] = true;
    }
    out[name] = busy;
  }
  return out;
}

function daysInMonth(year: number, month0: number) {
  return new Date(year, month0 + 1, 0).getDate();
}

function startOffset(year: number, month0: number) {
  return (new Date(year, month0, 1).getDay() + 6) % 7;
}

function isoBetween(a: string, b: string): string[] {
  const start = a < b ? a : b;
  const end = a < b ? b : a;
  const out: string[] = [];
  const cur = new Date(start + "T12:00:00");
  const last = new Date(end + "T12:00:00");
  while (cur <= last) {
    out.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

function weekdayIsosInRange(startIso: string, endIso: string): string[] {
  return isoBetween(startIso, endIso).filter((iso) => {
    const day = new Date(iso + "T12:00:00").getDay();
    return day !== 0 && day !== 6;
  });
}

function FellowCombobox({
  value,
  onChange,
}: {
  value: string;
  onChange: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const options = useMemo(() => {
    const ql = query.trim().toLocaleLowerCase("tr");
    if (!ql) return FELLOWS_10;
    return FELLOWS_10.filter((n) => n.toLocaleLowerCase("tr").includes(ql));
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  return (
    <div className={`ybl-combo ${open ? "open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="ybl-combo-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Fellow seç"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ybl-combo-prefix">Fellow:</span>
        <span className="ybl-combo-value">{value}</span>
        <span className="ybl-combo-caret" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
        <div className="ybl-combo-pop" role="dialog" aria-label="Fellow ara ve seç">
          <input
            ref={inputRef}
            className="input sm ybl-combo-search"
            placeholder="Fellow ara…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Fellow ara"
          />
          <div className="ybl-fellow-list" role="listbox" aria-label="Fellow seç">
            {options.map((n) => (
              <button
                key={n}
                type="button"
                role="option"
                aria-selected={value === n}
                className={`ybl-fellow-option ${value === n ? "active" : ""}`}
                onClick={() => {
                  onChange(n);
                  setOpen(false);
                }}
              >
                {n}
              </button>
            ))}
            {options.length === 0 ? (
              <p className="muted tiny ybl-fellow-empty">Eşleşme yok</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function YenibirliderEmbed() {
  const toast = useToast();
  const [all, setAll] = useState<AllBusy>(() => loadAll());
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "light"
      ? "light"
      : "dark",
  );
  const [role, setRole] = useState<Role>(() => {
    try {
      return (localStorage.getItem(ROLE_KEY) as Role) || "fellow";
    } catch {
      return "fellow";
    }
  });
  const [fellow, setFellow] = useState<string>(() => {
    try {
      return localStorage.getItem(FELLOW_KEY) || FELLOWS_10[0];
    } catch {
      return FELLOWS_10[0];
    }
  });
  const [cursor, setCursor] = useState(() => new Date(2026, 0, 1));
  const [picked, setPicked] = useState<string | null>(null);
  const [hoverDay, setHoverDay] = useState<string | null>(null);
  const [rangeAnchor, setRangeAnchor] = useState<string | null>(null);

  const heatLevels = theme === "light" ? HEAT_LEVELS_LIGHT : HEAT_LEVELS_DARK;

  useEffect(() => {
    const sync = () => {
      const attr = document.documentElement.getAttribute("data-theme");
      setTheme(attr === "light" ? "light" : "dark");
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    saveAll(all);
  }, [all]);

  useEffect(() => {
    try {
      localStorage.setItem(ROLE_KEY, role);
      localStorage.setItem(FELLOW_KEY, fellow);
    } catch {
      /* ignore */
    }
  }, [role, fellow]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const myBusy = all[fellow] ?? {};
  const markedIsos = Object.keys(myBusy)
    .filter((k) => myBusy[k])
    .sort();
  const marked = markedIsos.length;

  const occupancy = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const [name, busy] of Object.entries(all)) {
      for (const [day, on] of Object.entries(busy)) {
        if (!on) continue;
        (map[day] ??= []).push(name);
      }
    }
    for (const day of Object.keys(map)) {
      map[day].sort((a, b) => a.localeCompare(b, "tr"));
    }
    return map;
  }, [all]);

  const leastBusy = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const end = new Date(today);
    end.setDate(end.getDate() + 45);
    const scored: { iso: string; count: number }[] = [];
    for (let d = new Date(today); d <= end; d.setDate(d.getDate() + 1)) {
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      const iso = d.toISOString().slice(0, 10);
      scored.push({ iso, count: occupancy[iso]?.length ?? 0 });
    }
    return scored.sort((a, b) => a.count - b.count || a.iso.localeCompare(b.iso)).slice(0, 3);
  }, [occupancy]);

  const monthSummary = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
    const inMonth = markedIsos.filter((iso) => iso.startsWith(prefix));
    return { count: inMonth.length, days: inMonth };
  }, [markedIsos, year, month]);

  const upcomingExams = useMemo(() => {
    const uni = universityForFellow(fellow);
    const today = new Date().toISOString().slice(0, 10);
    return uni.windows
      .filter((w) => w.end >= today)
      .sort((a, b) => a.start.localeCompare(b.start))
      .slice(0, 2);
  }, [fellow]);

  function toggleDays(isos: string[]) {
    setAll((prev) => {
      const next = { ...prev };
      const row = { ...(next[fellow] ?? {}) };
      const allOn = isos.every((iso) => row[iso]);
      for (const iso of isos) {
        if (allOn) delete row[iso];
        else row[iso] = true;
      }
      next[fellow] = row;
      return next;
    });
  }

  function onFellowDayClick(iso: string, shiftKey: boolean) {
    if (shiftKey && rangeAnchor) {
      toggleDays(isoBetween(rangeAnchor, iso));
      setRangeAnchor(iso);
      toast.push("Aralık güncellendi");
      return;
    }
    toggleDays([iso]);
    setRangeAnchor(iso);
  }

  function markExamWeeks() {
    const uni = universityForFellow(fellow);
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = uni.windows.filter((w) => w.end >= today);
    if (!upcoming.length) {
      toast.push("Yaklaşan sınav penceresi yok", "warn");
      return;
    }
    const days = upcoming.flatMap((w) => weekdayIsosInRange(w.start, w.end));
    setAll((prev) => {
      const next = { ...prev };
      const row = { ...(next[fellow] ?? {}) };
      for (const iso of days) row[iso] = true;
      next[fellow] = row;
      return next;
    });
    toast.push(`${days.length} sınav günü işaretlendi`);
  }

  function resetSeed() {
    if (!window.confirm("Tüm fellow işaretlerini demo seed ile değiştirmek istiyor musun?")) return;
    setAll(seedBusy());
    setPicked(null);
    setRangeAnchor(null);
    toast.push("Demo yoğunluk verisi yenilendi");
  }

  const detailIso = picked ?? hoverDay;
  const detailPeople = detailIso ? occupancy[detailIso] ?? [] : [];
  const detailHeat = heatFor(detailPeople.length, heatLevels);

  return (
    <div className="page ybl-embed">
      <PageTitle title="Yoğunluk Takvimi" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Yoğunluk Takvimi" }]} />

      <header className="page-head">
        <div>
          <h1>Yoğunluk Takvimi</h1>
          <p className="lede">
            Fellow yoğun günlerini işaretler; {ADMIN_NAME} takım sıcaklık haritasını görür ve
            toplantı için en müsait günleri seçer. Puan için{" "}
            <Link to="/puan">Puan Durumu</Link>.
          </p>
        </div>
      </header>

      <div className="ybl-role-gate" role="tablist" aria-label="Görünüm">
        <button
          type="button"
          role="tab"
          aria-selected={role === "fellow"}
          className={`ybl-role-btn ${role === "fellow" ? "active" : ""}`}
          onClick={() => {
            setRole("fellow");
            setPicked(null);
          }}
        >
          <span className="ybl-role-title">Fellow</span>
          <span className="ybl-role-sub">Kişisel işaretleme</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === "admin"}
          className={`ybl-role-btn ${role === "admin" ? "active" : ""}`}
          onClick={() => {
            setRole("admin");
            setRangeAnchor(null);
          }}
        >
          <span className="ybl-role-title">{ADMIN_NAME}</span>
          <span className="ybl-role-sub">Admin · sıcaklık haritası</span>
        </button>
      </div>

      <div className="ybl-shell panel" data-tour="ybl-shell">
        <div className="ybl-topbar" data-ybl-topbar="1">
          <div className="ybl-brand-row">
            <span className="brand-luron-mark ybl-inline-mark" aria-hidden="true">
              <svg viewBox="0 0 28 28" width="28" height="28" focusable="false">
                <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M6 20c2.2-3.6 4.2-5.4 8-5.4s5.8 1.8 8 5.4" />
                  <path d="M8 14.5c1.6-2.6 3.1-3.9 6-3.9s4.4 1.3 6 3.9" />
                  <path d="M10 9c1.1-1.8 2.2-2.7 4-2.7s2.9.9 4 2.7" />
                </g>
              </svg>
            </span>
            <div className="ybl-brand-text">
              <strong>luron.ai</strong>
              {role === "fellow" ? (
                <span className="ybl-brand-meta muted tiny">
                  {fellow}
                  {universityForFellow(fellow).short !== "—"
                    ? ` · ${universityForFellow(fellow).short}`
                    : ""}
                </span>
              ) : (
                <span className="ybl-brand-meta muted tiny">Admin sıcaklık haritası</span>
              )}
            </div>
          </div>
          {role === "fellow" ? (
            <FellowCombobox
              value={fellow}
              onChange={(n) => {
                setFellow(n);
                setRangeAnchor(null);
              }}
            />
          ) : (
            <div className="ybl-admin-chip" aria-label="Admin görünümü">
              <span className="ybl-admin-dot" aria-hidden />
              <span>
                {ADMIN_NAME} <span className="ybl-admin-role">· Admin</span>
              </span>
            </div>
          )}
        </div>

        {role === "fellow" ? (
          <section className="ybl-personal" aria-label="Kişisel işaretleme">
            <div className="ybl-personal-layout">
              <div className="ybl-personal-cal">
                <h2>Merhaba, {fellow.split(" ")[0]}</h2>
                <p className="muted">
                  Yoğun olduğun günlere tıkla. Aralık için bitiş gününe <kbd>Shift</kbd>+tık.
                </p>
                <div className="ybl-month-nav">
                  <button
                    type="button"
                    className="btn ghost sm"
                    aria-label="Önceki ay"
                    onClick={() => setCursor(new Date(year, month - 1))}
                  >
                    ‹
                  </button>
                  <div className="ybl-month-label">
                    <strong>
                      {MONTHS[month]} {year}
                    </strong>
                  </div>
                  <button
                    type="button"
                    className="btn ghost sm"
                    aria-label="Sonraki ay"
                    onClick={() => setCursor(new Date(year, month + 1))}
                  >
                    ›
                  </button>
                </div>
                <div className="ybl-cal-grid">
                  {DOW.map((d) => (
                    <div key={d} className="ybl-dow">
                      {d}
                    </div>
                  ))}
                  {Array(startOffset(year, month))
                    .fill(null)
                    .map((_, i) => (
                      <div key={`e-${i}`} />
                    ))}
                  {Array(daysInMonth(year, month))
                    .fill(null)
                    .map((_, i) => {
                      const day = i + 1;
                      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                      const on = !!myBusy[iso];
                      const exam = windowsActiveOn(universityForFellow(fellow), iso);
                      const isAnchor = rangeAnchor === iso;
                      return (
                        <button
                          key={iso}
                          type="button"
                          className={`ybl-day ${on ? "on" : ""} ${isAnchor ? "anchor" : ""} ${exam.length ? "exam" : ""}`}
                          aria-pressed={on}
                          aria-label={`${formatTrDate(iso)}${on ? ", yoğun" : ""}${exam.length ? ", sınav haftası" : ""}`}
                          onClick={(e) => onFellowDayClick(iso, e.shiftKey)}
                        >
                          <span>{day}</span>
                          {exam.length ? <span className="ybl-exam-dot" title="Sınav haftası" /> : null}
                        </button>
                      );
                    })}
                </div>
                <p className="muted tiny mt">
                  Kırmızı = senin işaretin · sarı nokta = sınav penceresi.
                </p>
              </div>

              <aside className="ybl-fellow-summary panel">
                <h3>Özet</h3>
                <dl className="ybl-stat-list">
                  <div>
                    <dt>Toplam işaret</dt>
                    <dd>
                      <strong className="warn">{marked}</strong> gün
                    </dd>
                  </div>
                  <div>
                    <dt>
                      {MONTHS[month]} {year}
                    </dt>
                    <dd>
                      <strong>{monthSummary.count}</strong> gün
                    </dd>
                  </div>
                </dl>

                {monthSummary.days.length > 0 ? (
                  <div className="ybl-chip-wrap" aria-label="Bu ay işaretlenenler">
                    {monthSummary.days.map((iso) => (
                      <span key={iso} className="ybl-date-chip">
                        {formatTrDate(iso).slice(0, 5)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted tiny">Bu ay henüz işaret yok.</p>
                )}

                <div className="ybl-exam-block">
                  <h4>Yaklaşan sınav</h4>
                  {upcomingExams.length ? (
                    <ul className="ybl-exam-list">
                      {upcomingExams.map((w) => (
                        <li key={w.id}>
                          <strong>{w.label}</strong>
                          <span className="muted tiny block">
                            {formatExamRange(w)} · {universityForFellow(fellow).short}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted tiny">Yaklaşan pencere yok.</p>
                  )}
                  <button type="button" className="btn sm mt" onClick={markExamWeeks}>
                    Sınav haftamı otomatik işaretle
                  </button>
                </div>
              </aside>
            </div>
          </section>
        ) : (
          <section className="ybl-admin" aria-label="Admin sıcaklık haritası">
            <div className="ybl-admin-head">
              <div>
                <h2>Takım yoğunluk haritası</h2>
                <p className="muted">
                  Güne tıkla — kimler yoğun ve sınavda mı gör. Aşağıda toplantı için en müsait
                  günler.
                </p>
              </div>
              <div className="ybl-month-nav">
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setCursor(new Date(year - 1, 0))}
                >
                  ‹ {year - 1}
                </button>
                <span className="ybl-year-pill">{year}</span>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setCursor(new Date(year + 1, 0))}
                >
                  {year + 1} ›
                </button>
              </div>
            </div>

            <div className="ybl-suggest panel">
              <div className="ybl-suggest-head">
                <h3>En az yoğun 3 gün</h3>
                <span className="muted tiny">Önümüzdeki ~6 hafta · hafta içi</span>
              </div>
              <div className="ybl-suggest-row">
                {leastBusy.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    className={`ybl-suggest-card ${picked === d.iso ? "active" : ""}`}
                    onClick={() => {
                      setPicked(d.iso);
                      setCursor(new Date(d.iso + "T12:00:00"));
                      toast.push(`${formatTrDate(d.iso)} seçildi`);
                    }}
                  >
                    <strong>{formatTrDate(d.iso)}</strong>
                    <span className={d.count === 0 ? "ok" : "warn"}>
                      {d.count === 0 ? "Herkes müsait" : `${d.count} kişi yoğun`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="ybl-legend" aria-label="Yoğunluk lejandı">
              {heatLevels.map((l) => (
                <span key={l.label} className="ybl-legend-item">
                  <span className="ybl-swatch" style={{ background: l.color }} />
                  <span className="muted tiny">{l.label}</span>
                </span>
              ))}
            </div>

            <div className="ybl-admin-body">
              <div className="ybl-year-grid">
                {MONTHS.map((label, m0) => {
                  const dim = daysInMonth(year, m0);
                  const off = startOffset(year, m0);
                  return (
                    <div key={label} className="ybl-mini-month">
                      <div className="ybl-mini-title">{label}</div>
                      <div className="ybl-mini-grid">
                        {DOW.map((d) => (
                          <div key={d} className="ybl-dow tiny">
                            {d}
                          </div>
                        ))}
                        {Array(off)
                          .fill(null)
                          .map((_, i) => (
                            <div key={`e-${i}`} />
                          ))}
                        {Array(dim)
                          .fill(null)
                          .map((_, i) => {
                            const day = i + 1;
                            const iso = `${year}-${String(m0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                            const people = occupancy[iso] ?? [];
                            const heat = heatFor(people.length, heatLevels);
                            const selected = picked === iso;
                            return (
                              <button
                                key={iso}
                                type="button"
                                className={`ybl-mini-day ${selected ? "selected" : ""}`}
                                style={{
                                  background: heat.color,
                                  color: heat.fg,
                                }}
                                title={`${formatTrDate(iso)} · ${people.length} kişi`}
                                aria-label={`${formatTrDate(iso)}, ${people.length} kişi yoğun`}
                                onMouseEnter={() => setHoverDay(iso)}
                                onMouseLeave={() => setHoverDay((h) => (h === iso ? null : h))}
                                onFocus={() => setHoverDay(iso)}
                                onBlur={() => setHoverDay((h) => (h === iso ? null : h))}
                                onClick={() => setPicked(iso)}
                              >
                                {day}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <aside className="ybl-day-detail panel scrollable" aria-live="polite">
                {detailIso ? (
                  <>
                    <div className="ybl-day-detail-head sticky-head">
                      <div>
                        <h3>{formatTrDate(detailIso)}</h3>
                        <p className="muted">
                          <strong className={detailPeople.length ? "danger" : "ok"}>
                            {detailPeople.length} kişi
                          </strong>{" "}
                          yoğun · seviye {detailHeat.label}
                        </p>
                      </div>
                      {picked ? (
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => setPicked(null)}
                        >
                          Temizle
                        </button>
                      ) : (
                        <span className="muted tiny">Hover</span>
                      )}
                    </div>
                    {detailPeople.length > 0 ? (
                      <ul className="ybl-person-cards">
                        {detailPeople.map((name) => {
                          const uni = universityForFellow(name);
                          const exams = windowsActiveOn(uni, detailIso);
                          return (
                            <li key={name} className="ybl-person-card">
                              <div className="ybl-person-top">
                                <Link
                                  className="ybl-person-name"
                                  to={`/fellows/${encodeURIComponent(name)}`}
                                >
                                  {name}
                                </Link>
                                <span className="badge">{uni.short}</span>
                              </div>
                              {exams.length > 0 ? (
                                <p className="ybl-person-exam">
                                  Sınav:{" "}
                                  {exams
                                    .map((w) => `${w.label} (${formatExamRange(w)})`)
                                    .join(", ")}
                                </p>
                              ) : (
                                <p className="ybl-person-exam muted">Sınav penceresi yok</p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="ok">Bu gün işaretleyen yok — toplantı için uygun.</p>
                    )}
                  </>
                ) : (
                  <p className="muted">Bir güne tıkla veya üzerine gel — kimler yoğun görünsün.</p>
                )}
                <div className="toolbar mt">
                  <button type="button" className="btn ghost sm" onClick={resetSeed}>
                    Demo veriyi yenile
                  </button>
                </div>
              </aside>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
