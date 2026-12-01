import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { SelectMenu } from "../components/SelectMenu";
import { useToast } from "../components/Toast";
import { FELLOWS_10, type MentorMatch, type MentorStatus } from "../data/seed";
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

const STATUS_OPTS = (Object.keys(STATUS_LABEL) as MentorStatus[]).map((s) => ({
  value: s,
  label: STATUS_LABEL[s],
}));

type QuickFilter = "all" | "late" | "udy" | "lm" | "done";

type FellowGroup = {
  fellow: string;
  items: MentorMatch[];
  late: number;
  done: number;
  kinds: string[];
};

export function MentorsPage() {
  const toast = useToast();
  const { mentors, setMentorStatus } = useStore();
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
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

  const groups = useMemo(() => {
    const ql = q.trim().toLocaleLowerCase("tr");
    const filtered = mentors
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

    const map = new Map<string, MentorMatch[]>();
    for (const m of filtered) {
      const list = map.get(m.fellow) ?? [];
      list.push(m);
      map.set(m.fellow, list);
    }

    const out: FellowGroup[] = [];
    for (const fellow of FELLOWS_10) {
      const items = map.get(fellow);
      if (!items?.length) continue;
      const late = items.filter(
        (m) => m.status !== "yapildi" && (m.status === "sorun" || m.targetAt < today),
      ).length;
      const done = items.filter((m) => m.status === "yapildi").length;
      const kinds = [...new Set(items.map((m) => m.kind))];
      out.push({ fellow, items, late, done, kinds });
    }
    // Any fellow not in FELLOWS_10 order
    for (const [fellow, items] of map) {
      if (out.some((g) => g.fellow === fellow)) continue;
      const late = items.filter(
        (m) => m.status !== "yapildi" && (m.status === "sorun" || m.targetAt < today),
      ).length;
      const done = items.filter((m) => m.status === "yapildi").length;
      const kinds = [...new Set(items.map((m) => m.kind))];
      out.push({ fellow, items, late, done, kinds });
    }
    return out;
  }, [mentors, filter, q, today]);

  const allOpen = groups.length > 0 && groups.every((g) => open[g.fellow]);

  function toggleFellow(fellow: string) {
    setOpen((prev) => ({ ...prev, [fellow]: !prev[fellow] }));
  }

  function setAll(expanded: boolean) {
    const next: Record<string, boolean> = {};
    for (const g of groups) next[g.fellow] = expanded;
    setOpen(next);
  }

  return (
    <div className="page">
      <PageTitle title="Mentörler" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Mentörler" }]} />
      <header className="page-head">
        <div>
          <h1>Mentörler</h1>
          <p className="lede">
            Her fellow tek satırda; tıkla, mentör dallarını aç. LM / UDY / SM / Global hedefleri
            Nisan–Ekim–Ocak.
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
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => setAll(!allOpen)}
          disabled={!groups.length}
        >
          {allOpen ? "Tümünü kapat" : "Tümünü aç"}
        </button>
      </div>

      {groups.length === 0 ? (
        <p className="panel muted">
          Filtreye uyan mentör kaydı yok.{" "}
          <button type="button" className="btn ghost sm" onClick={() => setFilter("all")}>
            Tümünü göster
          </button>
        </p>
      ) : (
        <div className="mentor-tree" data-tour="mentors-table">
          {groups.map((g) => {
            const isOpen = !!open[g.fellow];
            const uni = universityForFellow(g.fellow);
            return (
              <section
                key={g.fellow}
                className={`mentor-fellow ${isOpen ? "open" : ""} ${g.late ? "has-late" : ""}`}
                data-fellow={g.fellow}
              >
                <button
                  type="button"
                  className="mentor-fellow-head"
                  aria-expanded={isOpen}
                  onClick={() => toggleFellow(g.fellow)}
                >
                  <span className="mentor-chevron" aria-hidden>
                    {isOpen ? "▾" : "▸"}
                  </span>
                  <span className="mentor-fellow-main">
                    <span className="mentor-fellow-name">{g.fellow}</span>
                    {uni.short !== "—" ? (
                      <span className="muted tiny">{uni.short}</span>
                    ) : null}
                  </span>
                  <span className="mentor-fellow-meta">
                    <span className="muted tiny">
                      {g.items.length} mentör · {g.late ? `${g.late} gecikti` : "gecikme yok"} /{" "}
                      {g.done} tamamlandı
                    </span>
                    <span className="mentor-kind-row">
                      {g.kinds.map((k) => (
                        <span key={k} className="badge">
                          {k}
                        </span>
                      ))}
                    </span>
                  </span>
                  <Link
                    className="btn ghost sm mentor-file-link"
                    to={`/fellows/${encodeURIComponent(g.fellow)}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Dosya
                  </Link>
                </button>

                {isOpen ? (
                  <ul className="mentor-branches" aria-label={`${g.fellow} mentörleri`}>
                    {g.items.map((m) => {
                      const late = m.status !== "yapildi" && m.targetAt < today;
                      const urgent = m.status === "sorun" || late;
                      return (
                        <li
                          key={m.id}
                          className={`mentor-branch ${urgent ? "urgent" : ""}`}
                          data-mentor-id={m.id}
                        >
                          <span className="mentor-branch-rail" aria-hidden />
                          <div className="mentor-branch-grid">
                            <div>
                              <span className="muted tiny block">Tür</span>
                              <span className="badge">{m.kind}</span>
                            </div>
                            <div>
                              <span className="muted tiny block">Mentör</span>
                              <strong>{m.mentorName}</strong>
                            </div>
                            <div>
                              <span className="muted tiny block">Pipeline</span>
                              <span className="pipeline-pill">
                                {m.pipeline === "dogrudan" ? "Doğrudan" : "İletişimci"}
                              </span>
                            </div>
                            <div>
                              <span className="muted tiny block">Hedef</span>
                              <span className="mono tiny">{formatTrDate(m.targetAt)}</span>
                              {late ? <span className="badge warn">Gecikti</span> : null}
                            </div>
                            <div>
                              <span className="muted tiny block">Durum</span>
                              <SelectMenu
                                size="sm"
                                className={`status-select status-${m.status}`}
                                ariaLabel={`${m.fellow} · ${m.kind} durumu`}
                                value={m.status}
                                options={STATUS_OPTS}
                                onChange={(v) => {
                                  setMentorStatus(m.id, v as MentorStatus, {
                                    note: v === "sorun" ? m.note || "Sorun" : m.note,
                                  });
                                  toast.push("Mentör durumu güncellendi");
                                }}
                              />
                            </div>
                            <div className="mentor-branch-note">
                              <span className="muted tiny block">Not</span>
                              <span className="tiny">{m.note || "—"}</span>
                            </div>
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
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>
            );
          })}
        </div>
      )}

      <p className="muted tiny mt">
        {groups.length} fellow · {mentors.length} eşleşme kaydı (1. + 2. görüşme).
      </p>
    </div>
  );
}
