# Ürün Alt Alan Adları Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** scryno.selimerdinc.com ve redpather.selimerdinc.com adreslerinde, her ürünün kendi deposunun `docs/` klasöründen yayınlanan modern Türkçe ürün sayfaları; ana sitede bunlara kısa kartlar.

**Architecture:** Her ürün deposunda `docs/` altında düz HTML/CSS + tek küçük `app.js` (sürüm bilgisi, kopyala). `site.yml` iş akışı `docs/` içeriğini (`_test/` hariç) SSH ile kullanıcının Oracle sunucusundaki `/var/www/<ürün>/` klasörüne kopyalar; Nginx statik sunar, Cloudflare önünde. Ana site (Jekyll) yalnızca veri ve şablon değişikliği alır.

**Tech Stack:** HTML5, CSS (custom properties, grid), vanilla JS (ES2020), Node 22 `node:test` + Playwright (ortamda kurulu) testler için.

**Spec:** `docs/superpowers/specs/2026-12-14-urun-alt-alan-adlari-design.md`

## Global Constraints

- Tüm görünür metin Türkçe; `<html lang="tr">`.
- Renkler: Scryno `#6366f1`, Red Pather `#ff073a`; koyu zemin.
- Dış istek yok; tek istisna `https://api.github.com/repos/selimerdinc/<repo>/releases/latest`.
- Font: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (yükleme yok).
- Sayfa JS kapalıyken okunur ve indirme butonu `…/releases/latest` adresine gider.
- Scryno gereksinimi: "macOS 14+ · Apple Silicon". Red Pather: "macOS · Apple Silicon · Appium 2 gerekir".
- Homebrew: `brew tap selimerdinc/scryno https://github.com/selimerdinc/scryno` + `brew install --cask scryno`; `brew tap selimerdinc/redpather` + `brew install --cask redpather`.
- Scryno birleştirmesi `[skip ci]` içeren squash mesajıyla yapılır; `release.yml` push tetikleyicisine `paths-ignore: ['docs/**']`.
- Her PR yalnızca kullanıcının açık onayıyla birleştirilir. Ana site PR'ı, iki adres HTTPS ile açıldıktan sonra birleştirilir.

## Review Focus

1. GitHub API 403 (oran sınırı) / ağ hatası → buton yedek bağlantıda ve yazılı sürümde kalır, konsola hata atılmaz. (Task 1 testi `api hatasında yedek kalır`)
2. Son sürümde beklenen uzantıda dosya yoksa (ör. yalnızca `.rb` ya da ZIP) → yedek kalır, yanlış dosyaya bağlanmaz. (Task 1 `pickRelease uzantı yoksa null`)
3. 390 px genişlikte yatay taşma (uzun `brew` komutu) → komut kutusu kendi içinde kayar, sayfa taşmaz. (Task 2 `mobilde taşma yok`)
4. `prefers-reduced-motion: reduce` → ışıma/giriş animasyonları kapalı. (Task 2 `azaltılmış hareket`)
5. Pano API'si yok/izin reddi (http, eski Safari) → Kopyala butonu hata atmaz, "Seçip kopyalayın" ipucuna döner. (Task 1 `pano yoksa ipucu`)

---

### Task 1: Scryno — sürüm ve kopyala betiği

**Files:**
- Create: `/home/user/scryno/docs/assets/app.js`
- Test: `/home/user/scryno/docs/_test/app.test.mjs`

**Interfaces:**
- Produces (HTML sözleşmesi, Task 2 ve 4 bunu kullanır):
  - `<a data-download data-repo="selimerdinc/scryno" data-ext=".dmg" href="https://github.com/selimerdinc/scryno/releases/latest">` — betik `href`'i dosya adresiyle değiştirir.
  - `<span data-version>1.0.12</span>` — betik metni `1.0.13` gibi günceller (öneksiz).
  - `<button data-copy="brew install --cask scryno">Kopyala</button>` — başarıda 2 sn "Kopyalandı", başarısızlıkta "Seçip kopyalayın".
- Produces (JS): `pickRelease(json: object, ext: string) -> {version: string, url: string} | null`; `globalThis.SiteRelease = { pickRelease }`, Node'da `module.exports` yok — test dosyayı `vm` ile çalıştırıp `SiteRelease`'i okur.
  - `version`: `json.name` içindeki ilk `\d+\.\d+\.\d+`, yoksa `json.tag_name` başındaki `v` atılmış hâli.
  - `url`: `json.assets[]` içinde adı `ext` ile biten ilk dosyanın `browser_download_url`'i; yoksa `null` döner.

- [ ] **Step 1: Write the failing tests** — `node:test` ile:
  - `pickRelease scryno`: `{name:"Scryno 1.0.12", tag_name:"build-12", assets:[{name:"scryno.rb",…},{name:"Scryno-1.0.12-arm64.dmg", browser_download_url:"https://x/d.dmg"}]}`, `.dmg` → `{version:"1.0.12", url:"https://x/d.dmg"}`.
  - `pickRelease redpather`: `{name:"v1.3.3", tag_name:"v1.3.3", assets:[{name:"RedPather-v1.3.3-macOS.zip", browser_download_url:"https://x/r.zip"}]}`, `.zip` → `{version:"1.3.3", url:"https://x/r.zip"}`.
  - `pickRelease uzantı yoksa null`: yalnızca `.rb` varken `.dmg` → `null`.
  - Playwright (`chromium`, `file://` yerine `docs/` üzerinde `node:http` statik sunucu): `api başarılı` — `page.route('https://api.github.com/**')` sahte JSON döner; `[data-download]` href'i `https://x/d.dmg`, `[data-version]` `1.0.99`. Bu test Task 2'nin `index.html`'ine ihtiyaç duyar; Task 1'de geçici bir `_test/fixture.html` sözleşme işaretleriyle kullanılır.
  - `api hatasında yedek kalır`: route 403 döner → href `https://github.com/selimerdinc/scryno/releases/latest`, sürüm `1.0.12`, `pageerror` olayı yok.
  - `pano yoksa ipucu`: `navigator.clipboard` silinmiş sayfada butona tıkla → metin `Seçip kopyalayın`.
- [ ] **Step 2: Run** `node --test docs/_test/` (çalışma dizini `/home/user/scryno`) — Expected: FAIL (app.js yok).
- [ ] **Step 3: Implement `app.js`** — IIFE; `DOMContentLoaded`'da her `[data-download]` için `fetch(api, {headers:{Accept:'application/vnd.github+json'}})`, `res.ok` değilse sessizce çık; `try/catch` tüm hata yollarını yutar. Kopyala: `navigator.clipboard?.writeText` yoksa ya da reddedilirse ipucu.
- [ ] **Step 4: Run** `node --test docs/_test/` — Expected: tüm testler PASS.
- [ ] **Step 5: Commit** (dal `claude/clever-babbage-mdn43x`, depo scryno): `git add docs/assets/app.js docs/_test && git commit -m "Ürün sayfası: sürüm ve kopyala betiği"`

### Task 2: Scryno — sayfa, stil, görseller, yayın dosyaları

**Files:**
- Create: `/home/user/scryno/docs/index.html`, `docs/404.html`, `docs/assets/style.css`, `docs/assets/icon.webp` (256 px, `build/icon.png`'den), `docs/assets/icon-192.png`, `docs/assets/favicon-32.png`, `docs/assets/apple-touch-icon.png` (180), `docs/assets/og-image.png` (1200×630)
- Modify: `docs/_test/app.test.mjs` (fixture yerine `index.html` kullan; `fixture.html` silinir)
- Test: `/home/user/scryno/docs/_test/page.test.mjs`

**Interfaces:**
- Consumes: Task 1 HTML sözleşmesi.
- Produces: bölüm kimlikleri `#ozellikler`, `#nasil`, `#kurulum`, `#sss`; Task 4 aynı iskeleti kopyalar.

- [ ] **Step 1: Write the failing tests** (Playwright, yerel statik sunucu):
  - `içerik`: `title` "Scryno — Android ve iPhone yansıtma | Ücretsiz"; `h1` tek; `#ozellikler .card` sayısı 6; `#kurulum` içinde `brew install --cask scryno` ve "Sağ tıklayıp Aç" metni; `meta[property="og:image"]` `https://scryno.selimerdinc.com/assets/og-image.png`; `link[rel=canonical]` `https://scryno.selimerdinc.com/`.
  - `mobilde taşma yok`: 390×844'te `document.documentElement.scrollWidth <= 390`.
  - `azaltılmış hareket`: `reducedMotion:'reduce'` ile `.hero` hesaplanan `animation-name` `none`.
  - `dış istek yok`: `api.github.com` dışında `localhost` olmayan istek sayısı 0.
  - `js kapalı`: `javaScriptEnabled:false` ile indirme bağlantısı `…/releases/latest`, `#sss details` 4+ adet görünür.
  - `404`: `/404.html` başlığı "Sayfa bulunamadı", ana sayfaya bağlantı var.
- [ ] **Step 2: Run** `node --test docs/_test/` — Expected: FAIL.
- [ ] **Step 3: Implement** sayfayı spec'teki düzenle (üst çubuk, hero + CSS pencere maketi, 6 özellik kartı, 3 adım, Homebrew/DMG sekmeleri `details` ya da radio ile JS'siz, SSS ≥4 soru: ücretsiz mi, hangi Mac'ler, hangi izinler neden, Windows?). İçerik metinleri README'den Türkçe. Görseller: `python3 -c` + Pillow ya da Playwright ile; OG görseli `index.html` hero'sunun 1200×630 ekran görüntüsü.
- [ ] **Step 4: Run** `node --test docs/_test/` — Expected: PASS. Ek olarak masaüstü 1440 ve mobil 390 ekran görüntüsünü kendin incele.
- [ ] **Step 5: Commit** `git add docs && git commit -m "Ürün sayfası: Scryno tanıtım sitesi"`

### Task 3: Scryno — sürüm iş akışı, README, PR

**Files:**
- Modify: `/home/user/scryno/.github/workflows/release.yml` (`on.push.paths-ignore: ['docs/**', 'deploy/**', '.github/workflows/site.yml']`), `/home/user/scryno/README.md` (başlığın altına `🌐 https://scryno.selimerdinc.com`)
- Create: `/home/user/scryno/.github/workflows/site.yml`, `/home/user/scryno/deploy/site-kurulum.sh`

- [ ] **Step 1:** Düzenlemeleri yap; `python3 -c "import yaml;print(yaml.safe_load(open('.github/workflows/release.yml'))[True]['push'])"` — Expected: `branches: ['main']` ve üç `paths-ignore` girdisi.
- [ ] **Step 1b: `site.yml`** — `on: push: branches [main], paths ['docs/**', '.github/workflows/site.yml']` + `workflow_dispatch`; adımlar: checkout, `rm -rf docs/_test`, `appleboy/scp-action@v0.1.7` (`source: docs/*`, `target: /var/www/scryno`, `strip_components: 1`, `rm: false`), secret'lar `SSH_HOST`/`SSH_USERNAME`/`SSH_KEY`. `concurrency: site-deploy`. Doğrulama: `actionlint` (yoksa `python3 -c yaml.safe_load`).
- [ ] **Step 1c: `deploy/site-kurulum.sh <ürün>`** — `set -euo pipefail`; argüman `scryno|redpather` dışında çıkış 1; idempotent (var olan Nginx dosyası ve sertifika yeniden yazılmaz/istenmez); Nginx bloğu: `listen 80`, `server_name <ürün>.selimerdinc.com`, `root /var/www/<ürün>`, `try_files $uri $uri/ =404`, `error_page 404 /404.html`, güvenlik başlıkları (VeloxCase'teki set; CSP `default-src 'self'; connect-src 'self' https://api.github.com; img-src 'self' data:; style-src 'self'; script-src 'self'`), `location /assets/ { expires 30d; }`, `gzip on` türleri. Sonra `nginx -t && systemctl reload nginx` ve `certbot --nginx -d <ürün>.selimerdinc.com --non-interactive --agree-tos --no-redirect` (e-posta opsiyonel ikinci argüman; yoksa `--register-unsafely-without-email`). `--no-redirect`: Cloudflare SSL modu bilinmiyor, Flexible'da yönlendirme döngüsü olmasın; HTTPS yönlendirmesini Cloudflare yapar. Doğrulama: `bash -n` ve `shellcheck` (varsa); Nginx bloğunu Docker yoksa `nginx -t -c` ile yerelde test et (nginx kuruluysa).
- [ ] **Step 2: Commit + push** `git -c push.negotiate=true push -u origin claude/clever-babbage-mdn43x`.
- [ ] **Step 3: PR aç** (`gh api repos/selimerdinc/scryno/pulls`), gövdede birleştirmenin `[skip ci]` ile yapılacağı yazılır. Kullanıcı onayı gelince: `gh api -X PUT …/pulls/N/merge -f merge_method=squash -f commit_title="Ürün tanıtım sitesi (docs/) [skip ci]"`.
- [ ] **Step 4: Verify** birleştirmeden sonra `gh api repos/selimerdinc/scryno/actions/runs?per_page=3` — Expected: birleştirme commit'i için "macOS sürümü" çalışması yok.

### Task 4: Red Pather — site ve PR

**Files:**
- Create: `/home/user/redpather/docs/` altında Task 1–2 ile aynı dosya seti; ikon kaynağı `static/img/rplogo.png`; Task 3'teki `site.yml` ve `deploy/site-kurulum.sh` kopyası (`redpather` değerleriyle).
- Modify: `/home/user/redpather/README.md` (site bağlantısı satırı).
- Test: `docs/_test/app.test.mjs`, `docs/_test/page.test.mjs` (Scryno'dan kopya, değerler değişir)

**Interfaces:**
- Consumes: Task 1 sözleşmesi (`data-repo="selimerdinc/redPather"`, `data-ext=".zip"`, yedek sürüm `1.3.3`), Task 2 iskeleti.

- [ ] **Step 1: Testleri kopyala ve değerleri değiştir:** title "Red Pather — Mobil test otomasyonu için element denetleyici", özellik kartı 6 (TrueScan, Akıllı locator + sağlık skoru, Self-Healing XPath, Gemini destekli adlandırma/denetim, Kaydedici → Robot/Pytest, Crash Detective + Jira), `#nasil` yerine `#baslangic` (4 adım) ve `#kisayollar` tablosu (4 satır), kurulumda `brew install --cask redpather` ve ZIP + Uygulamalar klasörü metni, gereksinim satırı Global Constraints'teki gibi.
- [ ] **Step 2: Run** `node --test docs/_test/` — Expected: FAIL.
- [ ] **Step 3: Implement** Scryno iskeletinden, kırmızı tema.
- [ ] **Step 4: Run** — Expected: PASS; ekran görüntülerini incele.
- [ ] **Step 5: Commit, push, PR.** Red Pather sürümleri yalnızca `v*` etiketinde tetiklendiği için `[skip ci]` gerekmez; normal squash.

### Task 5: Yayın — sunucu ve alan adları

- [ ] **Step 1:** Kullanıcı: Cloudflare A kayıtları, secret'lar, `sudo bash site-kurulum.sh scryno` ve `… redpather`.
- [ ] **Step 2:** "Siteyi yayınla" iş akışını her iki depoda çalıştır (birleştirme push'u tetikler; değilse kullanıcı Actions'tan elle çalıştırır). `gh api repos/selimerdinc/<repo>/actions/runs?per_page=3` — Expected: `site.yml` çalışması `success`.
- [ ] **Step 3: Verify** kullanıcıdan iki adresi tarayıcıda açmasını iste (bu ortam o hostlara erişemez). Expected: sayfa, kilit simgesi, İndir butonunda güncel sürüm.

### Task 6: Ana site — kısa kartlar ve bağlantılar

**Files:**
- Modify: `/home/user/selimerdinc.github.io/_data/projects.yml` (Scryno/Red Pather `link`), `_includes/section-scryno.html`, `_includes/section-redpather.html`, `_sass/sections/_scryno.scss`, `_sass/sections/_redpather.scss`, derlenmiş `assets/css/main.min.css`

- [ ] **Step 1:** Bölümleri kompakt karta çevir: logo, bir paragraf, `{% include release-info.html key=… %}` sürüm etiketi, "Ürün sayfası →" (alt alan adı) ve "İndir" butonları; kurulum rehberi metinleri kaldırılır.
- [ ] **Step 2: Verify** `mkdir -p _site && npx gulp build && rm -rf _site`; `bundle exec jekyll build -d /tmp/claude-0/s/888629496623/scratchpad/site`; `LANG=C.UTF-8 LC_ALL=C.UTF-8 htmlproofer … --disable-external --no-enforce-https` — Expected: hata yok; `grep -c 'scryno.selimerdinc.com'` çıktıda ≥2.
- [ ] **Step 3:** Bölüm ekran görüntülerini (`secshots.js`) incele; değişmeyen bölümler önceki taban çizgisiyle aynı.
- [ ] **Step 4: Commit, push, PR.** Kullanıcı onayı + Task 5 doğrulanmış olmadan birleştirme.
