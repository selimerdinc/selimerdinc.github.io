# Ana sayfa yeniden tasarımı (selimerdinc.com)

## Amaç

Ana sayfa 2020 civarı "neumorphism" şablonundan kalma: gri zemin, yumuşak gölgeli kabarık
kartlar, her şey ortalı, emoji ikonlar, kart içinde kart. Kullanıcı tasarımın eski kaldığını
söyledi ve modern, sade bir görünüm istiyor. Scryno ve Red Pather'ın ayrıntılı bölümleri
ana sayfadan kalkacak; ikisinin artık kendi sayfaları var (scryno.selimerdinc.com,
redpather.selimerdinc.com). Kullanıcı ayrıca karşılama bölümünde "alanıyla ilgili güzel bir
şey" istedi.

## Hedefler

- Tek sütunlu, sola hizalı, sade düzen; koyu zemin, ince ayırıcılar, kırmızı (`#ff073a`) tek vurgu.
- Raleway (yerel, zaten yüklü) korunur; kimlik aynı, görünüm olgun.
- Bölümler ve sıra: Karşılama → Hakkımda → Ürünler/Projeler → Deneyim → Teknolojiler →
  Makaleler → İletişim → alt bilgi.
- Scryno ve Red Pather detay bölümleri ana sayfadan kalkar (ürün listesinde birer satır kalır).
- Karşılama: ad, unvan ve şirket, tek cümle tanım, "İletişime geç" + "CV" butonları, sosyal
  bağlantılar; yanında alanla ilgili imza öğe (aşağıda).
- İçerik mevcut veri dosyalarından gelmeye devam eder (`_data/projects.yml`, `timeline.yml`,
  `skills-*.yml`, `articles.json`, `releases.json`, `_config.yml`); günlük otomatik güncellemeler
  bozulmaz.

## Karşılama imza öğesi: "profil test koşusu"

Adın yanında terminal penceresi; içinde Robot Framework konsol çıktısı biçiminde bir test koşusu:

```
$ robot profil.robot
==============================================================
Selim Erdinç :: Test Otomasyon Mühendisi
==============================================================
Deneyim en az 4 yıl                                  | PASS |
Python, Robot Framework, Playwright                  | PASS |
Appium ile iOS ve Android otomasyonu                 | PASS |
CI/CD: Azure DevOps, Jenkins, GitHub Actions         | PASS |
Açık kaynak: Scryno, Red Pather, VeloxCase          | PASS |
==============================================================
5 tests, 5 passed, 0 failed
```

- Satırlar yeni `_data/profile-tests.yml` dosyasından gelir (`name` ve mobil için kısa
  `short`); metinler sitenin bugünkü Hakkımda vurgularından alınır (Appium, CI/CD: Azure,
  Jenkins, GitHub Actions) *(kurucu kararı)*. "Açık kaynak" satırı yalnızca deposu herkese
  açık ürünleri sayar: Scryno, Red Pather, VeloxCase; QAUIde'nin deposu özel *(kurucu kararı)*.
- Yıl sayısı Liquid ile hesaplanır (başlangıç Haziran 2022, mevcut `section-skills.html`
  mantığı) ve ilk satırın metnine yazılır; test sayısı satır sayısından.
- Sayfa açılınca satırlar bir kez sırayla belirir (tek orkestre an); `prefers-reduced-motion`
  veya JS kapalıyken tam çıktı doğrudan görünür. Ekran okuyucuya tek bir özet metin verilir,
  terminal `aria-hidden`.
- Mobilde terminal ad bloğunun altına iner; uzun satırlar kısaltılmış metinle sığar, yatay taşma yok.

## Bölümler

- **Hakkımda:** kısa paragraf (`about_me_description`) + 4 sayı; değerler bugünkü sitedekiyle
  aynı: hesaplanan yıl+, 4 şirket, `articles.json` sayısı + "+" (bugün 9+; betik 9 ile sınırlıyor,
  "+" bunu doğru kılar), 10+ açık kaynak *(kurucu kararı)*. Emoji yok. "Şu an BtcTurk" bilgisi
  karşılamaya taşınır.
- **Ürünler/Projeler:** `projects.yml`'den liste; her satır logo, ad, alt başlık, tek satır
  açıklama, (Scryno/Red Pather için) güncel sürüm, bağlantı. Kart ızgarası yerine satırlar.
- **Deneyim:** solda tarih, sağda şirket + rol + etiketler; zikzak zaman çizelgesi kalkar.
  Eğitim aynı listede, türü küçük etiketle.
- **Teknolojiler:** dillere göre gruplar ve araç kategorileri; düz etiketler. Sayaç kutuları kalkar.
- **Makaleler:** son 4 yazı; başlık, tarih, bir satır özet, etiketler; "Tüm yazılar Medium'da".
- **İletişim:** kısa cümle, e-posta (büyük), GitHub/LinkedIn/Medium/Instagram bağlantıları.

## Hedef dışı

- İçeriğin yeniden yazılması (metinler veri dosyalarından aynen gelir).
- Çok dilli sürüm, blog sayfaları, analitik değişikliği.
- 404 sayfasının yeniden tasarımı (yalnızca yeni stillerle uyumlu kalır).

## Kaçınılacaklar

- Her bölümde aynı kart kiti, emoji ikonlar, büyük harf etiketler, her bölüme kayarak giren animasyonlar.
- Veri dosyası ya da otomatik güncelleme iş akışlarının bozulması.
- JS kapalıyken ya da hareket azaltıldığında gizli kalan içerik.

## Yaklaşımlar

1. **Mevcut Jekyll şablonlarını ve SCSS'i yerinde yeniden yazmak (seçilen).** GitHub Pages klasik
   derlemesi, veri dosyaları ve iş akışları aynen kalır.
2. Astro/Next gibi bir çatıya geçmek: Pages yayınını ve veri iş akışlarını değiştirir, bu iş için
   gereksiz. Elendi.
3. Yalnızca renk/gölge ayarı: "eski" görünümün kaynağı düzen ve kart kiti; yetmez. Elendi.

## Kararlar (kurucu)

- AOS kütüphanesi ve kayarak giriş animasyonları kaldırılır (tek hareket anı terminaldir).
- Yazı makinesi efekti (TxtRotate) kalkar.
- `_config.yml`'deki `show_scryno_card` / `show_redpather_card` ve ilgili include/SCSS dosyaları silinir.
- Testler: `_tests/` (Jekyll alt çizgili klasörü yayınlamaz) altında Node `node:test` + Playwright,
  derlenmiş site üzerinde; yalnızca yerelde çalışır, CI'a eklenmez (CI'da Jekyll + htmlproofer
  sürer) *(kurucu kararı)*.
