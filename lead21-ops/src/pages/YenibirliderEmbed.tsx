import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { FELLOWS_10 } from "../data/seed";
import {
  formatExamRange,
  universityForFellow,
  windowsActiveOn,
} from "../data/examWeeks";

/**
 * Yoğunluk Takvimi — kişi başı müsaitlik işaretleme + Erşen İkibudak admin sıcaklık haritası.
 * Tasarım: nextlevelbuilder/ui-ux-pro-max-skill + LEAD21 / Yenibirlider marka dili.
 */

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

/** Yoğunluk kademeleri — lejand + hücre rengi (kırmızı palet, skill: legend + semantic tokens) */
const HEAT_LEVELS: HeatLevel[] = [
  { max: 0, label: "Boş", color: "#161412", fg: "#6b6560" },
  { max: 2, label: "1–2", color: "#3a1414", fg: "#f2ebe3" },
  { max: 5, label: "3–5", color: "#6b1c1c", fg: "#fff" },
  { max: 10, label: "6–10", color: "#9e2424", fg: "#fff" },
  { max: 15, label: "11–15", color: "#c62828", fg: "#fff" },
  { max: Infinity, label: "16+", color: "#e53935", fg: "#fff" },
];

function heatFor(count: number): HeatLevel {
  return HEAT_LEVELS.find((l) => count <= l.max) ?? HEAT_LEVELS[HEAT_LEVELS.length - 1];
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

/** Demo seed: sınav haftalarına yakın günler + hafif çeşitlilik */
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
    // birkaç rastgele yoğun gün (sınav dışı)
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

function formatTrDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function YenibirliderEmbed() {
  const [all, setAll] = useState<AllBusy>(() => loadAll());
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
  const marked = Object.keys(myBusy).filter((k) => myBusy[k]).length;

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
      return;
    }
    toggleDays([iso]);
    setRangeAnchor(iso);
  }

  function resetSeed() {
    if (!window.confirm("Tüm fellow işaretlerini demo seed ile değiştirmek istiyor musun?")) return;
    setAll(seedBusy());
    setPicked(null);
    setRangeAnchor(null);
  }

  const detailIso = picked ?? hoverDay;
  const detailPeople = detailIso ? occupancy[detailIso] ?? [] : [];
  const detailHeat = heatFor(detailPeople.length);

  return (
    <div className="page ybl-embed">
      <PageTitle title="Yoğunluk Takvimi" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Yoğunluk Takvimi" }]} />

      <header className="page-head">
        <div>
          <h1>Yoğunluk Takvimi</h1>
          <p className="lede">
            Fellow’lar kendi yoğun günlerini işaretler. {ADMIN_NAME} tüm takımın sıcaklık
            haritasını görür. Puan tablosu için{" "}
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

      <div className="ybl-shell panel">
        <div className="ybl-topbar">
          <div className="ybl-brand-row">
            <img
              src={`${import.meta.env.BASE_URL}yenibirlider-logo.png`}
              alt="Yenibirlider"
              width={36}
              height={36}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <strong>Yenibirlider</strong>
          </div>
          {role === "fellow" ? (
            <label className="ybl-fellow-pick">
              <span className="ybl-pick-label">Sen kimsin?</span>
              <select
                className="select sm"
                value={fellow}
                onChange={(e) => {
                  setFellow(e.target.value);
                  setRangeAnchor(null);
                }}
              >
                {FELLOWS_10.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="ybl-admin-chip">
              <span className="ybl-admin-dot" aria-hidden />
              {ADMIN_NAME}
            </div>
          )}
        </div>

        {role === "fellow" ? (
          <section className="ybl-personal" aria-label="Kişisel işaretleme">
            <h2>Merhaba, {fellow.split(" ")[0]}</h2>
            <p className="muted">
              Yoğun / müsait olmadığın günlere tıkla. Aralık için bir güne tıkla, sonra bitiş
              gününe <kbd>Shift</kbd>+tık. Şu an{" "}
              <strong className="warn">{marked} gün</strong> işaretli.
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
              Kırmızı = senin işaretin · nokta = üniversite sınav penceresi. Veriler bu tarayıcıda
              saklanır.
            </p>
          </section>
        ) : (
          <section className="ybl-admin" aria-label="Admin sıcaklık haritası">
            <div className="ybl-admin-head">
              <div>
                <h2>Takım yoğunluk haritası</h2>
                <p className="muted">
                  Her gün kaç fellow’un yoğun olduğunu gösterir. Güne tıkla veya üzerine gel —
                  kimler dolu ve sınav haftası var mı görürsün.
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

            <div className="ybl-legend" aria-label="Yoğunluk lejandı">
              {HEAT_LEVELS.map((l) => (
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
                            const heat = heatFor(people.length);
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

              <aside className="ybl-day-detail panel" aria-live="polite">
                {detailIso ? (
                  <>
                    <div className="ybl-day-detail-head">
                      <div>
                        <h3>{formatTrDate(detailIso)}</h3>
                        <p className="muted">
                          <strong
                            style={{
                              color: detailHeat.color === "#161412" ? undefined : "#e53935",
                            }}
                          >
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
                      <ul className="list compact ybl-people">
                        {detailPeople.map((name) => {
                          const uni = universityForFellow(name);
                          const exams = windowsActiveOn(uni, detailIso);
                          return (
                            <li key={name}>
                              <Link to={`/fellows/${encodeURIComponent(name)}`}>{name}</Link>
                              <span className="muted tiny">
                                {" "}
                                · {uni.short}
                                {exams.length
                                  ? ` · sınav: ${exams
                                      .map((w) => `${w.label} (${formatExamRange(w)})`)
                                      .join(", ")}`
                                  : ""}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="ok">Bu gün işaretleyen yok.</p>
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
