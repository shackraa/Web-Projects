import {
  formatExamRange,
  type ExamConfidence,
  type ExamWindow,
} from "../data/examWeeks";

const CONF: Record<ExamConfidence, string> = {
  kesin: "kesin",
  tahmini: "tahmini",
  bilinmiyor: "bilinmiyor",
};

export function ExamBadge({
  window: w,
  conflict,
}: {
  window: ExamWindow;
  conflict?: boolean;
}) {
  return (
    <span
      className={`exam-badge ${w.kind} ${conflict ? "conflict" : ""} conf-${w.confidence}`}
      title={[w.note, w.sourceUrl].filter(Boolean).join(" · ")}
    >
      <span className="exam-badge-kind">{w.label}</span>
      <span className="exam-badge-range">{formatExamRange(w)}</span>
      <span className="exam-badge-conf">{CONF[w.confidence]}</span>
    </span>
  );
}

export function ExamEmpty({ reason }: { reason?: string }) {
  return (
    <span className="exam-badge empty conf-bilinmiyor">
      <span className="exam-badge-kind">Sınav haftası</span>
      <span className="exam-badge-range">{reason ?? "bilinmiyor — araştırılacak"}</span>
    </span>
  );
}
