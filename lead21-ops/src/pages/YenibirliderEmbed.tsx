import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { FELLOWS_10 } from "../data/seed";
import { universityForFellow } from "../data/examWeeks";

/**
 * Atakan’ın yüklediği Vite/Firebase “Yenibirlider Takvimi” (bundle-only) için
 * native, auth’suz panel. Google/Firebase login yok; localStorage ile doluluk.
 * Notion “Taze Puan Durumu” sekmesine karşılık nav etiketi kullanılır;
 * içerik orijinal uygulamadaki kişisel + admin doluluk haritasıdır.
 */

const STORE_KEY = "lead21-ybl-busy-v1";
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

type BusyMap = Record<string, boolean>;
type AllBusy = Record<string, BusyMap>; // fellow -> busyDays

function loadAll(): AllBusy {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return seedBusy();
    return JSON.parse(raw) as AllBusy;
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

/** Demo seed: sınav haftalarına yakın günleri “dolu” işaretle */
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
        // her fellow için hafif çeşitlilik
        if ((name.length + d.getDate()) % 3 !== 0) busy[iso] = true;
      }
    }
    out[name] = busy;
  }
  return out;
}

function heatColor(count: number): string {
  if (!count) return "#1a1a1a";
  if (count <= 3) return "#4a0f0f";
  if (count <= 7) return "#7f1d1d";
  if (count <= 14) return "#b91c1c";
  return "#ef4444";
}

function daysInMonth(year: number, month0: number) {
  return new Date(year, month0 + 1, 0).getDate();
}

function startOffset(year: number, month0: number) {
  return (new Date(year, month0, 1).getDay() + 6) % 7;
}

export function YenibirliderEmbed() {
  const [all, setAll] = useState<AllBusy>(() => loadAll());
  const [fellow, setFellow] = useState<string>(FELLOWS_10[0]);
  const [view, setView] = useState<"kisisel" | "admin">("admin");
  const [cursor, setCursor] = useState(() => new Date());
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    saveAll(all);
  }, [all]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const myBusy = all[fellow] ?? {};
  const marked = Object.keys(myBusy).filter((k) => myBusy[k]).length;

  const occupancy = useMemo(() => {
    const map: Record<string, { name: string; photo?: string }[]> = {};
    for (const [name, busy] of Object.entries(all)) {
      for (const [day, on] of Object.entries(busy)) {
        if (!on) continue;
        (map[day] ??= []).push({ name });
      }
    }
    return map;
  }, [all]);

  function toggleDay(iso: string) {
    setAll((prev) => {
      const next = { ...prev };
      const row = { ...(next[fellow] ?? {}) };
      if (row[iso]) delete row[iso];
      else row[iso] = true;
      next[fellow] = row;
      return next;
    });
  }

  function resetSeed() {
    const seeded = seedBusy();
    setAll(seeded);
  }

  return (
    <div className="page ybl-embed">
      <PageTitle title="Yenibirlider / puan durumu" />
      <Breadcrumbs
        items={[{ label: "Bu ay", to: "/" }, { label: "Yenibirlider / puan durumu" }]}
      />
      <header className="page-head">
        <div>
          <p className="eyebrow">Atakan upload · auth yok</p>
          <h1>Yenibirlider / puan durumu</h1>
          <p className="lede">
            Yüklenen Firebase takvim uygulamasının panel içi kopyası. Google giriş
            yok — doluluk localStorage’da. Ops puan tablosu için{" "}
            <Link to="/puan">Taze puan</Link>.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            className={`btn sm ${view === "admin" ? "" : "ghost"}`}
            onClick={() => setView("admin")}
          >
            Admin haritası
          </button>
          <button
            type="button"
            className={`btn sm ${view === "kisisel" ? "" : "ghost"}`}
            onClick={() => setView("kisisel")}
          >
            Kişisel
          </button>
        </div>
      </header>

      <div className="ybl-shell panel">
        <div className="ybl-topbar">
          <div className="ybl-brand-row">
            <img
              src={`${import.meta.env.BASE_URL}yenibirlider-logo.png`}
              alt=""
              width={36}
              height={36}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <strong>Yenibirlider Takvimi</strong>
          </div>
          <div className="ybl-user">
            <label className="ybl-fellow-pick">
              <span className="sr-only">Fellow</span>
              <select
                className="select sm"
                value={fellow}
                onChange={(e) => setFellow(e.target.value)}
              >
                {FELLOWS_10.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn ghost sm" onClick={resetSeed}>
              Demo seed
            </button>
          </div>
        </div>

        {view === "kisisel" ? (
          <section className="ybl-personal">
            <p className="eyebrow">Kişisel Takvim</p>
            <h2>
              Merhaba, {fellow.split(" ")[0]}
            </h2>
            <p className="muted">
              Dolu olduğun günlere tıkla — <strong className="warn">{marked} gün</strong>{" "}
              işaretledin
            </p>
            <div className="ybl-month-nav">
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setCursor(new Date(year, month - 1))}
              >
                ‹
              </button>
              <div className="ybl-month-label">
                <strong>{MONTHS[month]}</strong>
                <span className="muted tiny">{year}</span>
              </div>
              <button
                type="button"
                className="btn ghost sm"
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
                  return (
                    <button
                      key={iso}
                      type="button"
                      className={`ybl-day ${on ? "on" : ""}`}
                      onClick={() => toggleDay(iso)}
                    >
                      {day}
                    </button>
                  );
                })}
            </div>
          </section>
        ) : (
          <section className="ybl-admin">
            <div className="ybl-admin-head">
              <div>
                <p className="eyebrow">Admin Paneli</p>
                <h2>Yıllık Doluluk Haritası</h2>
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
                          return (
                            <button
                              key={iso}
                              type="button"
                              className="ybl-mini-day"
                              style={{
                                background: heatColor(people.length),
                                color: people.length ? "#fff" : "#444",
                              }}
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
            <div className="ybl-legend">
              <span className="muted tiny">Boş</span>
              {["#1a1a1a", "#4a0f0f", "#7f1d1d", "#b91c1c", "#ef4444"].map((c) => (
                <span key={c} className="ybl-swatch" style={{ background: c }} />
              ))}
              <span className="muted tiny">Dolu</span>
            </div>
          </section>
        )}
      </div>

      {picked && (
        <div className="ybl-modal" role="dialog" onClick={() => setPicked(null)}>
          <div className="ybl-modal-card" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Seçilen Gün</p>
            <h3>{picked}</h3>
            {(occupancy[picked]?.length ?? 0) > 0 ? (
              <>
                <p className="muted">
                  <strong className="danger">{occupancy[picked].length} kişi</strong> dolu gün
                </p>
                <ul className="list compact">
                  {occupancy[picked].map((p) => (
                    <li key={p.name}>
                      <Link to={`/fellows/${encodeURIComponent(p.name)}`}>{p.name}</Link>
                      <span className="muted tiny"> · {universityForFellow(p.name).short}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="ok">Herkes bu gün boş.</p>
            )}
            <button type="button" className="btn" onClick={() => setPicked(null)}>
              Kapat
            </button>
          </div>
        </div>
      )}

      <p className="muted tiny mt">
        Kaynak upload: bundle-only (src yok). Firebase Auth / Google stub yerine native
        recreate; Firestore yerine localStorage. Limit: canlı Firebase verisi senkron değil.
      </p>
    </div>
  );
}
