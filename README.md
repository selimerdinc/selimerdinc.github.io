# selimerdinc.com

Kişisel web sitesi: [selimerdinc.com](https://selimerdinc.com). Jekyll ile yazıldı ve GitHub Pages üzerinde `master` dalından yayınlanıyor.

## İçerik nerede?

| Ne | Dosya |
|---|---|
| Genel ayarlar, bölümleri açıp kapatma, sosyal hesaplar | `_config.yml` |
| Proje kartları | `_data/projects.yml` |
| Eğitim ve deneyim (`type: work`, `intern` veya `education`) | `_data/timeline.yml` |
| Teknoloji listeleri | `_data/skills-*.yml` |
| Medium yazıları (otomatik güncellenir, elle düzenlemeye gerek yok) | `_data/articles.json` |
| Bölümlerin HTML'i | `_includes/section-*.html` |
| Stiller | `_sass/main.scss` ve `_sass/sections/_*.scss` |
| JavaScript | `_js/app.js` |

Yeni proje eklemek için `_data/projects.yml` dosyasına bir girdi eklemen yeterli.

## Medium yazıları

`.github/workflows/medium.yml` her gün Medium RSS akışını okur ve `_data/articles.json` dosyasını günceller. Yeni yazı varsa commit atar ve Pages derlemesini başlatır. Hemen güncellemek için GitHub'da **Actions → Update Medium articles → Run workflow** yolunu kullan.

## Yerelde çalıştırma

```bash
bundle install
npm install
npm run dev
```

`npm run dev` CSS ve JS'i derler, siteyi http://localhost:4000 adresinde açar ve değişiklikleri izler.

## Stil veya JavaScript değiştirince

`assets/css/main.min.css` ve `assets/js/*.min.js` derlenmiş dosyalardır ve depoya commit edilir, çünkü GitHub Pages gulp çalıştırmaz. `_sass` veya `_js` altında bir şey değiştirdiysen, commit'ten önce şunu çalıştır:

```bash
npm run prod
```

## CI

`.github/workflows/jekyll.yml` her push ve PR'da siteyi GitHub Pages'in kullandığı gem sürümleriyle derler, ardından html-proofer ile kırık iç linkleri ve eksik görselleri kontrol eder.

## Lisans

[Neumorphism](https://github.com/longpdo/neumorphism) şablonundan türetilmiştir (MIT). Ayrıntılar için `LICENSE` dosyasına bak.
