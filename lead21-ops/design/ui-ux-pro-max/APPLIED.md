# UI/UX Pro Max — lead21-ops uygulaması

**Kaynak:** [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)  
**Doğrulanmış yıldız (GitHub API, 2026-12-01):** **156 727**  
Bu proje anti-AI-slop tasarım için GitHub’daki en yüksek yıldızlı açık kaynak UI/UX rehberini temel alır.

## Kurulum

- Resmi skill özeti: `design/ui-ux-pro-max/SKILL.md`
- Tam arama motoru (yerel klon, gitignore): `vendor/ui-ux-pro-max-skill/`
  ```bash
  git clone --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git vendor/ui-ux-pro-max-skill
  python3 vendor/ui-ux-pro-max-skill/src/ui-ux-pro-max/scripts/search.py "<query>" --domain ux
  ```

## LEAD21 ile kesişen kurallar (uygulandı)

Skill öncelik tablosu + pro-rules ile marka tercihleri birleştirildi:

| Skill kuralı | lead21-ops kararı |
|---|---|
| SVG ikon, emoji yok | Nav ve CTA’da emoji yok |
| Semantic color tokens | `--accent` koyu kırmızı `#c62828`, zemin `#0b0a09` |
| Tipografi çiftleri | Apple SF Pro Display/Text (+ Inter Variable opsz Windows/TR fallback); serif yok |
| Yüzey derinliği | Hairline `--line`, specular inset, frosted sticky `th`, segmented ay/rol, 150ms `--ease-apple` CTA |
| Hover / active feedback | Takvim günleri hover + pressed state |
| Legend + tooltip (charts) | Yoğunluk haritasında lejand + gün detayı (kimler) |
| Touch 44×44 | Fellow gün hücreleri yeterli tıklama alanı |
| `prefers-reduced-motion` | Mevcut global kural korunur |
| Predictable nav labels | Sol menü = sayfa `h1` birebir |

## Bilinçli sapmalar

Skill’in “data-dense dashboard / Shopify Polaris” önerileri genel SaaS içindir. Erşen paneli **Yenibirlider / LEAD21** marka dilini korur; mor/indigo, cream+terracotta, glass, pill şişmesi kullanılmaz.
