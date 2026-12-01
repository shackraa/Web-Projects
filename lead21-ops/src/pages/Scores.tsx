import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BonusTip } from "../components/BonusTip";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { useToast } from "../components/Toast";
import { FELLOWS_10, SCORE_CATEGORIES, TOTAL_IDEAL } from "../data/seed";
import {
  barrierRatio,
  bonusTotal,
  exportCsv,
  fellowTotal,
  pctLabel,
  teamAverage,
  underBarrier,
} from "../lib/scoring";
import { useStore } from "../state";

type Filter = "all" | "low" | "ontrack";

export function Scores() {
  const toast = useToast();
  const { scores, bonuses, setScore, addBonus, removeBonus } = useStore();
  const [fellow, setFellow] = useState<string>(FELLOWS_10[0]);
  const [points, setPoints] = useState("5");
  const [reason, setReason] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const avg = teamAverage(scores, bonuses, FELLOWS_10);

  const rows = useMemo(() => {
    const ql = q.trim().toLocaleLowerCase("tr");
    return FELLOWS_10.map((f) => {
      const total = fellowTotal(scores[f], bonuses, f);
      return {
        name: f,
        total,
        bonus: bonusTotal(bonuses, f),
        pct: barrierRatio(total),
        low: underBarrier(total),
      };
    })
      .filter((r) => {
        if (filter === "low" && !r.low) return false;
        if (filter === "ontrack" && r.low) return false;
        if (!ql) return true;
        return r.name.toLocaleLowerCase("tr").includes(ql);
      })
      .sort((a, b) => a.total - b.total);
  }, [scores, bonuses, filter, q]);

  const counts = useMemo(() => {
    let low = 0;
    for (const f of FELLOWS_10) {
      if (underBarrier(fellowTotal(scores[f], bonuses, f))) low += 1;
    }
    return { all: FELLOWS_10.length, low, ontrack: FELLOWS_10.length - low };
  }, [scores, bonuses]);

  function download() {
    const csv = exportCsv(FELLOWS_10, scores, bonuses);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lead21-puan.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <PageTitle title="Puan Durumu" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Puan Durumu" }]} />
      <header className="page-head">
        <div>
          <h1>Puan Durumu</h1>
          <p className="lede">
            Erşen Excel canlı Skor. Gerçekleşen toplam / yıl sonu ideal{" "}
            <strong>{TOTAL_IDEAL}</strong> · ekip ort. <strong>{Math.round(avg)}</strong> · baraj
            %80 (bonus hariç).
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            className="btn"
            onClick={() => {
              download();
              toast.push("CSV indirildi");
            }}
          >
            CSV indir
          </button>
        </div>
      </header>

      <div className="queue-toolbar mb">
        <input
          className="input fellow-search"
          placeholder="Fellow ara…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Puan tablosunda ara"
        />
        <div className="filter-seg" role="tablist" aria-label="Puan filtresi">
          {(
            [
              ["all", `Tümü (${counts.all})`],
              ["low", `Baraj altı (${counts.low})`],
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
      </div>

      <section className="panel mb">
        <h2>Bonus ekle</h2>
        <form
          className="form-row"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(points);
            if (!reason.trim() || !Number.isFinite(n) || n === 0) {
              toast.push("Puan ve neden gerekli", "warn");
              return;
            }
            addBonus(fellow, n, reason.trim());
            setReason("");
            toast.push(`${fellow} için +${n} bonus kaydedildi`);
          }}
        >
          <select className="select" value={fellow} onChange={(e) => setFellow(e.target.value)}>
            {FELLOWS_10.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <input
            className="input num"
            type="number"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
          <input
            className="input grow"
            placeholder="Neden? (ör. demo day ekstra)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button className="btn" type="submit">
            Kaydet
          </button>
        </form>
        {bonuses.length > 0 && (
          <ul className="list compact">
            {bonuses.map((b) => (
              <li key={b.id}>
                <span>
                  <strong>{b.fellow}</strong> +{b.points} — {b.reason}
                </span>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => {
                    removeBonus(b.id);
                    toast.push("Bonus silindi", "warn");
                  }}
                >
                  Sil
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="table-wrap scroll-x" data-tour="scores-table">
        <table className="table dense sticky-first">
          <thead>
            <tr>
              <th>Fellow</th>
              <th>Toplam</th>
              <th>Bonus</th>
              <th>%</th>
              {SCORE_CATEGORIES.map((c) => (
                <th key={c.code} title={`İdeal ${c.ideal}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className={r.low ? "row-warn" : undefined}>
                <td className="sticky-col">
                  <Link className="name-link" to={`/fellows/${encodeURIComponent(r.name)}`}>
                    {r.name}
                  </Link>
                </td>
                <td className="mono">{r.total}</td>
                <td>
                  <BonusTip bonuses={bonuses.filter((b) => b.fellow === r.name)}>
                    {r.bonus || "—"}
                  </BonusTip>
                </td>
                <td>
                  <span className={`badge ${r.low ? "danger" : "ok"}`}>{pctLabel(r.pct)}</span>
                  <span
                    className={`score-bar ${r.low ? "danger" : r.pct < 0.9 ? "warn" : ""}`}
                    aria-hidden
                  >
                    <i style={{ width: `${Math.max(4, Math.min(100, Math.round(r.pct * 100)))}%` }} />
                  </span>
                </td>
                {SCORE_CATEGORIES.map((c) => (
                  <td key={c.code}>
                    <input
                      className="input cell"
                      type="number"
                      min={0}
                      value={scores[r.name]?.[c.code] ?? 0}
                      onChange={(e) => setScore(r.name, c.code, Number(e.target.value))}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="muted tiny mt">
        Tutarsızlık notu: SLJ sheet 119 / ana 110; Kariyer 59 / 54; Finansal 62 / 48; LEAD Talks 42 /
        30. Panel varsayılanı ana kart.
      </p>
    </div>
  );
}
