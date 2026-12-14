# Ana sayfa: hareket ve canlılık (kısa tasarım)

## Neden
Yeniden tasarımdan sonra kullanıcı: altı çizili bağlantılar "sayfada bir hata varmış gibi" duruyor; site
animasyonsuz, "dümdüz akıyor", albenisi yok. İlk spec'teki "tek hareket anı" kararı bu geri bildirimle kalktı.

## Onaylanan yön
- Bağlantılar: kalıcı alt çizgi yok; üzerine gelince soldan uzayan ince kırmızı çizgi. İletişimdeki
  GitHub/LinkedIn/Medium/Instagram simgeli hap düğmeler. E-posta büyük; yanında "Kopyala" düğmesi (yalnız JS ile).
- Kaydırınca bir kez belirme: bölüm başlığı (kırmızı çizgi uzayarak) ve içerik öğeleri sırayla.
- Hakkımda sayıları görününce 0'dan sayar.
- Deneyim: solda dikey çizgi, kaydırdıkça kırmızı dolar; her satırın noktası görününce yanar.
- Projeler: fareyi izleyen hafif kırmızı ışık, logo hafif büyür.
- Karşılama: silik nokta ızgarası + yavaş kayan kırmızı ışık.
- Karşılamadan sonra beliren ince üst menü: bölüm bağlantıları, bulunulan bölüm işaretli, üstte ilerleme çubuğu.
- Alt bilgi terminal temasına bağlanır.

## Kurallar (değişmez)
- JS kapalı ya da `prefers-reduced-motion: reduce` → tüm içerik baştan görünür, hareket yok. Gizleme sınıfı
  yalnız app.js çalışınca eklenir; yüklenişte görünür alandaki öğeler hemen "görünmüş" sayılır.
- Dış kütüphane yok; vanilla JS + CSS. Yatay taşma yok (390 px). Klavye odağı görünür.

## Yaklaşımlar
1. Elle yazılmış IntersectionObserver + CSS (seçilen): küçük, tam kontrol, mevcut test düzeniyle uyumlu.
2. GSAP/AOS gibi kütüphane: ağırlık ve az önce kaldırılan bağımlılığın geri gelmesi; elendi.
