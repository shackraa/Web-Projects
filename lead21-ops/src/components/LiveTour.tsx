import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const TOUR_SEEN_KEY = "lead21-tour-seen-v1";
const TOUR_INVITE_KEY = "lead21-tour-invite-v1";

type Step = {
  route: string;
  target: string;
  title: string;
  body: string;
};

const STEPS: Step[] = [
  {
    route: "/",
    target: "[data-tour='home-queue']",
    title: "Bu ay & Müdahale kuyruğu",
    body: "Aylık odaklar burada. Hızlı filtre ve arama ile 21 fellow arasından acil olanları saniyeler içinde bul.",
  },
  {
    route: "/puan",
    target: "[data-tour='scores-table']",
    title: "Puan Durumu",
    body: "İdeal 925 / %80 baraj tablosu. Arama, filtre ve sticky isim kolonuyla tarayıp manuel bonus ekle.",
  },
  {
    route: "/yogunluk-takvimi",
    target: "[data-tour='ybl-shell']",
    title: "Yoğunluk Takvimi",
    body: "Erşen Admin sıcaklık haritası, En az yoğun 3 gün önerisi ve güne tıklayınca sınav çakışmaları.",
  },
  {
    route: "/fellows",
    target: "[data-tour='fellows-grid']",
    title: "Fellow’lar",
    body: "21 fellow’u ara, filtrele ve tek tıkla detay / modül özetine geç.",
  },
  {
    route: "/mail",
    target: "[data-tour='mail-send']",
    title: "Mail zinciri",
    body: "Fellow seç, şablonu gör, tek tıkla Gönder ile takip et. Sayaç karmaşası yok.",
  },
  {
    route: "/",
    target: "[data-tour='theme']",
    title: "Tema & Rehber",
    body: "Koyu / Açık mod geçişi ve dilediğinde sol alttan Canlı Rehber’i yeniden açma.",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

function measure(sel: string): Rect | null {
  const el = document.querySelector(sel) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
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

  useEffect(() => {
    if (!open || !current) return;
    if (location.pathname !== current.route) {
      navigate(current.route);
    }
  }, [open, step, current, location.pathname, navigate]);

  useLayoutEffect(() => {
    if (!open || !current) return;
    let tries = 0;
    const tick = () => {
      const r = measure(current.target);
      if (r && r.width > 0) {
        setRect(r);
        const el = document.querySelector(current.target) as HTMLElement | null;
        el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        return;
      }
      tries += 1;
      if (tries < 20) requestAnimationFrame(tick);
      else setRect(null);
    };
    const t = window.setTimeout(tick, 80);
    const onResize = () => setRect(measure(current.target));
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      clearTimeout(t);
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
  const cardStyle: CSSProperties = (() => {
    if (!rect) return { bottom: 24, left: 24, right: 24, maxWidth: 360 };
    const below = rect.top + rect.height + pad + 12;
    const spaceBelow = window.innerHeight - below;
    if (spaceBelow > 220) {
      return {
        top: Math.min(below, window.innerHeight - 220),
        left: Math.max(12, Math.min(rect.left, window.innerWidth - 372)),
        maxWidth: 360,
      };
    }
    return {
      top: Math.max(12, rect.top - 210),
      left: Math.max(12, Math.min(rect.left, window.innerWidth - 372)),
      maxWidth: 360,
    };
  })();

  return (
    <div className="tour-root" role="dialog" aria-modal="true" aria-label="Canlı Rehber">
      <div className="tour-scrim" onClick={onFinish} />
      {rect ? (
        <div
          className="tour-spotlight"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
          }}
        />
      ) : null}
      <div className="tour-card" style={cardStyle}>
        <p className="tour-step muted tiny">
          Adım {step + 1}/{STEPS.length}
        </p>
        <h3>{current.title}</h3>
        <p className="lede tight">{current.body}</p>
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
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                className="btn sm"
                onClick={() => setStep(step + 1)}
              >
                İleri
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
