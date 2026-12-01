/** 2025–2026 akademik yıl sınav pencereleri (üniversite bazlı). */

export type ExamConfidence = "kesin" | "tahmini" | "bilinmiyor";

export type ExamKind = "vize" | "final" | "butunleme";

export type ExamWindow = {
  id: string;
  kind: ExamKind;
  term: "guz" | "bahar";
  start: string; // YYYY-MM-DD
  end: string;
  label: string;
  confidence: ExamConfidence;
  sourceUrl?: string;
  note?: string;
};

export type UniversityExamProfile = {
  id: string;
  name: string;
  short: string;
  windows: ExamWindow[];
  researchNote?: string;
};

export const UNIVERSITIES: Record<string, UniversityExamProfile> = {
  bilkent: {
    id: "bilkent",
    name: "Bilkent Üniversitesi",
    short: "Bilkent",
    windows: [
      {
        id: "bilkent-guz-final",
        kind: "final",
        term: "guz",
        start: "2025-12-25",
        end: "2026-01-06",
        label: "Güz final",
        confidence: "kesin",
        sourceUrl: "https://w3.bilkent.edu.tr/tr/akademiktakvim-2025-2026/",
      },
      {
        id: "bilkent-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-05-09",
        end: "2026-05-22",
        label: "Bahar final",
        confidence: "kesin",
        sourceUrl: "https://w3.bilkent.edu.tr/tr/akademiktakvim-2025-2026/",
      },
    ],
    researchNote: "Ara sınavlar ders/hoca bazlı; sabit vize haftası yok.",
  },
  itu: {
    id: "itu",
    name: "İstanbul Teknik Üniversitesi",
    short: "İTÜ",
    windows: [
      {
        id: "itu-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-05",
        end: "2026-01-18",
        label: "Güz yarıyıl sonu",
        confidence: "kesin",
        sourceUrl:
          "https://www.takvim.sis.itu.edu.tr/AkademikTakvim/TR/akademik-takvim/AkademikTakvimTablo.php?akademikyil=564&takvimadi=15&taslak=823&ustbaslik=564",
      },
      {
        id: "itu-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-01",
        end: "2026-06-14",
        label: "Bahar yarıyıl sonu",
        confidence: "kesin",
        sourceUrl:
          "https://www.takvim.sis.itu.edu.tr/AkademikTakvim/TR/akademik-takvim/AkademikTakvimTablo.php?akademikyil=564&takvimadi=15&taslak=823&ustbaslik=564",
      },
    ],
  },
  metu: {
    id: "metu",
    name: "Orta Doğu Teknik Üniversitesi",
    short: "ODTÜ",
    windows: [
      {
        id: "metu-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-05",
        end: "2026-01-17",
        label: "Güz dönem sonu",
        confidence: "kesin",
        sourceUrl: "https://oidb.metu.edu.tr/tr/odtu-ankara-ve-erdemli-kampuslari-2025-2026-akademik-takvim",
      },
      {
        id: "metu-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-08",
        end: "2026-06-19",
        label: "Bahar dönem sonu",
        confidence: "kesin",
        sourceUrl: "https://oidb.metu.edu.tr/tr/odtu-ankara-ve-erdemli-kampuslari-2025-2026-akademik-takvim",
        note: "Derslerin son günü 5 Haziran 2026; sınav aralığı takvim satırından.",
      },
    ],
  },
  iyte: {
    id: "iyte",
    name: "İzmir Yüksek Teknoloji Enstitüsü",
    short: "İYTE",
    windows: [
      {
        id: "iyte-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-12",
        end: "2026-01-23",
        label: "Güz yarıyıl sonu",
        confidence: "kesin",
        sourceUrl: "https://iyte.edu.tr/app/uploads/2025/09/2025-2026-Akademik-Takvim-22.09.2025.pdf",
      },
      {
        id: "iyte-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-17",
        end: "2026-06-30",
        label: "Bahar yarıyıl sonu",
        confidence: "kesin",
        sourceUrl: "https://iyte.edu.tr/app/uploads/2025/09/2025-2026-Akademik-Takvim-22.09.2025.pdf",
      },
    ],
  },
  koc: {
    id: "koc",
    name: "Koç Üniversitesi",
    short: "Koç",
    windows: [
      {
        id: "koc-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-12",
        end: "2026-01-25",
        label: "Güz final (+ ek günler)",
        confidence: "kesin",
        sourceUrl: "https://registrar.ku.edu.tr/akademik-takvim/2025-2026-ozet-versiyon/",
        note: "12–23 Ocak + ek 24–25 Ocak.",
      },
      {
        id: "koc-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-01",
        end: "2026-06-12",
        label: "Bahar final",
        confidence: "kesin",
        sourceUrl: "https://registrar.ku.edu.tr/akademik-takvim/2025-2026-ozet-versiyon/",
      },
    ],
    researchNote: "Ara sınavlar ders bazlı; sabit üniversite vize haftası yok.",
  },
  ytu: {
    id: "ytu",
    name: "Yıldız Teknik Üniversitesi",
    short: "YTÜ",
    windows: [
      {
        id: "ytu-guz-vize",
        kind: "vize",
        term: "guz",
        start: "2025-11-10",
        end: "2025-11-28",
        label: "Güz vize (bölüm)",
        confidence: "tahmini",
        sourceUrl: "http://enm.yildiz.edu.tr/sinav-programlari",
        note: "Merkezi tek tarih yok; bölüm programlarından derlendi.",
      },
      {
        id: "ytu-guz-final",
        kind: "final",
        term: "guz",
        start: "2025-12-22",
        end: "2026-01-09",
        label: "Güz final (bölüm)",
        confidence: "tahmini",
        sourceUrl: "https://kml.yildiz.edu.tr/node/34566",
        note: "Kimya vb. bölüm duyuruları (Ara sonu / Oca başı).",
      },
      {
        id: "ytu-bahar-vize",
        kind: "vize",
        term: "bahar",
        start: "2026-04-06",
        end: "2026-04-17",
        label: "Bahar 1. vize (bölüm)",
        confidence: "tahmini",
        sourceUrl:
          "http://www.met.yildiz.edu.tr/duyurular/1199/2025-2026-Bahar-D%C3%B6nemi-1--Vize-Program%C4%B1-Taslak",
      },
      {
        id: "ytu-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-01",
        end: "2026-06-15",
        label: "Bahar final (bölüm)",
        confidence: "tahmini",
        sourceUrl: "https://food.yildiz.edu.tr/duyurular/709/2025-2026-Bahar-D%C3%B6nemi-Final-Takvimi-11-06",
        note: "Bölüm final programları Haziran başı–ortası.",
      },
    ],
    researchNote: "YTÜ’de sınavlar bölüm bazlı; üniversite geneli tek pencere yok.",
  },
  iuc: {
    id: "iuc",
    name: "İstanbul Üniversitesi - Cerrahpaşa",
    short: "İÜC",
    windows: [
      {
        id: "iuc-guz-vize",
        kind: "vize",
        term: "guz",
        start: "2025-11-17",
        end: "2025-11-28",
        label: "Güz ara sınav",
        confidence: "kesin",
        sourceUrl:
          "https://cdn.iuc.edu.tr/FileHandler2.ashx?f=y-411.1.16-on-lisans-lisans-ozet-akademik-takvimi-29-eylul-2025-baslangic--.pdf",
      },
      {
        id: "iuc-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-19",
        end: "2026-01-30",
        label: "Güz bitirme",
        confidence: "kesin",
        sourceUrl:
          "https://cdn.iuc.edu.tr/FileHandler2.ashx?f=y-411.1.16-on-lisans-lisans-ozet-akademik-takvimi-29-eylul-2025-baslangic--.pdf",
      },
      {
        id: "iuc-bahar-vize",
        kind: "vize",
        term: "bahar",
        start: "2026-04-13",
        end: "2026-04-24",
        label: "Bahar ara sınav",
        confidence: "kesin",
        sourceUrl:
          "https://cdn.iuc.edu.tr/FileHandler2.ashx?f=y-411.1.16-on-lisans-lisans-ozet-akademik-takvimi-29-eylul-2025-baslangic--.pdf",
      },
      {
        id: "iuc-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-22",
        end: "2026-07-03",
        label: "Bahar bitirme",
        confidence: "kesin",
        sourceUrl:
          "https://cdn.iuc.edu.tr/FileHandler2.ashx?f=y-411.1.16-on-lisans-lisans-ozet-akademik-takvimi-29-eylul-2025-baslangic--.pdf",
      },
    ],
    researchNote: "Tıp/Diş/Hemşirelik/Veteriner/Eczacılık ayrı takvim kullanır.",
  },
  tobb: {
    id: "tobb",
    name: "TOBB Ekonomi ve Teknoloji Üniversitesi",
    short: "TOBB ETÜ",
    windows: [
      {
        id: "tobb-guz-final",
        kind: "final",
        term: "guz",
        start: "2025-12-07",
        end: "2025-12-18",
        label: "Güz dönem sonu",
        confidence: "tahmini",
        sourceUrl: "https://www.etu.edu.tr/tr/akademik-takvim",
        note: "2025–26 PDF arşivi sitede yok; 2026–27 lisans takvimindeki aynı dönem paterni (Ara 7–18) uygulandı — doğrulanacak.",
      },
      {
        id: "tobb-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-04-09",
        end: "2026-04-20",
        label: "Bahar dönem sonu",
        confidence: "tahmini",
        sourceUrl: "https://www.etu.edu.tr/tr/akademik-takvim",
        note: "Üç dönemli yapı; bahar finalleri Nisan paterni (2026–27: 9–20 Nisan).",
      },
    ],
  },
  ozyegin: {
    id: "ozyegin",
    name: "Özyeğin Üniversitesi",
    short: "Özyeğin",
    windows: [
      {
        id: "ozu-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-03",
        end: "2026-01-13",
        label: "Güz dönem sonu",
        confidence: "kesin",
        sourceUrl:
          "https://www.ozyegin.edu.tr/sites/default/files/upload/Uluslararasi/ozu_welcome_guide_24-25_academic_year_-_compressed.pdf",
      },
      {
        id: "ozu-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-01",
        end: "2026-06-11",
        label: "Bahar dönem sonu",
        confidence: "kesin",
        sourceUrl:
          "https://www.ozyegin.edu.tr/sites/default/files/upload/Uluslararasi/ozu_welcome_guide_24-25_academic_year_-_compressed.pdf",
      },
    ],
  },
  sabanci: {
    id: "sabanci",
    name: "Sabancı Üniversitesi",
    short: "Sabancı",
    windows: [
      {
        id: "sabanci-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-04",
        end: "2026-01-13",
        label: "Güz final",
        confidence: "kesin",
        sourceUrl: "http://iro.sabanciuniv.edu/en/incoming-exchange-students-important-dates",
      },
      {
        id: "sabanci-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-01",
        end: "2026-06-10",
        label: "Bahar final",
        confidence: "kesin",
        sourceUrl: "http://iro.sabanciuniv.edu/en/incoming-exchange-students-important-dates",
      },
    ],
  },
  bau: {
    id: "bau",
    name: "Bahçeşehir Üniversitesi",
    short: "BAU",
    windows: [
      {
        id: "bau-guz-final",
        kind: "final",
        term: "guz",
        start: "2026-01-19",
        end: "2026-02-01",
        label: "Güz final",
        confidence: "kesin",
        sourceUrl:
          "https://bau.edu.tr/icerik/18531-2025-2026-akademik-yili-onlisans-ve-lisans-egitim-ogretimi-akademik-takvimi",
      },
      {
        id: "bau-bahar-final",
        kind: "final",
        term: "bahar",
        start: "2026-06-22",
        end: "2026-07-05",
        label: "Bahar final",
        confidence: "kesin",
        sourceUrl:
          "https://bau.edu.tr/icerik/18531-2025-2026-akademik-yili-onlisans-ve-lisans-egitim-ogretimi-akademik-takvimi",
      },
    ],
  },
  unknown: {
    id: "unknown",
    name: "Bilinmiyor",
    short: "—",
    windows: [],
    researchNote: "Üniversite henüz doğrulanamadı — araştırılacak.",
  },
};

export type FellowSchool = {
  universityId: keyof typeof UNIVERSITIES;
  department?: string;
  source?: string;
};

/** 10. dönem fellow → üniversite/bölüm (yenibirlider.org + LinkedIn/mentör duyuruları). */
export const FELLOW_SCHOOLS: Record<string, FellowSchool> = {
  "Atakan Turpçu": {
    universityId: "ytu",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Batuhan Yüzer": {
    universityId: "koc",
    department: "İktisat & Medya ve Görsel Sanatlar (ÇAP)",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Bora Büyüksivri": {
    universityId: "bilkent",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Çağan Çalışkan": {
    universityId: "iyte",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Dilek İkra Günsoy": {
    universityId: "itu",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Ece Erenler": {
    universityId: "itu",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Fulya Karakuş": {
    universityId: "tobb",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Gökçe Sinanoğlu": {
    universityId: "metu",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Göktürk Önal": {
    universityId: "bilkent",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "İsmail Emre Acar": {
    universityId: "koc",
    department: "Makine Mühendisliği & Karşılaştırmalı Edebiyat (ÇAP)",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Kaan Fırat": {
    universityId: "koc",
    department: "Endüstri Mühendisliği & Ekonomi (ÇAP)",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Mehmet Buğra Alageyik": {
    universityId: "iuc",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Melih Macit": {
    universityId: "iyte",
    department: "Bölüm bilinmiyor — araştırılacak",
    source: "https://yenibirlider.org/lead21-fellow-2026/",
  },
  "Meryem Balcı": {
    universityId: "ytu",
    department: "Biyomühendislik",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Nurşah Şirin": {
    universityId: "koc",
    department: "Psikoloji & Sosyoloji",
    source: "LinkedIn profil",
  },
  "Semih Narin": {
    universityId: "ozyegin",
    department: "Endüstri Mühendisliği",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Seyid Baran Bakumdi": {
    universityId: "itu",
    department: "Endüstri Mühendisliği",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Sıla Yılmaz": {
    universityId: "koc",
    department: "Uluslararası İlişkiler & Hukuk (ÇAP)",
    source: "Yenibirlider mentör duyurusu (LinkedIn)",
  },
  "Sude Ekici": {
    universityId: "koc",
    department: "Kimya ve Biyoloji Mühendisliği",
    source: "LinkedIn profil",
  },
  "Yağız Kaan Çankaya": {
    universityId: "bau",
    department: "Endüstri Mühendisliği",
    source: "LinkedIn profil",
  },
  "Zeynep Rodoplu": {
    universityId: "sabanci",
    department: "İşletme",
    source: "LinkedIn profil",
  },
};

export function universityForFellow(name: string): UniversityExamProfile {
  const school = FELLOW_SCHOOLS[name];
  if (!school) return UNIVERSITIES.unknown;
  return UNIVERSITIES[school.universityId] ?? UNIVERSITIES.unknown;
}

export function schoolForFellow(name: string): FellowSchool | undefined {
  return FELLOW_SCHOOLS[name];
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export function windowsActiveOn(uni: UniversityExamProfile, date: string): ExamWindow[] {
  return uni.windows.filter((w) => w.start <= date && date <= w.end);
}

export function windowsInMonth(uni: UniversityExamProfile, monthKey: number): ExamWindow[] {
  return uni.windows.filter((w) => {
    const sm = Number(w.start.slice(5, 7));
    const em = Number(w.end.slice(5, 7));
    return sm === monthKey || em === monthKey || (sm < monthKey && em > monthKey);
  });
}

export function conflictsWithRange(
  uni: UniversityExamProfile,
  start: string,
  end: string,
): ExamWindow[] {
  return uni.windows.filter((w) => overlaps(w.start, w.end, start, end));
}

export function formatExamRange(w: ExamWindow): string {
  const fmt = (iso: string) => {
    const [, m, d] = iso.split("-");
    return `${d}.${m}`;
  };
  return `${fmt(w.start)}–${fmt(w.end)}`;
}

export function allUniversitySummaries(): UniversityExamProfile[] {
  return Object.values(UNIVERSITIES).filter((u) => u.id !== "unknown");
}
