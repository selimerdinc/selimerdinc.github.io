# Ürün sayfaları: scryno.selimerdinc.com ve redpather.selimerdinc.com

## Amaç

Scryno ve Red Pather şu an selimerdinc.com ana sayfasında uzun bölümler olarak duruyor.
Her ürünün kendi adresi ve kendi modern, tek sayfalık tanıtım sitesi olsun; ana site
bu sayfalara kısa kartlarla yönlendirsin. Ziyaretçi ürün adresine geldiğinde ne olduğunu
hemen anlasın ve tek tıkla son sürümü indirebilsin.

## Hedefler

- `scryno.selimerdinc.com` ve `redpather.selimerdinc.com` adreslerinde birer ürün sayfası.
- Sayfalar tamamen Türkçe, koyu ve modern; her ürün kendi rengiyle
  (Scryno `#6366f1` mor, Red Pather `#ff073a` kırmızı).
- "İndir" butonu her zaman son sürümün dosyasına gider ve sürüm numarasını gösterir;
  sürüm elle güncellenmez.
- Ana sitedeki Scryno ve Red Pather bölümleri kısalır, ürün sayfalarına bağlanır.

## Hedef dışı

- Çok dilli (TR/EN) içerik, blog, sürüm notları sayfası, analitik.
- Uygulamaların kendisinde değişiklik.

## Kaçınılacaklar

- Site değişikliği yüzünden yeni bir Scryno sürümünün yayınlanması.
- Sürüm bilgisi alınamadığında boş ya da bozuk bir indirme butonu.
- Ağır framework, derleme adımı; sayfa JS kapalıyken de okunabilir ve indirilebilir olmalı.

## Kısıtlar

- Barındırma: kullanıcının Oracle Cloud sunucusu `140.238.247.185` (kullanıcı `ubuntu`, sistem Nginx'i,
  certbot), qauide ve veloxcase ile aynı. DNS Cloudflare'de; A kaydı, turuncu bulut.
  (Kullanıcı kararı: GitHub Pages yerine "sunucu tarafına atalım".)
- Bu oturum sunucuya erişemez; sunucudaki tek seferlik kurulumu kullanıcı çalıştırır.
- Scryno'nun `.github/workflows/release.yml` iş akışı `main`'e her push'ta sürüm üretiyor.
- Gerçek uygulama ekran görüntüsü depolarda yok (yalnızca ikonlar:
  `scryno/build/icon.png` 1024px, `redpather/static/img/rplogo.png` 1024px).

## Yaklaşımlar

1. **Her ürünün kendi deposunda `docs/` klasörü (seçilen)**, sunucuya GitHub Actions ile
   kopyalanır (önce GitHub Pages düşünülmüştü; kullanıcı kendi sunucusunu seçti).
   Site ürünle birlikte yaşar, sürüm bilgisi aynı depodan gelir, ek depo yok.
   Bedeli: Scryno sürüm iş akışına `paths-ignore` eklemek gerekir.
2. Ayrı site depoları (`scryno-site`, `redpather-site`): ürün deposu temiz kalır ama
   iki depo daha bakım ister. Seçilmedi.
3. Vercel: hızlı ama barındırma iki yere bölünür. Seçilmedi.

Kullanıcı 1. yaklaşımı seçti ("docs klasörüyle devam et").

## Tasarım

### Teknik yapı (her iki depoda aynı)

```
docs/
  index.html      # tek sayfa, statik içerik
  404.html
  assets/
    style.css
    app.js        # sürüm bilgisi + kopyala butonu, küçük ve bağımsız
    icon.webp, icon-192.png, favicon-32.png, apple-touch-icon.png
    og-image.png  # 1200×630 paylaşım görseli
```

- Düz HTML/CSS/JS; derleme yok, dış istek yok (font dahil — sistem fontu
  `-apple-system, BlinkMacSystemFont, "Segoe UI", …` kullanılır; ziyaretçilerin çoğu Mac'te).
- Sürüm: `app.js`, `https://api.github.com/repos/selimerdinc/<repo>/releases/latest`
  çağırır; Scryno için `.dmg`, Red Pather için `.zip` dosyasını bulur, buton bağlantısını ve
  "v1.0.12" etiketini günceller. HTML içinde bugünkü sürüm ve
  `…/releases/latest` bağlantısı hazır yazılıdır; istek başarısız olursa (oran sınırı,
  JS kapalı) bu yedek görünür.
- SEO: başlık, açıklama, canonical, Open Graph / Twitter kartı, `lang="tr"`.
- Erişilebilirlik: anlamlı başlık sırası, odak görünür, `prefers-reduced-motion` desteği,
  AA kontrast.

### Sayfa düzeni

```
┌──────────────────────────────────────────────┐
│ [ikon] Scryno            Özellikler Kurulum SSS│  yapışkan üst çubuk
├──────────────────────────────────────────────┤
│  Android ve iPhone'unu Mac'inde yansıt.        │  büyük başlık, ürün renginde
│  Ücretsiz. Hesap yok, lisans yok.              │  ışıma (gradient glow)
│  [ İndir · v1.0.12 ]  [ GitHub ]               │
│  $ brew install --cask scryno        [Kopyala] │
│  macOS 14+ · Apple Silicon                     │
│        ┌───────── pencere maketi ─────────┐    │  CSS ile çizilmiş uygulama
│        │  ikon + telefon silüeti           │    │  penceresi (ekran görüntüsü
│        └──────────────────────────────────┘    │  gelince değiştirilebilir)
├──────────────────────────────────────────────┤
│  Özellik kartları (3×2 ızgara)                │
├──────────────────────────────────────────────┤
│  Nasıl çalışır: 1 Kur → 2 İzin ver → 3 Bağlan │
├──────────────────────────────────────────────┤
│  Kurulum: Homebrew | DMG sekmeleri + Gatekeeper│
├──────────────────────────────────────────────┤
│  SSS (details/summary)                        │
├──────────────────────────────────────────────┤
│  Selim Erdinç · selimerdinc.com · GitHub      │
└──────────────────────────────────────────────┘
```

**Scryno içeriği** (README'den): Android yansıtma ve kontrol (dokunma, klavye, pano,
dosya bırakma), iPhone Mirroring entegrasyonu, kablosuz Android (6 haneli eşleştirme),
kayıt ve ekran görüntüsü, sanal ekran / kamera, kalıcı ayarlar. Kurulum: Homebrew tap +
cask, DMG + "sağ tık → Aç", Ekran Kaydı / Erişilebilirlik / Otomasyon izinleri.
Gereksinim: macOS 14+ (Sonoma), Apple Silicon (cask'tan).

**Red Pather içeriği** (README'den): TrueScan ile akıllı tarama, sağlık skorlu locator
üretimi (ID, Accessibility ID, XPath), Self-Healing XPath, Gemini destekli adlandırma ve
görsel denetim, test kaydedici → Robot Framework / Pytest, Crash Detective + Jira.
"Nasıl çalışır" yerine Hızlı Başlangıç (Appium başlat → Red Pather'ı aç → ayarlar → Cmd+S)
ve kısayollar tablosu. Kurulum: Homebrew (`brew tap selimerdinc/redpather` +
`brew install --cask redpather`; tap `selimerdinc/homebrew-redpather` içindeki cask 1.3.3,
güncel — depodaki eski `redpather.rb` formülü kullanılmaz), ZIP + Uygulamalar klasörü +
Gatekeeper. Gereksinim satırı: "macOS · Apple Silicon · Appium 2 gerekir"; AI özellikleri
için Gemini API anahtarı SSS'de belirtilir *(kurucu kararı: ZIP `macos-latest`, yani arm64
üzerinde derleniyor; en düşük macOS sürümü belirtilmiyor)*.

### Ana site değişiklikleri (selimerdinc.github.io)

- `_data/projects.yml`: Scryno ve Red Pather `link` alanları alt alan adlarına.
- Scryno ve Red Pather bölümleri: uzun kurulum rehberleri kaldırılır; her biri logo,
  kısa açıklama, sürüm etiketi ve "Ürün sayfası →" + "İndir" butonlu kompakt bir karta döner.
- Bağlantılar ürün sayfaları DNS'i çalışana kadar kırılmasın diye ana site değişikliği,
  ürün sayfaları yayına girdikten sonra birleştirilir.

### Ürün depolarındaki diğer değişiklikler

- Scryno `release.yml`: `push` tetikleyicisine `paths-ignore: ['docs/**']`.
  `paths-ignore` yalnızca tüm değişiklik `docs/` altındaysa çalışmayı atlar; bu PR
  `release.yml`'ı da değiştirdiği için squash birleştirme mesajına `[skip ci]` eklenir,
  böylece birleştirme yeni sürüm üretmez *(kurucu kararı)*.
- README'lere web sitesi bağlantısı (bir satır; aynı `[skip ci]` birleştirmesinde).

### Yayın (sunucu)

- Her ürün deposunda `.github/workflows/site.yml` ("Siteyi yayınla"): `main`'e push'ta
  `docs/**` değişince ve elle; `appleboy/scp-action` ile `docs/` içeriğini (`_test/` hariç)
  `/var/www/<ürün>/` klasörüne kopyalar. Secret'lar: `SSH_HOST`, `SSH_USERNAME`, `SSH_KEY`
  (VeloxCase ile aynı adlar; anahtar siteye özel yeni bir ed25519 anahtarı).
- `deploy/site-kurulum.sh` (ürün deposunda, yayınlanmaz): `/var/www/<ürün>` oluşturur ve
  `ubuntu`'ya verir, `/etc/nginx/sites-available/<ürün>.selimerdinc.com` yazar (statik `root`,
  `try_files`, özel 404, güvenlik başlıkları, `assets/` için uzun önbellek, gzip), etkinleştirir,
  `nginx -t` + reload, `certbot --nginx -d <ürün>.selimerdinc.com`.
- Sunucu adresi yalnızca secret ve DNS'te; başka sunucuya geçiş = betiği orada çalıştır,
  secret + A kaydını değiştir.

### Kullanıcının yapacakları

1. Cloudflare: `scryno` CNAME kaydını sil; `A scryno → 140.238.247.185` ve
   `A redpather → 140.238.247.185`, turuncu bulut.
2. Yeni anahtar (`ssh-keygen -t ed25519 -f ~/.ssh/site-deploy`), sunucuya ekle, iki depoya
   üç secret.
3. Sunucuda bir kez `sudo bash site-kurulum.sh <ürün>`.
4. İstenirse gerçek ekran görüntüleri; gelene kadar CSS maket kullanılır.

## Teslim sırası

1. Scryno deposu: `docs/` + `paths-ignore` → PR → onayla birleştir.
2. Red Pather deposu: `docs/` → PR → onayla birleştir.
3. DNS + secret + sunucu kurulumu, ilk yayın, adresler doğrulanır.
4. Ana site: kartlar ve bağlantılar → PR → onayla birleştir.

## Kurucuya bırakılanlar

Renk tonları, ışıma/animasyon detayları, ikon seçimi (SVG sprite), SSS soruları,
OG görselinin nasıl üretileceği (sayfanın Playwright ekran görüntüsü önerilir).
