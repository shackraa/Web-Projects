import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { PERIOD } from "../data/seed";

type HubItem = {
  title: string;
  blurb: string;
  to: string;
  tone?: string;
};

const PRIMARY: HubItem[] = [
  {
    title: "Program Takvimi",
    blurb: "Aylık akış, özel tarihler, sınav haftaları ve geciken görevler.",
    to: "/takvim",
    tone: "cal",
  },
  {
    title: "LEAD21 Önemli Mesajlar",
    blurb: "Koordinatör notları ve duyuru yüzeyi — görevler + mail zinciri.",
    to: "/gorevler",
    tone: "msg",
  },
];

const CORE: HubItem[] = [
  {
    title: "Puan Durumu",
    blurb: "21 fellow puan tablosu — Notion taze puan durumunun panel kopyası.",
    to: "/puan",
    tone: "score",
  },
  {
    title: "Yoğunluk Takvimi",
    blurb: "Kişi başı yoğun gün işaretleme ve Erşen İkibudak sıcaklık haritası.",
    to: "/yogunluk-takvimi",
    tone: "heat",
  },
  {
    title: "Mentörler",
    blurb: "LM / UDY / SM / Global eşleşme ve görüşme durumu.",
    to: "/mentorler",
    tone: "mentor",
  },
  {
    title: "Yıllık plan",
    blurb: "Plan kalemleri, kanıt linkleri ve yıllık plan matrisi.",
    to: "/plan",
    tone: "lib",
  },
  {
    title: "Rapor",
    blurb: "Medya ve fellow teslim izi — kim ne yapmış.",
    to: "/rapor",
    tone: "media",
  },
  {
    title: "Görevler",
    blurb: "Açık sorular, ops checklist ve AI modül takibi.",
    to: "/gorevler",
    tone: "pool",
  },
];

export function HubPage() {
  return (
    <div className="page">
      <PageTitle title="Yenibirlider" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Yenibirlider" }]} />
      <header className="page-head">
        <div>
          <h1>Yenibirlider</h1>
          <p className="lede">
            {PERIOD.name} Notion sekmelerinin panel karşılıkları. Puan tablosu ve yoğunluk
            takvimi buradan ayrı ayrı açılır.
          </p>
        </div>
        <Link className="btn" to="/puan">
          Puan Durumu
        </Link>
      </header>

      <section className="hub-anayasa panel mb">
        <h2>LEAD21 Fellowship Programı 10. Dönem Anayasası</h2>
        <p className="muted">
          PDF Notion’da; burada program kuralları puan + plan + SSS ile yaşar.
        </p>
        <div className="toolbar">
          <Link className="btn ghost" to="/sss">
            SSS
          </Link>
          <Link className="btn ghost" to="/plan">
            Yıllık plan
          </Link>
        </div>
      </section>

      <div className="hub-primary">
        {PRIMARY.map((item) => (
          <Link key={item.title} className={`hub-tile ${item.tone ?? ""}`} to={item.to}>
            <span className="hub-tile-title">{item.title}</span>
            <span className="hub-tile-blurb">{item.blurb}</span>
          </Link>
        ))}
      </div>

      <section className="panel mb">
        <div className="panel-head">
          <div>
            <h2>Notion listesi → panel</h2>
          </div>
        </div>
        <ul className="hub-list">
          {CORE.map((item) => (
            <li key={item.title}>
              <Link className={`hub-row ${item.tone ?? ""}`} to={item.to}>
                <span>
                  <strong>{item.title}</strong>
                  <span className="muted tiny block">{item.blurb}</span>
                </span>
                <span className="hub-go">Aç</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel mb">
        <div className="panel-head">
          <div>
            <h2>Notlar · Fellow</h2>
          </div>
        </div>
        <p className="muted">
          Notion’daki “Notlar / Fellow — tamamlanmadı” satırları ops’te fellow dosyası
          notları ve CRM ile karşılanır.
        </p>
        <Link className="btn ghost" to="/fellows">
          Fellow’lar
        </Link>
      </section>
    </div>
  );
}
