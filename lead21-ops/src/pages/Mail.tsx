import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { FELLOWS_10, MAIL_CHAINS, MAIL_TEMPLATES, PLAN_ITEMS, TOTAL_IDEAL } from "../data/seed";
import { universityForFellow } from "../data/examWeeks";
import { mailCountForFellow, mailCountLabel } from "../lib/mailCount";
import { fillTemplate, fellowsMissing } from "../lib/plan";
import { barrierRatio, fellowTotal, pctLabel, underBarrier } from "../lib/scoring";
import { formatTrDate } from "../lib/dates";
import { useStore } from "../state";

type RecipFilter = "all" | "baraj" | "mentor";

export function MailPage() {
  const { fellows, activities, mailLog, addMailLog, scores, bonuses, mentors } = useStore();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"zincir" | "tek">("zincir");
  const [chainId, setChainId] = useState(MAIL_CHAINS[0].id);
  const [stepLevel, setStepLevel] = useState(1);
  const [templateId, setTemplateId] = useState<string>(MAIL_TEMPLATES[0].id);
  const [planId, setPlanId] = useState(PLAN_ITEMS[0]?.id ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<"ok" | "warn" | "danger">("ok");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<RecipFilter>("all");

  const chain = MAIL_CHAINS.find((c) => c.id === chainId) ?? MAIL_CHAINS[0];
  const step = chain.steps.find((s) => s.level === stepLevel) ?? chain.steps[0];
  const tpl = MAIL_TEMPLATES.find((t) => t.id === templateId) ?? MAIL_TEMPLATES[0];
  const plan = PLAN_ITEMS.find((p) => p.id === planId);
  const today = new Date().toISOString().slice(0, 10);

  const missingForPlan = useMemo(
    () => (planId ? fellowsMissing(activities, planId) : []),
    [activities, planId],
  );

  const mentorLate = useMemo(() => {
    const set = new Set<string>();
    for (const m of mentors) {
      if (m.status !== "yapildi" && (m.status === "sorun" || m.targetAt < today)) {
        set.add(m.fellow);
      }
    }
    return set;
  }, [mentors, today]);

  const recipients = useMemo(() => {
    const ql = q.trim().toLocaleLowerCase("tr");
    return FELLOWS_10.filter((f) => {
      const low = underBarrier(fellowTotal(scores[f], bonuses, f));
      if (filter === "baraj" && !low) return false;
      if (filter === "mentor" && !mentorLate.has(f)) return false;
      if (!ql) return true;
      const meta = fellows.find((x) => x.name === f);
      return (
        f.toLocaleLowerCase("tr").includes(ql) ||
        (meta?.email ?? "").toLocaleLowerCase("tr").includes(ql)
      );
    });
  }, [q, filter, scores, bonuses, fellows, mentorLate]);

  useEffect(() => {
    const fellow = params.get("fellow");
    const chainQ = params.get("chain");
    const planQ = params.get("plan");
    if (fellow) setSelected([decodeURIComponent(fellow)]);
    if (chainQ && MAIL_CHAINS.some((c) => c.id === chainQ)) {
      setChainId(chainQ);
      setMode("zincir");
    }
    if (planQ && PLAN_ITEMS.some((p) => p.id === planQ)) setPlanId(planQ);
  }, [params]);

  function applyContent(toFellow?: string) {
    const isim = toFellow ?? selected[0] ?? "Fellow";
    const vars = {
      isim,
      kalem: plan?.title,
      deadline: plan?.due,
    };
    if (mode === "zincir") {
      setSubject(fillTemplate(step.subject, vars));
      setBody(fillTemplate(step.body, vars));
    } else {
      setSubject(fillTemplate(tpl.subject, vars));
      setBody(fillTemplate(tpl.body, vars));
    }
  }

  useEffect(() => {
    applyContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, chainId, stepLevel, templateId, planId, selected[0]]);

  function toggle(name: string) {
    setSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  }

  const lastSentForSelected = useMemo(() => {
    if (selected.length !== 1) return null;
    const name = selected[0];
    return (
      mailLog.find((m) => m.to.some((t) => t.includes(name) || fellows.find((f) => f.name === name)?.email === t)) ??
      null
    );
  }, [mailLog, selected, fellows]);

  const selectedSendCount = useMemo(() => {
    if (selected.length !== 1) return null;
    const name = selected[0];
    const email = fellows.find((f) => f.name === name)?.email;
    return mailCountForFellow(mailLog, name, email);
  }, [mailLog, selected, fellows]);

  async function send() {
    if (!selected.length) {
      setMsg("Alıcı seç.");
      setMsgTone("warn");
      return;
    }
    setBusy(true);
    setMsg("");
    const payloads = selected.map((name) => {
      const meta = fellows.find((f) => f.name === name);
      const vars = {
        isim: name,
        kalem: plan?.title,
        deadline: plan?.due,
      };
      const sub =
        subject.trim() ||
        (mode === "zincir" ? fillTemplate(step.subject, vars) : fillTemplate(tpl.subject, vars));
      const bod =
        body.trim() ||
        (mode === "zincir" ? fillTemplate(step.body, vars) : fillTemplate(tpl.body, vars));
      return {
        to: meta?.email ?? `${name}@ornek.lead21`,
        name,
        subject: sub.includes("{isim}") ? fillTemplate(sub, vars) : sub,
        body: bod.includes("{isim}") ? fillTemplate(bod, vars) : bod,
      };
    });

    try {
      const res = await fetch("/api/send-mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payloads }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        mode?: string;
        detail?: string;
      };
      const sendMode =
        data.mode === "gonderildi" ? "gonderildi" : data.ok === false ? "hata" : "ornek";
      for (const p of payloads) {
        addMailLog({
          at: new Date().toISOString(),
          to: [p.to],
          subject: p.subject,
          body: p.body,
          mode: sendMode,
          detail:
            (mode === "zincir" ? `${chain.label} · seviye ${step.level}` : undefined) ??
            data.detail,
        });
      }
      if (sendMode === "gonderildi") {
        setMsgTone("ok");
        setMsg(`${payloads.length} mail gönderildi.`);
      } else if (sendMode === "hata") {
        setMsgTone("danger");
        setMsg(`Gönderim hatası: ${data.detail ?? res.status}`);
      } else {
        setMsgTone("warn");
        setMsg(`${payloads.length} mail örnek moda kaydedildi (canlı gönderim kapalı).`);
      }
    } catch (e) {
      for (const p of payloads) {
        addMailLog({
          at: new Date().toISOString(),
          to: [p.to],
          subject: p.subject,
          body: p.body,
          mode: "ornek",
          detail: String(e),
        });
      }
      setMsgTone("warn");
      setMsg("Örnek log kaydedildi — canlı gönderim şu an kapalı.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageTitle title="Mail zinciri" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Mail zinciri" }]} />
      <header className="page-head">
        <div>
          <h1>Mail zinciri</h1>
          <p className="lede">
            Alıcı seç, şablonu kontrol et, gönder. Son gönderimler aşağıda loglanır.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            className={`chip ${mode === "zincir" ? "active" : ""}`}
            onClick={() => setMode("zincir")}
          >
            Aşamalı zincir
          </button>
          <button
            type="button"
            className={`chip ${mode === "tek" ? "active" : ""}`}
            onClick={() => setMode("tek")}
          >
            Hazır şablon
          </button>
        </div>
      </header>

      <div className="grid-2">
        <section className="panel">
          <h2>Alıcılar</h2>
          <div className="queue-toolbar">
            <input
              className="input fellow-search"
              placeholder="İsim ara…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Alıcı ara"
            />
            <div className="filter-seg" role="tablist" aria-label="Alıcı filtresi">
              {(
                [
                  ["all", "Tümü"],
                  ["baraj", "Baraj altı"],
                  ["mentor", "Mentör geciken"],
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
          <div className="toolbar wrap">
            <button
              type="button"
              className="chip"
              onClick={() => setSelected([...missingForPlan])}
              disabled={!missingForPlan.length}
            >
              Bu kalemde eksikler ({missingForPlan.length})
            </button>
            <button type="button" className="chip" onClick={() => setSelected([...recipients])}>
              Görünenleri seç
            </button>
            <button type="button" className="chip" onClick={() => setSelected([])}>
              Temizle
            </button>
          </div>
          <div className="recipient-grid">
            {recipients.map((f) => {
              const meta = fellows.find((x) => x.name === f);
              const on = selected.includes(f);
              const tot = fellowTotal(scores[f], bonuses, f);
              const low = underBarrier(tot);
              const uni = universityForFellow(f);
              return (
                <label key={f} className={`recipient-card ${on ? "on" : ""}`}>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() => toggle(f)}
                  />
                  <span className={`tick ${on ? "on" : ""}`} aria-hidden>
                    {on ? "✓" : ""}
                  </span>
                  <span className="recipient-body">
                    <span className="recipient-name">{f}</span>
                    <span className="muted tiny">
                      {uni.short !== "—" ? uni.short : "—"} · {tot}/{TOTAL_IDEAL} (
                      {pctLabel(barrierRatio(tot))})
                      {low ? " · baraj altı" : ""}
                      {mentorLate.has(f) ? " · mentör geciken" : ""}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {recipients.length === 0 && <p className="muted">Eşleşen fellow yok.</p>}
        </section>

        <section className="panel">
          <h2>{mode === "zincir" ? "Zincir seviyesi" : "Şablon"}</h2>
          {selected.length === 1 && (
            <p className="mail-preview-head muted tiny" data-mail-total={selectedSendCount ?? 0}>
              Seçili: <strong className="text-strong">{selected[0]}</strong>
              {" · "}
              <strong className="text-strong">
                Toplam gönderim: {selectedSendCount ?? 0}
              </strong>
              {lastSentForSelected
                ? ` · son ${formatTrDate(lastSentForSelected.at.slice(0, 10))}`
                : " · henüz gönderim yok"}
            </p>
          )}
          <div className="form-col">
            {mode === "zincir" ? (
              <>
                <select
                  className="select"
                  value={chainId}
                  onChange={(e) => setChainId(e.target.value)}
                >
                  {MAIL_CHAINS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <div className="mario-steps">
                  {chain.steps.map((s) => (
                    <button
                      key={s.level}
                      type="button"
                      className={`mario-step ${stepLevel === s.level ? "active" : ""}`}
                      onClick={() => setStepLevel(s.level)}
                    >
                      <span className="mario-lvl">Seviye {s.level}</span>
                      {s.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <select
                className="select"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                {MAIL_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            )}
            <select className="select" value={planId} onChange={(e) => setPlanId(e.target.value)}>
              {PLAN_ITEMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {formatTrDate(p.due)} — {p.title}
                </option>
              ))}
            </select>
            <button type="button" className="btn ghost" onClick={() => applyContent()}>
              Metni şablondan yenile
            </button>
            <input
              className="input"
              placeholder="Konu"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <textarea
              className="textarea"
              rows={10}
              placeholder="Gövde"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <button
              type="button"
              className="btn mail-send"
              disabled={busy}
              onClick={send}
              data-tour="mail-send"
            >
              {busy ? "Gönderiliyor…" : "Gönder"}
            </button>
            {msg && <p className={`send-banner ${msgTone}`}>{msg}</p>}
          </div>
        </section>
      </div>

      <section className="panel mt" data-tour="mail-log">
        <div className="panel-head">
          <h2>Gönderim logu</h2>
          {selected.length === 1 && selectedSendCount != null ? (
            <p className="muted tiny" data-mail-total={selectedSendCount}>
              {selected[0]} · Toplam gönderim: {selectedSendCount} ({mailCountLabel(selectedSendCount)})
            </p>
          ) : (
            <p className="muted tiny">Tüm log · {mailLog.length} kayıt</p>
          )}
        </div>
        {mailLog.length === 0 ? (
          <p className="muted">Henüz yok.</p>
        ) : (
          <ul className="list">
            {(selected.length === 1
              ? mailLog.filter((m) => {
                  const name = selected[0];
                  const email = fellows.find((f) => f.name === name)?.email;
                  return m.to.some(
                    (t) => t === email || t.toLocaleLowerCase("tr").includes(name.toLocaleLowerCase("tr")),
                  );
                })
              : mailLog
            )
              .slice(0, 20)
              .map((m) => (
              <li key={m.id}>
                <div>
                  <strong>{m.subject}</strong>
                  <span className="muted block tiny">
                    {formatTrDate(m.at.slice(0, 10))} · {m.to.join(", ")}
                    {m.detail ? ` · ${m.detail}` : ""}
                  </span>
                </div>
                <span
                  className={`badge ${m.mode === "gonderildi" ? "ok" : m.mode === "hata" ? "danger" : "warn"}`}
                >
                  {m.mode === "gonderildi" ? "gönderildi" : m.mode === "hata" ? "hata" : "örnek"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
