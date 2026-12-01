import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const TOUR_SEEN_KEY = "lead21-tour-seen-v1";
const TOUR_INVITE_KEY = "lead21-tour-invite-v1";

type Step = {
  route: string;
  pageLabel: string;
  target: string;
  title: string;
  what: string;
  how: string;
};

const STEPS: Step[] = [
  {
    route: "/",
    pageLabel: "Bu ay",
    target: "[data-tour='home-queue']",
    title: "Bu ay & Müdahale",
    what: "Aylık odaklar ve baraj altı fellow’lar burada toplanır.",
    how: "Erşen ay seçer, arar/filtreler ve Müdahale kuyruğundan mail veya detaya gider.",
  },
  {
    route: "/puan",
    pageLabel: "Puan Durumu",
    target: "[data-tour='scores-table']",
    title: "Puan Durumu",
    what: "21 fellow’un ideal 925 / %80 baraj tablosu buradadır.",
    how: "Erşen skor tarar, sticky isimle gezer ve ekstra puanı nedeniyle birlikte ekler.",
  },
  {
    route: "/yogunluk-takvimi",
    pageLabel: "Yoğunluk Takvimi",
    target: "[data-tour='ybl-shell']",
    title: "Yoğunluk Takvimi",
    what: "Sıcaklık haritası sınav ve program yoğunluğunu gün gün gösterir.",
    how: "Erşen Admin’de en az yoğun günü seçer; Fellow görünümünde tek kişiyi inceler.",
  },
  {
    route: "/fellows",
    pageLabel: "Fellow’lar",
    target: "[data-tour='fellows-grid']",
    title: "Fellow’lar",
    what: "Tüm fellow kartları arama ve filtreyle listelenir.",
    how: "Erşen karttan dosyaya girer; puan, sınav ve modül özetine tek tıkla ulaşır.",
  },
  {
    route: "/mentorler",
    pageLabel: "Mentörler",
    target: "[data-tour='mentors-table']",
    title: "Mentörler",
    what: "LM / UDY / SM eşleşmeleri ve gecikmeler bu tabloda izlenir.",
    how: "Erşen gecikenleri süzer, durumu günceller ve fellow dosyasına atlar.",
  },
  {
    route: "/mail",
    pageLabel: "Mail zinciri",
    target: "[data-tour='mail-send']",
    title: "Mail zinciri",
    what: "Hatırlatma ve uyarı mailleri buradan seçilip gönderilir.",
    how: "Erşen alıcıyı seçer, şablonu kontrol eder, Gönder der; toplam gönderim logda görünür.",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

function measure(sel: string): Rect | null {
  const el = document.querySelector(sel) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

function inViewport(r: Rect, pad = 8): boolean {
  return (
    r.top >= -pad &&
    r.left >= -pad &&
    r.top + r.height <= window.innerHeight + pad &&
    r.left + r.width <= window.innerWidth + pad
  );
}

export function useLiveTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [invite, setInvite] = useState(false);

  useEffect(() => {
    try {
      const seen = localStorage.getItem(TOUR_SEEN_KEY);
      const dismissed = localStorage.getItem(TOUR_INVITE_KEY);
      if (!seen && !dismissed) setInvite(true);
    } catch {
      /* ignore */
    }
  }, []);

  const start = useCallback(() => {
    setInvite(false);
    setStep(0);
    setOpen(true);
  }, []);

  const dismissInvite = useCallback(() => {
    setInvite(false);
    try {
      localStorage.setItem(TOUR_INVITE_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  const finish = useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(TOUR_SEEN_KEY, "1");
      localStorage.setItem(TOUR_INVITE_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  return { open, step, setStep, start, finish, invite, dismissInvite };
}

function placeCard(rect: Rect | null): CSSProperties {
  const cardW = 360;
  const cardH = 320;
  const gap = 14;
  const margin = 16;

  // Prefer fixed bottom-right when target is large / center; otherwise nest beside target.
  if (!rect) {
    return { bottom: margin, right: margin, width: cardW, maxWidth: `calc(100vw - ${margin * 2}px)` };
  }

  const overlapsBottomRight =
    rect.left < window.innerWidth - margin - cardW &&
    rect.top + rect.height > window.innerHeight - margin - cardH &&
    rect.top < window.innerHeight - margin;

  if (!overlapsBottomRight || rect.width > window.innerWidth * 0.55) {
    // Bottom-right dock — keeps large targets (tables/calendars) fully readable
    return {
      bottom: margin,
      right: margin,
      width: cardW,
      maxWidth: `calc(100vw - ${margin * 2}px)`,
    };
  }

  const spaceRight = window.innerWidth - (rect.left + rect.width) - gap;
  const spaceLeft = rect.left - gap;
  const spaceBelow = window.innerHeight - (rect.top + rect.height) - gap;
  const spaceAbove = rect.top - gap;

  if (spaceRight >= cardW + margin) {
    return {
      top: Math.min(Math.max(margin, rect.top), window.innerHeight - cardH - margin),
      left: rect.left + rect.width + gap,
      width: cardW,
    };
  }
  if (spaceLeft >= cardW + margin) {
    return {
      top: Math.min(Math.max(margin, rect.top), window.innerHeight - cardH - margin),
      left: Math.max(margin, rect.left - cardW - gap),
      width: cardW,
    };
  }
  if (spaceBelow >= cardH) {
    return {
      top: rect.top + rect.height + gap,
      left: Math.min(Math.max(margin, rect.left), window.innerWidth - cardW - margin),
      width: cardW,
    };
  }
  if (spaceAbove >= cardH) {
    return {
      top: Math.max(margin, rect.top - cardH - gap),
      left: Math.min(Math.max(margin, rect.left), window.innerWidth - cardW - margin),
      width: cardW,
    };
  }

  return {
    bottom: margin,
    right: margin,
    width: cardW,
    maxWidth: `calc(100vw - ${margin * 2}px)`,
  };
}

export function LiveTourOverlay({
  open,
  step,
  setStep,
  onFinish,
}: {
  open: boolean;
  step: number;
  setStep: (n: number) => void;
  onFinish: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [rect, setRect] = useState<Rect | null>(null);
  const current = STEPS[step];
  const next = STEPS[step + 1];

  useEffect(() => {
    document.body.classList.toggle("tour-open", open);
    document.querySelector(".app-shell")?.classList.toggle("tour-open", open);
    return () => {
      document.body.classList.remove("tour-open");
      document.querySelector(".app-shell")?.classList.remove("tour-open");
    };
  }, [open]);

  useEffect(() => {
    if (!open || !current) return;
    if (location.pathname !== current.route) {
      navigate(current.route);
    }
  }, [open, step, current, location.pathname, navigate]);

  useLayoutEffect(() => {
    if (!open || !current) return;
    let tries = 0;
    let raf = 0;
    const tick = () => {
      const el = document.querySelector(current.target) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ block: "nearest", behavior: "smooth", inline: "nearest" });
      }
      const r = measure(current.target);
      if (r) {
        // If still mostly out of view after scroll, force center
        if (!inViewport(r, 40)) {
          el?.scrollIntoView({ block: "center", behavior: "smooth" });
          const r2 = measure(current.target);
          setRect(r2);
        } else {
          setRect(r);
        }
        return;
      }
      tries += 1;
      if (tries < 30) raf = requestAnimationFrame(tick);
      else setRect(null);
    };
    const t = window.setTimeout(tick, 120);
    const onResize = () => setRect(measure(current.target));
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, step, current, location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFinish();
      if (e.key === "ArrowRight") setStep(Math.min(STEPS.length - 1, step + 1));
      if (e.key === "ArrowLeft") setStep(Math.max(0, step - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step, setStep, onFinish]);

  if (!open || !current) return null;

  const pad = 8;
  const cardStyle = placeCard(rect);

  return (
    <div className="tour-root" role="dialog" aria-modal="true" aria-label="Canlı Rehber">
      <div className="tour-scrim" onClick={onFinish} />
      {rect ? (
        <div
          className="tour-spotlight"
          data-tour-spotlight="1"
          style={{
            top: Math.max(4, rect.top - pad),
            left: Math.max(4, rect.left - pad),
            width: Math.min(rect.width + pad * 2, window.innerWidth - 8),
            height: Math.min(rect.height + pad * 2, window.innerHeight - 8),
          }}
        />
      ) : null}
      <div className="tour-card" data-tour-card="1" style={cardStyle}>
        <div className="tour-card-top">
          <p className="tour-page" data-tour-page={current.pageLabel}>
            Şu anki sayfa: <strong>{current.pageLabel}</strong>
          </p>
          <p className="tour-step" data-tour-step={`${step + 1}/${STEPS.length}`}>
            Adım {step + 1} / {STEPS.length}
          </p>
        </div>

        <ol className="tour-map" aria-label="Rehber adımları">
          {STEPS.map((s, i) => (
            <li key={s.route + s.pageLabel}>
              <button
                type="button"
                className={`tour-map-btn ${i === step ? "active" : i < step ? "done" : ""}`}
                aria-current={i === step ? "step" : undefined}
                title={s.pageLabel}
                onClick={() => setStep(i)}
              >
                <span className="tour-map-num">{i + 1}</span>
                <span className="tour-map-label">{s.pageLabel}</span>
              </button>
            </li>
          ))}
        </ol>

        <h3>{current.title}</h3>
        <p className="tour-line">
          <span className="tour-kicker">Bu sayfa ne işe yarar?</span> {current.what}
        </p>
        <p className="tour-line">
          <span className="tour-kicker">Erşen burada ne yapar?</span> {current.how}
        </p>

        <div className="tour-actions">
          <button type="button" className="btn ghost sm" onClick={onFinish}>
            Bitir
          </button>
          <div className="tour-nav">
            <button
              type="button"
              className="btn ghost sm"
              disabled={step === 0}
              onClick={() => setStep(Math.max(0, step - 1))}
            >
              Geri
            </button>
            {next ? (
              <button
                type="button"
                className="btn sm"
                data-tour-next={next.pageLabel}
                onClick={() => setStep(step + 1)}
              >
                İleri: {next.pageLabel} →
              </button>
            ) : (
              <button type="button" className="btn sm" onClick={onFinish}>
                Bitir
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TourInvite({
  show,
  onStart,
  onDismiss,
}: {
  show: boolean;
  onStart: () => void;
  onDismiss: () => void;
}) {
  if (!show) return null;
  return (
    <div className="tour-invite" role="status">
      <p>
        <strong>Canlı Rehber</strong> — 6 adımda paneli tanı.
      </p>
      <div className="tour-invite-actions">
        <button type="button" className="btn sm" onClick={onStart}>
          Başlat
        </button>
        <button type="button" className="btn ghost sm" onClick={onDismiss}>
          Sonra
        </button>
      </div>
    </div>
  );
}

export { TOUR_SEEN_KEY, TOUR_INVITE_KEY, STEPS as TOUR_STEPS };
