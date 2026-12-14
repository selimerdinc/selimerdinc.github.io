# Ana Sayfa Yeniden Tasarımı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** selimerdinc.com ana sayfasını neumorphism kart kitinden sade, sola hizalı, koyu bir düzene taşımak; Scryno/Red Pather detay bölümlerini kaldırmak; karşılamaya "profil test koşusu" terminalini eklemek.

**Architecture:** Jekyll şablonları (`_layouts/default.html`, `_includes/*.html`) ve SCSS (`_sass/main.scss` + `_sass/sections/*`) yerinde yeniden yazılır; içerik `_data/*` ve `_config.yml`'den gelir. Gulp, `main.min.css` ve `app.min.js`'i derler (derlenmiş dosyalar commit'lenir). Testler `_tests/` altında, derlenmiş site üzerinde Playwright ile.

**Tech Stack:** Jekyll 3.10 (github-pages 232), SCSS + gulp, vanilla JS, Node 22 `node:test` + Playwright (global, `createRequire`).

**Spec:** `docs/superpowers/specs/2026-12-14-ana-sayfa-yeniden-tasarim-design.md`

## Global Constraints

- Tüm metin Türkçe; vurgu rengi `#ff073a`; font Raleway (yerel `assets/fonts/`); koyu zemin.
- Bölüm kimlikleri ve sırası: `#landing`, `#hakkimda`, `#projeler`, `#deneyim`, `#teknolojiler`, `#makaleler`, `#iletisim`.
- Ana sayfada `#scryno-section`, `#red-pather-section`, `.neumorphism-card-big`, `[data-aos]`, emoji ikon yok.
- Tek `h1`; JS kapalı ve `prefers-reduced-motion: reduce` iken tüm içerik görünür.
- Dış istek yok (GA kimliği boş).
- Veri dosyalarının şeması değişmez; yalnızca `_data/profile-tests.yml` eklenir.
- Derleme: `mkdir -p _site && npx gulp build && rm -rf _site`, sonra Jekyll.

## Review Focus

1. JS kapalı → terminalin tüm satırları ve tüm bölümler görünür. (Task 2 `js kapalı`)
2. `releases.json`'da sürüm yoksa ürün satırında boş "Sürüm" etiketi çıkmaz. (Task 3 `sürüm yoksa etiket yok`)
3. 390 px'te terminal ve uzun makale başlıkları yatay taşma yapmaz. (Task 5 `mobilde taşma yok`)
4. Klavye ile gezinmede bağlantı ve butonlarda görünür odak. (Task 5 `odak görünür`)
5. `articles.json` boşsa Makaleler bölümü kırılmaz, Medium bağlantısı kalır. (Task 5 `makale yoksa`)

---

### Task 1: Test altyapısı ve sayfa iskeleti

**Files:**
- Create: `_tests/helpers.mjs`, `_tests/structure.test.mjs`
- Modify: `_layouts/default.html`, `_config.yml` (`show_scryno_card`, `show_redpather_card` silinir), `.gitignore` (`_tests/.site/`)
- Delete: `_includes/section-scryno.html`, `_includes/section-redpather.html`, `_sass/sections/_scryno.scss`, `_sass/sections/_redpather.scss` (+ `main.scss` import'ları)

**Interfaces:**
- Produces: `helpers.mjs` → `buildSite(): Promise<string>` (bir kez `bundle exec jekyll build -q -d <os.tmpdir>/home-site` çalıştırır, yolu döndürür; `SKIP_BUILD=1` ise yeniden derlemez), `startServer(dir) -> {url, close}`, `openPage(browser, url, opts) -> {page, errors, external}`, `chromium`.
- Produces: her bölüm `<section id="…" class="section">` içinde `<div class="wrap">` + `<h2 class="section-title">`.

- [ ] **Step 1: Test yaz** `structure.test.mjs`: `bölüm sırası` (sıra yukarıdaki listeyle aynı), `eski bölümler yok` (Global Constraints'teki seçiciler 0 adet), `tek h1`.
- [ ] **Step 2: Çalıştır** `node --test _tests/*.test.mjs` → FAIL.
- [ ] **Step 3: Uygula** `default.html`'i yeni bölüm sırasıyla yaz (`<main id="main">`, her include kendi `<section>`'ını üretir); AOS script/CSS referansları kaldırılır.
- [ ] **Step 4: Çalıştır** → PASS (diğer bölümler henüz eski içerikle olabilir).
- [ ] **Step 5: Commit** "Ana sayfa: iskelet, Scryno/Red Pather bölümleri kaldırıldı".

### Task 2: Karşılama ve profil test koşusu

**Files:**
- Create: `_data/profile-tests.yml` (`- name: …`, `short: …`), `_tests/landing.test.mjs`
- Modify: `_includes/landing-page.html`, `_sass/sections/_landing.scss`, `_js/app.js` (TxtRotate kaldırılır)

**Interfaces:**
- Produces: `.terminal[aria-hidden=true]` içinde `.t-line` (her test bir satır, `.t-pass` "PASS"), `.t-summary` ("N tests, N passed, 0 failed"); `.sr-only` özet cümlesi. JS: `html.js` ve hareket serbestse `.terminal.is-running` eklenir, satırlar `--i` gecikmesiyle görünür.
- `profile-tests.yml` satırları: `Deneyim en az {yıl} yıl` (Liquid `{yıl}` yerine hesaplanan değer), `Python, Robot Framework, Playwright`, `Appium ile iOS ve Android otomasyonu`, `CI/CD: Azure DevOps, Jenkins, GitHub Actions`, `Açık kaynak: Scryno, Red Pather, VeloxCase`.

- [ ] **Step 1: Test yaz** `landing.test.mjs`: `terminal satırları` (`.t-line` sayısı = 5, hepsinde PASS, özet "5 tests, 5 passed, 0 failed", ilk satır `/Deneyim en az \d+ yıl/`), `karşılama içerik` (h1 "Selim Erdinç", "BtcTurk" metni, `a[href="#iletisim"]`, `a[href$="CV_SE.pdf"]`), `js kapalı` (javaScriptEnabled:false → 5 satırın hepsi görünür), `azaltılmış hareket` (reduce → hiçbir `.t-line` opacity 0 değil, animasyon yok), `erişilebilirlik` (terminal aria-hidden, `.sr-only` içinde "5" ve "PASS"/"geçti").
- [ ] **Step 2: Çalıştır** → FAIL.
- [ ] **Step 3: Uygula** karşılamayı iki sütunlu (metin | terminal) yaz; mobilde alt alta; `short` metni ≤600 px'te gösterilir.
- [ ] **Step 4: Çalıştır** → PASS; masaüstü ve mobil ekran görüntüsünü incele.
- [ ] **Step 5: Commit** "Ana sayfa: karşılama ve profil test koşusu".

### Task 3: Hakkımda ve Projeler

**Files:**
- Modify: `_includes/section-aboutme.html`, `_includes/section-projects.html`, `_sass/sections/_aboutme.scss`, `_sass/sections/_projects.scss`
- Test: `_tests/about-projects.test.mjs`

**Interfaces:**
- Consumes: `release-info.html` yerine doğrudan `site.data.releases[key]` (`projects.yml`'e `release_key: scryno|redpather` eklenir).
- Produces: `#hakkimda .stat` ×4 (`.stat-value`, `.stat-label`), `#projeler .project-row` × `projects.yml` sayısı.

- [ ] **Step 1: Test yaz**: `hakkımda sayıları` (etiketler "Yıl Deneyim", "Şirket", "Teknik Makale", "Açık Kaynak"; değerler `/\d+\+/`, "4", `${articles.length}+`, "10+"), `proje satırları` (sayı = 4, her satır `a[href^="https://"]`, Scryno satırında `Sürüm 1.0.12`), `sürüm yoksa etiket yok` (VeloxCase satırında `.project-version` yok).
- [ ] **Step 2: Çalıştır** → FAIL. **Step 3: Uygula.** **Step 4: Çalıştır** → PASS.
- [ ] **Step 5: Commit** "Ana sayfa: Hakkımda ve Projeler".

### Task 4: Deneyim ve Teknolojiler

**Files:**
- Modify: `_includes/section-timeline.html`, `_includes/section-skills.html`, `_sass/sections/_timeline.scss`, `_sass/sections/_skills.scss`
- Test: `_tests/experience-skills.test.mjs`

**Interfaces:**
- Produces: `#deneyim .exp-row` (`.exp-date`, `.exp-title`, `.exp-role`, `.exp-tags li`, `.exp-type` = "İş" | "Staj" | "Eğitim"), `#teknolojiler .skill-group` (`h3` + `ul.tags li`).

- [ ] **Step 1: Test yaz**: `deneyim satırları` (sayı = timeline.yml girdisi, ilki "BtcTurk" + "Nisan 2023 - Şu An"), `teknoloji grupları` (her dil adı bir `h3`, toplam etiket sayısı = dil çocukları + skills-tools girdileri).
- [ ] **Step 2–4:** FAIL → uygula → PASS.
- [ ] **Step 5: Commit** "Ana sayfa: Deneyim ve Teknolojiler".

### Task 5: Makaleler, İletişim, alt bilgi, temizlik

**Files:**
- Modify: `_includes/section-articles.html`, `_includes/section-contact.html`, `_includes/footer.html`, `_sass/main.scss` (taban stiller, neumorphism ve AOS kalıntıları silinir), `_sass/sections/_articles.scss`, `_sass/sections/_contact.scss`, `gulpfile.js` (AOS vendor'ı), `_js/vendors/aos.js` (sil), derlenmiş `assets/css/*.min.css`, `assets/js/*.min.js`
- Test: `_tests/articles-contact.test.mjs`, `_tests/global.test.mjs`

- [ ] **Step 1: Test yaz**: `makaleler` (en çok 4 `.article-row`, her biri başlık + tarih + Medium bağlantısı; "Tüm yazılar" bağlantısı), `makale yoksa` (boş articles ile sayfa derlenir — `helpers` geçici veriyle derleme: `buildSite({articles: []})`; bölüm başlığı ve Medium bağlantısı var, hata yok), `iletişim` (mailto, GitHub, LinkedIn, Medium bağlantıları), `mobilde taşma yok` (390 px, animasyonlar bittikten sonra hiçbir görünür öğe sağ kenarı aşmaz), `odak görünür` (Tab ile ilk 5 odakta `outline-style` none değil), `dış istek yok`, `konsol hatası yok`, `404 sayfası` (başlık "Sayfa bulunamadı").
- [ ] **Step 2–4:** FAIL → uygula → PASS; `htmlproofer` (`LANG=C.UTF-8 …`) temiz.
- [ ] **Step 5: Commit** "Ana sayfa: Makaleler, İletişim ve temizlik".

### Task 6: PR

- [ ] Tüm testler + htmlproofer; masaüstü/mobil tam sayfa görüntüleri incelenir; PR açılır, kullanıcı onayıyla birleştirilir.
