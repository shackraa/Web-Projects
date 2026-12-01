import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { SelectMenu } from "../components/SelectMenu";
import { universityForFellow, windowsActiveOn } from "../data/examWeeks";
import { SCORE_CATEGORIES } from "../data/seed";
import { fellowIssues, moduleSnapshot } from "../lib/modules";
import { barrierRatio, fellowTotal, pctLabel, underBarrier } from "../lib/scoring";
import { useStore } from "../state";

type Filter = "all" | "low" | "exam" | "ontrack";
type Sort = "pct-asc" | "pct-desc" | "name";

const STATUS_OPTS = [
  { value: "aktif", label: "aktif" },
  { value: "uyari", label: "takip" },
  { value: "mezuniyet", label: "mezuniyet" },
];

const SORT_OPTS = [
  { value: "pct-asc", label: "Puan artan" },
  { value: "pct-desc", label: "Puan azalan" },
  { value: "name", label: "İsim A–Z" },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toLocaleUpperCase("tr");
}

export function Fellows() {
  const navigate = useNavigate();
  const { fellows, scores, bonuses, updateFellow, stages, activities, mentors } = useStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("pct-asc");
  const today = new Date().toISOString().slice(0, 10);

  const rows = useMemo(() => {
    const ql = q.trim().toLocaleLowerCase("tr");
    return fellows
      .map((f) => {
        const total = fellowTotal(scores[f.name], bonuses, f.name);
        const issues = fellowIssues(f.name, stages);
        const mods = SCORE_CATEGORIES.map((c) =>
          moduleSnapshot(f.name, c.code, stages, scores[f.name], activities),
        );
        const sorunMods = mods.filter((m) => m.health === "sorun").length;
        const yolda = mods.filter((m) => m.health === "yolda").length;
        const uni = universityForFellow(f.name);
        const inExam = windowsActiveOn(uni, today).length > 0;
        const mentorName =
          mentors.find((m) => m.fellow === f.name && m.status !== "yapildi")?.mentorName ?? "";
        return {
          ...f,
          total,
          pct: barrierRatio(total),
          low: underBarrier(total),
          issueCount: issues.length,
          sorunMods,
          yolda,
          uni,
          inExam,
          mentorName,
          topIssues: issues.slice(0, 2),
        };
      })
      .filter((f) => {
        if (filter === "low" && !f.low) return false;
        if (filter === "exam" && !f.inExam) return false;
        if (filter === "ontrack" && (f.low || f.issueCount > 0)) return false;
        if (!ql) return true;
        return (
          f.name.toLocaleLowerCase("tr").includes(ql) ||
          f.uni.name.toLocaleLowerCase("tr").includes(ql) ||
          f.uni.short.toLocaleLowerCase("tr").includes(ql) ||
          f.mentorName.toLocaleLowerCase("tr").includes(ql) ||
          (f.department ?? "").toLocaleLowerCase("tr").includes(ql)
        );
      })
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name, "tr");
        if (sort === "pct-desc") return b.pct - a.pct;
        return a.pct - b.pct || b.issueCount - a.issueCount;
      });
  }, [fellows, scores, bonuses, stages, activities, mentors, q, filter, sort, today]);

  const counts = useMemo(() => {
    let low = 0;
    let exam = 0;
    let ontrack = 0;
    for (const f of fellows) {
      const total = fellowTotal(scores[f.name], bonuses, f.name);
      const lowF = underBarrier(total);
      const issues = fellowIssues(f.name, stages).length;
      const inExam = windowsActiveOn(universityForFellow(f.name), today).length > 0;
      if (lowF) low += 1;
      if (inExam) exam += 1;
      if (!lowF && issues === 0) ontrack += 1;
    }
    return { all: fellows.length, low, exam, ontrack };
  }, [fellows, scores, bonuses, stages, today]);

  return (
    <div className="page">
      <PageTitle title="Fellow’lar" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Fellow’lar" }]} />
      <header className="page-head">
        <div>
          <h1>Fellow’lar</h1>
          <p className="lede">
            21 kişiyi ara, filtrele, tek tıkla aç. Baraj altı ve sınavda olanlar hızlıca öne çıksın.
          </p>
        </div>
      </header>

      <div className="fellow-filters" data-tour="fellows-filters">
        <input
          className="input fellow-search"
          placeholder="İsim / üniversite / mentör ara…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Fellow ara"
        />
        <div className="filter-seg" role="tablist" aria-label="Filtre">
          {(
            [
              ["all", `Tümü (${counts.all})`],
              ["low", `Baraj altı (${counts.low})`],
              ["exam", `Sınavda (${counts.exam})`],
              ["ontrack", `Hedefte (${counts.ontrack})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filter === id}
              className={`filter-chip ${filter === id ? "active" : ""}`}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <SelectMenu
          className="sort-select"
          size="sm"
          ariaLabel="Sıralama"
          value={sort}
          options={SORT_OPTS}
          onChange={(v) => setSort(v as Sort)}
        />
      </div>

      {rows.length === 0 ? (
        <p className="muted panel">Eşleşen fellow yok. Filtreyi veya aramayı temizle.</p>
      ) : (
        <div className="fellow-grid" data-tour="fellows-grid">
          {rows.map((f) => {
            const href = `/fellows/${encodeURIComponent(f.name)}`;
            return (
              <article
                key={f.name}
                className={`fellow-card ${f.low || f.issueCount ? "warn" : ""}`}
              >
                <button
                  type="button"
                  className="fellow-card-main"
                  onClick={() => navigate(href)}
                  aria-label={`${f.name} dosyasını aç`}
                >
                  <span className={`fellow-avatar ${f.low ? "danger" : f.issueCount ? "warn" : "ok"}`}>
                    {initials(f.name)}
                  </span>
                  <span className="fellow-card-body">
                    <span className="fellow-name">{f.name}</span>
                    <span className="muted tiny block">
                      {f.uni.short}
                      {f.department && !f.department.includes("araştırılacak")
                        ? ` · ${f.department}`
                        : ""}
                    </span>
                    <span className="fellow-meta">
                      <span className={`badge ${f.low ? "danger" : "ok"}`}>{pctLabel(f.pct)}</span>
                      {f.inExam ? <span className="badge danger">sınav</span> : null}
                      {f.sorunMods > 0 ? (
                        <span className="badge danger">{f.sorunMods} sorunlu</span>
                      ) : null}
                      {f.sorunMods === 0 && !f.low ? (
                        <span className="badge ok">hedefte</span>
                      ) : null}
                    </span>
                    <span
                      className={`score-bar ${f.low ? "danger" : f.pct < 0.9 ? "warn" : ""}`}
                      aria-hidden
                    >
                      <i style={{ width: `${Math.max(4, Math.min(100, Math.round(f.pct * 100)))}%` }} />
                    </span>
                    {f.topIssues.length > 0 ? (
                      <span className="fellow-issues muted tiny">
                        {f.topIssues
                          .map(
                            (i) =>
                              SCORE_CATEGORIES.find((c) => c.code === i.moduleCode)?.label ??
                              i.moduleCode,
                          )
                          .join(" · ")}
                      </span>
                    ) : (
                      <span className="fellow-issues muted tiny">{f.email}</span>
                    )}
                  </span>
                  <span className="fellow-open" aria-hidden>
                    Aç →
                  </span>
                </button>
                <div className="fellow-card-actions">
                  <label className="fellow-status">
                    <span className="sr-only">Durum</span>
                    <SelectMenu
                      size="sm"
                      ariaLabel={`${f.name} durumu`}
                      value={f.status}
                      options={STATUS_OPTS}
                      onChange={(v) =>
                        updateFellow(f.name, {
                          status: v as "aktif" | "uyari" | "mezuniyet",
                        })
                      }
                    />
                  </label>
                  <Link
                    className={`btn sm ${f.low || f.issueCount ? "" : "ghost"}`}
                    to={`/mail?fellow=${encodeURIComponent(f.name)}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Mail
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
