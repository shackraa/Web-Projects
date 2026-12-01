import { Link } from "react-router-dom";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { PageTitle } from "../components/PageTitle";
import { PERIOD } from "../data/seed";

type HubItem = {
  title: string;
  blurb: string;
  to?: string;
  tone?: "score" | "cal" | "msg" | "mentor" | "lib" | "pool" | "media";
  external?: boolean;
};

const PRIMARY: HubItem[] = [
  {
    title: "Takvim / Deadlines",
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
    title: "Yenibirlider Taze Puan Durumu",
    blurb: "Atakan upload (auth’suz doluluk) + ops puan tablosu.",
    to: "/ybl-puan",
    tone: "score",
  },
  {
    title: "Mentör Takip",
    blurb: "LM / UDY / SM / Global eşleşme ve görüşme durumu.",
    to: "/mentorler",
    tone: "mentor",
  },
  {
    title: "Dosya / Link kütüphanesi",
    blurb: "Plan kalemleri, kanıt linkleri ve yıllık plan matrisi.",
    to: "/plan",
    tone: "lib",
  },
  {
    title: "Fotoğraflar, Videolar",
    blurb: "Medya arşivi Notion’da; panelde fellow dosyası + rapor ile iz sür.",
    to: "/rapor",
    tone: "media",
  },
  {
    title: "Melih & Çağan — AI Modülü",
    blurb: "AI modül takibi fellow dosyası / puan kartından yürür.",
    to: "/puan",
    tone: "lib",
  },
  {
    title: "Düşünmemiz Gerekenler Havuzu",
    blurb: "Açık sorular ve ops checklist — görevler ekranı.",
    to: "/gorevler",
    tone: "pool",
  },
];

export function HubPage() {
  return (
    <div className="page">
      <PageTitle title="Yenibirlider hub" />
      <Breadcrumbs items={[{ label: "Bu ay", to: "/" }, { label: "Hub" }]} />
      <header className="page-head">
        <div>
          <p className="eyebrow">Notion → Ops</p>
          <h1>Yenibirlider</h1>
          <p className="lede">
            {PERIOD.name} Notion sekmelerinin panel karşılıkları. Taze puan durumu
            ve takvim buradan tek tık.
          </p>
        </div>
        <Link className="btn" to="/puan">
          Taze puan
        </Link>
      </header>

      <section className="hub-anayasa panel mb">
        <p className="eyebrow">Kaynak belge</p>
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
          <Link key={item.title} className={`hub-tile ${item.tone ?? ""}`} to={item.to!}>
            <span className="hub-tile-title">{item.title}</span>
            <span className="hub-tile-blurb">{item.blurb}</span>
          </Link>
        ))}
      </div>

      <section className="panel mb">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Sekmeler</p>
            <h2>Notion listesi → panel</h2>
          </div>
        </div>
        <ul className="hub-list">
          {CORE.map((item) => (
            <li key={item.title}>
              <Link className={`hub-row ${item.tone ?? ""}`} to={item.to!}>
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
            <p className="eyebrow">Tamamlanacak</p>
            <h2>Notlar · Fellow</h2>
          </div>
        </div>
        <p className="muted">
          Notion’daki “Notlar / Fellow — tamamlanmadı” satırları ops’te fellow dosyası
          notları ve CRM ile karşılanır.
        </p>
        <Link className="btn ghost" to="/fellows">
          Fellow listesi
        </Link>
      </section>
    </div>
  );
}
