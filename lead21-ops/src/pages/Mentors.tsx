import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { Check } from "../components/Check";
import { PageTitle } from "../components/PageTitle";
import { useToast } from "../components/Toast";
import { FELLOWS_10, type MentorKind, type MentorStatus } from "../data/seed";
import { formatTrDate } from "../lib/dates";
import { useStore } from "../state";

const KINDS: MentorKind[] = ["LM", "UDY", "SM", "Global"];

export function MentorsPage() {
  const toast = useToast();
  const { mentors, setMentorStatus, fellows } = useStore();
  const [kind, setKind] = useState<MentorKind | "hepsi">("hepsi");
  const [onlyOpen, setOnlyOpen] = useState(true);
  const today = new Date().toISOString().slice(0, 10);

  const rows = useMemo(() => {
    return mentors
      .filter((m) => (kind === "hepsi" ? true : m.kind === kind))
      .filter((m) => {
        if (!onlyOpen) return true;
        return m.status !== "yapildi";
      })
      .sort((a, b) => {
        const rank = (s: MentorStatus) =>
          s === "sorun" ? 0 : s === "planlandi" || s === "bekliyor" ? 1 : s === "eslesti" ? 2 : 3;
        return rank(a.status) - rank(b.status) || a.targetAt.localeCompare(b.targetAt);
      });
  }, [mentors, kind, onlyOpen]);

  const stats = useMemo(() => {
    const open = mentors.filter((m) => m.status !== "yapildi").length;
    const sorun = mentors.filter((m) => m.status === "sorun").length;
    const late = mentors.filter(
      (m) => m.status !== "yapildi" && m.status !== "sorun" && m.targetAt < today,
    ).length;
    return { open, sorun, late, total: mentors.length };
  }, [mentors, today]);

  return (
    <div className="page">
      <PageTitle title="Mentörler" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Mentörler" }]} />
      <header className="page-head">
        <div>
          <h1>Mentörler</h1>
          <p className="lede">
            Şimdi: sorunlu ve geciken eşleşmeleri kapat. LM / UDY / SM / Global hedefleri
            Nisan–Ekim–Ocak.
          </p>
        </div>
        <div className="stat-pills">
          <div className="stat">
            <span className="stat-label">Açık</span>
            <strong>{stats.open}</strong>
          </div>
          <div className="stat">
            <span className="stat-label">Sorun</span>
            <strong className={stats.sorun ? "danger" : "ok"}>{stats.sorun}</strong>
          </div>
          <div className="stat">
            <span className="stat-label">Geciken</span>
            <strong className={stats.late ? "warn" : "ok"}>{stats.late}</strong>
          </div>
        </div>
      </header>

      <div className="toolbar">
        <select
          className="select"
          value={kind}
          onChange={(e) => setKind(e.target.value as MentorKind | "hepsi")}
        >
          <option value="hepsi">Tüm türler</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <Check
          checked={onlyOpen}
          onChange={setOnlyOpen}
          label="Sadece açık / sorun"
        />
      </div>

      {rows.length === 0 ? (
        <p className="panel muted">
          Filtreye uyan mentör kaydı yok.{" "}
          <button type="button" className="btn ghost sm" onClick={() => setOnlyOpen(false)}>
            Tümünü göster
          </button>
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table dense">
            <thead>
              <tr>
                <th>Fellow</th>
                <th>Tür</th>
                <th>Mentör</th>
                <th>Pipeline</th>
                <th>Hedef</th>
                <th>Durum</th>
                <th>Not</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const late = m.status !== "yapildi" && m.targetAt < today;
                const urgent = m.status === "sorun" || late;
                return (
                  <tr key={m.id} className={urgent ? "row-warn" : undefined}>
                    <td>
                      <Link className="name-link" to={`/fellows/${encodeURIComponent(m.fellow)}`}>
                        {m.fellow}
                      </Link>
                      <span className="muted block tiny">
                        uyarı ×{fellows.find((f) => f.name === m.fellow)?.warnCount ?? 0}
                      </span>
                    </td>
                    <td>
                      <span className="badge">{m.kind}</span>
                    </td>
                    <td>{m.mentorName}</td>
                    <td className="tiny">
                      {m.pipeline === "dogrudan" ? "doğrudan" : "iletişimci"}
                    </td>
                    <td className="mono tiny">
                      <span>{formatTrDate(m.targetAt)}</span>
                      {late ? <span className="badge warn">gecikti</span> : null}
                    </td>
                    <td>
                      <select
                        className="select sm"
                        value={m.status}
                        onChange={(e) => {
                          setMentorStatus(m.id, e.target.value as MentorStatus, {
                            note: e.target.value === "sorun" ? m.note || "Sorun" : m.note,
                          });
                          toast.push("Mentör durumu güncellendi");
                        }}
                      >
                        <option value="bekliyor">bekliyor</option>
                        <option value="eslesti">eşleşti</option>
                        <option value="planlandi">planlandı</option>
                        <option value="yapildi">yapıldı</option>
                        <option value="sorun">sorun</option>
                      </select>
                    </td>
                    <td className="tiny">{m.note || "—"}</td>
                    <td className="mentor-actions">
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
