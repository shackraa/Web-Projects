import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PERIOD, TOTAL_IDEAL } from "./data/seed";
import { CalendarPage } from "./pages/Calendar";
import { Dashboard } from "./pages/Dashboard";
import { FaqPage } from "./pages/Faq";
import { FellowDetail } from "./pages/FellowDetail";
import { Fellows } from "./pages/Fellows";
import { HubPage } from "./pages/Hub";
import { MailPage } from "./pages/Mail";
import { MentorsPage } from "./pages/Mentors";
import { NotFound } from "./pages/NotFound";
import { PrivacyPage } from "./pages/Privacy";
import { Rapport } from "./pages/Rapport";
import { Scores } from "./pages/Scores";
import { Tasks } from "./pages/Tasks";
import { YearPlan } from "./pages/YearPlan";
import { YenibirliderEmbed } from "./pages/YenibirliderEmbed";
import { LiveTourOverlay, TourInvite, useLiveTour } from "./components/LiveTour";
import { ThemeToggle } from "./components/ThemeToggle";
import { ToastProvider, useToast } from "./components/Toast";
import { applyTheme, readTheme } from "./lib/theme";
import { useStore } from "./state";

/** Sol menü etiketi = sayfa h1 ile birebir örtüşür */
const NAV = [
  { to: "/", label: "Bu ay", end: true },
  { to: "/hub", label: "Yenibirlider" },
  { to: "/puan", label: "Puan Durumu" },
  { to: "/yogunluk-takvimi", label: "Yoğunluk Takvimi" },
  { to: "/fellows", label: "Fellow’lar" },
  { to: "/mentorler", label: "Mentörler" },
  { to: "/mail", label: "Mail zinciri" },
  { to: "/plan", label: "Yıllık plan" },
  { to: "/rapor", label: "Rapor" },
  { to: "/gorevler", label: "Görevler" },
  { to: "/takvim", label: "Program Takvimi" },
];

function StickyCta() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/mail")) {
    return (
      <div className="sticky-cta" aria-label="Hızlı aksiyon">
        <NavLink className="btn" to="/#mudahale">
          Müdahale
        </NavLink>
        <NavLink className="btn ghost" to="/">
          Bu ay
        </NavLink>
      </div>
    );
  }
  if (pathname.startsWith("/fellows/")) {
    return (
      <div className="sticky-cta" aria-label="Hızlı aksiyon">
        <NavLink
          className="btn"
          to={`/mail?fellow=${encodeURIComponent(decodeURIComponent(pathname.split("/").pop() || ""))}`}
        >
          Mail yaz
        </NavLink>
        <NavLink className="btn ghost" to="/fellows">
          Liste
        </NavLink>
      </div>
    );
  }
  return (
    <div className="sticky-cta" aria-label="Hızlı aksiyon">
      <NavLink className="btn" to="/#mudahale">
        Müdahale
      </NavLink>
      <NavLink className="btn ghost" to="/mail">
        Mail
      </NavLink>
    </div>
  );
}

function Shell() {
  const { resetDemo } = useStore();
  const toast = useToast();
  const { pathname } = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  const tour = useLiveTour();

  useEffect(() => {
    applyTheme(readTheme());
  }, []);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("nav-lock", navOpen);
    return () => document.body.classList.remove("nav-lock");
  }, [navOpen]);

  return (
    <div className={`app-shell ${navOpen ? "nav-open" : ""}`}>
      <header className="mobile-topbar">
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={navOpen}
          aria-controls="side-nav"
          onClick={() => setNavOpen((v) => !v)}
        >
          <span className="nav-toggle-bars" aria-hidden />
          Menü
        </button>
        <NavLink to="/" className="mobile-brand" end>
          <img
            src={`${import.meta.env.BASE_URL}lead21-mark.svg`}
            alt="LEAD21"
            width={112}
            height={28}
          />
        </NavLink>
        <ThemeToggle compact />
      </header>

      {navOpen ? (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Menüyü kapat"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <aside className="side" id="side-nav">
        <div className="side-drawer-head">
          <NavLink to="/" className="brand-block" end onClick={() => setNavOpen(false)}>
            <img
              className="brand-mark"
              src={`${import.meta.env.BASE_URL}lead21-mark.svg`}
              alt="LEAD21"
              width={148}
              height={38}
            />
            <span className="brand-sub">Ops · {PERIOD.name}</span>
          </NavLink>
          <button
            type="button"
            className="nav-close"
            aria-label="Kapat"
            onClick={() => setNavOpen(false)}
          >
            ×
          </button>
        </div>
        <p className="side-note">Ideal {TOTAL_IDEAL} · baraj %80</p>
        <nav className="nav">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-tools">
          <ThemeToggle />
          <button
            type="button"
            className="btn ghost sm tour-trigger"
            data-tour="guide-btn"
            onClick={() => {
              setNavOpen(false);
              tour.start();
            }}
          >
            Canlı Rehber
          </button>
          <button
            type="button"
            className="btn ghost reset"
            onClick={() => {
              if (window.confirm("Demo veriyi sıfırlamak istediğine emin misin?")) {
                resetDemo();
                toast.push("Demo veri sıfırlandı");
              }
            }}
          >
            Demo veriyi sıfırla
          </button>
        </div>
        <p className="side-foot">
          <NavLink to="/sss">SSS</NavLink>
          {" · "}
          <NavLink to="/gizlilik">Gizlilik</NavLink>
        </p>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/hub" element={<HubPage />} />
          <Route path="/ybl-puan" element={<Navigate to="/puan" replace />} />
          <Route path="/yogunluk-takvimi" element={<YenibirliderEmbed />} />
          <Route path="/musaitlik-takvimi" element={<Navigate to="/yogunluk-takvimi" replace />} />
          <Route path="/plan" element={<YearPlan />} />
          <Route path="/rapor" element={<Rapport />} />
          <Route path="/fellows" element={<Fellows />} />
          <Route path="/fellows/:name" element={<FellowDetail />} />
          <Route path="/mentorler" element={<MentorsPage />} />
          <Route path="/gorevler" element={<Tasks />} />
          <Route path="/puan" element={<Scores />} />
          <Route path="/takvim" element={<CalendarPage />} />
          <Route path="/mail" element={<MailPage />} />
          <Route path="/sss" element={<FaqPage />} />
          <Route path="/gizlilik" element={<PrivacyPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <StickyCta />
      <TourInvite show={tour.invite} onStart={tour.start} onDismiss={tour.dismissInvite} />
      <LiveTourOverlay
        open={tour.open}
        step={tour.step}
        setStep={tour.setStep}
        onFinish={tour.finish}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
