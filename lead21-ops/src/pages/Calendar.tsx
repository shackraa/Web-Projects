import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { ExamBadge } from "../components/ExamBadge";
import { PageTitle } from "../components/PageTitle";
import {
  FELLOW_SCHOOLS,
  UNIVERSITIES,
  allUniversitySummaries,
  formatExamRange,
  windowsInMonth,
  type ExamWindow,
} from "../data/examWeeks";
import { MONTHLY_FLOW, SPECIAL_DATES } from "../data/seed";
import { useStore } from "../state";

function monthExamBands(monthKey: number): { uni: string; window: ExamWindow }[] {
  const out: { uni: string; window: ExamWindow }[] = [];
  for (const uni of allUniversitySummaries()) {
    for (const w of windowsInMonth(uni, monthKey)) {
      out.push({ uni: uni.short, window: w });
    }
  }
  return out.sort((a, b) => a.window.start.localeCompare(b.window.start));
}

export function CalendarPage() {
  const { tasks, fellows } = useStore();
  const today = new Date().toISOString().slice(0, 10);
  const monthNow = new Date().getMonth() + 1;

  const inExamNow = fellows.filter((f) => {
    const id = f.universityId ?? FELLOW_SCHOOLS[f.name]?.universityId;
    if (!id) return false;
    const uni = UNIVERSITIES[id];
    return uni?.windows.some((w) => w.start <= today && today <= w.end);
  });

  return (
    <div className="page">
      <PageTitle title="Takvim / Deadlines" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Takvim" }]} />
      <header className="page-head">
        <div>
          <p className="eyebrow">Yenibirlider · Takvim / Deadlines</p>
          <h1>Program akışı</h1>
          <p className="lede">
            Aylık akış, özel tarihler ve üniversite sınav haftaları. Çakışma riski kırmızı.
          </p>
        </div>
        <Link className="btn ghost" to="/gorevler">
          Görevler
        </Link>
      </header>

      {inExamNow.length > 0 && (
        <section className="panel mb exam-panel is-hot">
          <div className="panel-head">
            <h2>Şu an sınavda · {inExamNow.length} fellow</h2>
            <Link to="/hub">Hub</Link>
          </div>
          <ul className="list compact">
            {inExamNow.map((f) => {
              const uni = UNIVERSITIES[f.universityId ?? ""] ?? UNIVERSITIES.unknown;
              const active = uni.windows.filter((w) => w.start <= today && today <= w.end);
              return (
                <li key={f.name}>
                  <Link className="pick-name" to={`/fellows/${encodeURIComponent(f.name)}`}>
                    {f.name}
                  </Link>
                  <span className="muted tiny">
                    {" "}
                    · {uni.short} · {active.map((w) => `${w.label} ${formatExamRange(w)}`).join("; ")}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="month-grid">
        {MONTHLY_FLOW.map((m) => {
          const monthTasks = tasks.filter((t) => {
            const mo = Number(t.due.slice(5, 7));
            return mo === m.monthKey;
          });
          const overdue = monthTasks.filter((t) => t.status === "gecikti").length;
          const specials = SPECIAL_DATES.filter((d) => Number(d.date.slice(5, 7)) === m.monthKey);
          const exams = monthExamBands(m.monthKey);
          const isNow = m.monthKey === monthNow;
          const conflictTasks = monthTasks.filter((t) =>
            exams.some((e) => t.due >= e.window.start && t.due <= e.window.end),
          );

          return (
            <article key={m.month} className={`month-card ${isNow ? "is-now" : ""}`}>
              <header className="month-card-head">
                <h2>{m.month}</h2>
                {isNow && <span className="badge ok">bu ay</span>}
                {overdue > 0 && <span className="badge warn">{overdue} geciken</span>}
                {exams.length > 0 && <span className="badge danger">{exams.length} sınav</span>}
              </header>
              <ul className="flow-items">
                {m.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
              {exams.length > 0 && (
                <div className="specials exam-specials">
                  <h3>Sınav haftaları</h3>
                  <div className="exam-row tight">
                    {exams.slice(0, 6).map((e) => (
                      <ExamBadge
                        key={`${e.uni}-${e.window.id}`}
                        window={{ ...e.window, label: `${e.uni} · ${e.window.label}` }}
                        conflict={conflictTasks.some(
                          (t) => t.due >= e.window.start && t.due <= e.window.end,
                        )}
                      />
                    ))}
                  </div>
                </div>
              )}
              {specials.length > 0 && (
                <div className="specials">
                  <h3>Özel tarihler</h3>
                  <ul>
                    {specials.map((s) => (
                      <li key={s.id} className={s.date < today ? "past" : ""}>
                        <time>{s.date.slice(5)}</time> {s.title}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {monthTasks.length > 0 && (
                <div className="specials">
                  <h3>Görevler</h3>
                  <ul>
                    {monthTasks.map((t) => {
                      const hit = exams.some(
                        (e) => t.due >= e.window.start && t.due <= e.window.end,
                      );
                      return (
                        <li key={t.id}>
                          <Link
                            className={`task-pill ${t.status} ${hit ? "exam-hit" : ""}`}
                            to="/gorevler"
                          >
                            {t.due.slice(8)}. {t.title}
                            {hit ? " · sınav çakışması" : ""}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
