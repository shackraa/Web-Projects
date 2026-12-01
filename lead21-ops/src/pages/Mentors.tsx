import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { useToast } from "../components/Toast";
import { FELLOWS_10, type MentorKind, type MentorStatus } from "../data/seed";
import { universityForFellow } from "../data/examWeeks";
import { formatTrDate } from "../lib/dates";
import { useStore } from "../state";

const STATUS_LABEL: Record<MentorStatus, string> = {
  bekliyor: "Bekliyor",
  eslesti: "Eşleşti",
  planlandi: "Planlı",
  yapildi: "Yapıldı",
  sorun: "Sorun",
};

type QuickFilter = "all" | "late" | "udy" | "lm" | "done";

export function MentorsPage() {
  const toast = useToast();
  const { mentors, setMentorStatus } = useStore();
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [q, setQ] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const late = mentors.filter(
      (m) => m.status !== "yapildi" && (m.status === "sorun" || m.targetAt < today),
    ).length;
    const planned = mentors.filter(
      (m) => m.status === "planlandi" || m.status === "eslesti" || m.status === "bekliyor",
    ).length;
    const done = mentors.filter((m) => m.status === "yapildi").length;
    return { late, planned, done, total: mentors.length };
  }, [mentors, today]);

  const rows = useMemo(() => {
    const ql = q.trim().toLocaleLowerCase("tr");
    return mentors
      .filter((m) => {
        const late = m.status !== "yapildi" && (m.status === "sorun" || m.targetAt < today);
        if (filter === "late") return late;
        if (filter === "udy") return m.kind === "UDY";
        if (filter === "lm") return m.kind === "LM";
        if (filter === "done") return m.status === "yapildi";
        return true;
      })
      .filter((m) => {
        if (!ql) return true;
        return (
          m.fellow.toLocaleLowerCase("tr").includes(ql) ||
          m.mentorName.toLocaleLowerCase("tr").includes(ql) ||
          m.kind.toLocaleLowerCase("tr").includes(ql) ||
          (m.note ?? "").toLocaleLowerCase("tr").includes(ql)
        );
      })
      .sort((a, b) => {
        const rank = (s: MentorStatus) =>
          s === "sorun" ? 0 : s === "planlandi" || s === "bekliyor" ? 1 : s === "eslesti" ? 2 : 3;
        return rank(a.status) - rank(b.status) || a.targetAt.localeCompare(b.targetAt);
      });
  }, [mentors, filter, q, today]);

  return (
    <div className="page">
      <PageTitle title="Mentörler" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Mentörler" }]} />
      <header className="page-head">
        <div>
          <h1>Mentörler</h1>
          <p className="lede">
            Geciken ve sorunlu eşleşmeleri kapat. LM / UDY / SM / Global hedefleri Nisan–Ekim–Ocak.
          </p>
        </div>
        <div className="stat-pills">
          <div className="stat">
            <span className="stat-label">Geciken</span>
            <strong className={stats.late ? "warn" : "ok"}>{stats.late}</strong>
          </div>
          <div className="stat">
            <span className="stat-label">Planlı</span>
            <strong>{stats.planned}</strong>
          </div>
          <div className="stat">
            <span className="stat-label">Tamamlandı</span>
            <strong className="ok">{stats.done}</strong>
          </div>
        </div>
      </header>

      <div className="queue-toolbar">
        <input
          className="input fellow-search"
          placeholder="Fellow / mentör ara…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Mentör ara"
        />
        <div className="filter-seg" role="tablist" aria-label="Hızlı filtre">
          {(
            [
              ["all", `Tümü (${stats.total})`],
              ["late", `Gecikenler (${stats.late})`],
              ["udy", "UDY"],
              ["lm", "LM"],
              ["done", `Tamamlandı (${stats.done})`],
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
      </div>

      {rows.length === 0 ? (
        <p className="panel muted">
          Filtreye uyan mentör kaydı yok.{" "}
          <button type="button" className="btn ghost sm" onClick={() => setFilter("all")}>
            Tümünü göster
          </button>
        </p>
      ) : (
        <div className="table-wrap" data-tour="mentors-table">
          <table className="table mentors-table">
            <thead>
              <tr>
                <th>Fellow</th>
                <th>Tür</th>
                <th>Mentör</th>
                <th>Pipeline</th>
                <th>Hedef</th>
                <th>Durum</th>
                <th>Not</th>
                <th>Aksiyon</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const late = m.status !== "yapildi" && m.targetAt < today;
                const urgent = m.status === "sorun" || late;
                const uni = universityForFellow(m.fellow);
                return (
                  <tr key={m.id} className={urgent ? "row-warn" : undefined}>
                    <td>
                      <Link className="name-link" to={`/fellows/${encodeURIComponent(m.fellow)}`}>
                        {m.fellow}
                      </Link>
                      {uni.short !== "—" ? (
                        <span className="muted tiny block mentor-uni">{uni.short}</span>
                      ) : null}
                    </td>
                    <td>
                      <span className="badge">{m.kind}</span>
                    </td>
                    <td>{m.mentorName}</td>
                    <td>
                      <span className="pipeline-pill">
                        {m.pipeline === "dogrudan" ? "Doğrudan" : "İletişimci"}
                      </span>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span className="mono tiny">{formatTrDate(m.targetAt)}</span>
                        {late ? <span className="badge warn">Gecikti</span> : null}
                      </div>
                    </td>
                    <td>
                      <select
                        className={`select sm status-select status-${m.status}`}
                        value={m.status}
                        onChange={(e) => {
                          setMentorStatus(m.id, e.target.value as MentorStatus, {
                            note: e.target.value === "sorun" ? m.note || "Sorun" : m.note,
                          });
                          toast.push("Mentör durumu güncellendi");
                        }}
                        aria-label={`${m.fellow} durumu`}
                      >
                        {(Object.keys(STATUS_LABEL) as MentorStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="tiny mentor-note">{m.note || "—"}</td>
                    <td>
                      <div className="mentor-actions">
                        {m.status !== "yapildi" && (
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => {
                              setMentorStatus(m.id, "yapildi");
                              toast.push("Mentör görüşmesi tamamlandı");
                            }}
                          >
                            Yapıldı
                          </button>
                        )}
                        <Link
                          className={`btn sm ${urgent ? "" : "ghost"}`}
                          to={`/mail?fellow=${encodeURIComponent(m.fellow)}&chain=mentor-mario`}
                        >
                          Mail
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="muted tiny mt">
        {FELLOWS_10.length} fellow · {mentors.length} eşleşme kaydı (1. + 2. görüşme).
      </p>
    </div>
  );
}
