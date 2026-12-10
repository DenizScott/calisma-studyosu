# Çalışma Stüdyosu (v2)

Üniversite dersleri ve dönemleri (**Vize / Final**) için geliştirilmiş, **çoklu ders destekli, mobil uyumlu ve tamamen ücretsiz** açık statik çalışma platformu.

## Mimari: Ders › Dönem › Çalışma Stüdyosu
1. **Ana Dersler Portalı (`#home`):** Tüm dersler (ör. `TAR 2002 Atatürk İlkeleri ve İnkılap Tarihi`, ileride `Genel İletişim` vb.) üst ders sekmelerinde ve ana sayfada listelenir.
2. **Ders İçi Dönem Sekmeleri (`#<dersId>`):** Seçilen dersin altında `Final Dönemi`, `Vize Dönemi` gibi alt sekmeler açılır.
3. **Çalışma Stüdyosu (`#<dersId>/<donemId>`):**
   - **🎬 Uzun Çalışma Videoları:** 720p HD görsel slayt videoları (`.mp4`), Türkçe altyazı (`.vtt`), `1x–2x` hız kontrolü ve tıklanabilir **Slayt/Bölüm Atlama**.
   - **🎧 Uzun & Detaylı Podcastler:** İki sesli (Ahmet & Emel) kapsamlı sesli ders anlatımları, mobil kilit ekranı kontrolü (`MediaSession API`) ve tam konuşma metni.
   - **🗺️ Zihin Haritası, Kronoloji ve Karşılaştırma Tabloları:** Anlık Türkçe arama destekli görsel yapı.
   - **🃏 Akıllı Bilgi Kartları:** Mobilde sola/sağa kaydırma (`swipe`), masaüstünde klavye kısayolları.
   - **⏱️ Gerçek Sınav Simülatörü & Konu Testleri:** Süreli optik formlu deneme ve yanlışları tekrar çözme.
   - **⚡ Yazdırılabilir Hızlı Özet:** Sınav sabahı son tekrar ekranı.

## Yeni Ders veya Dönem Nasıl Eklenir?
1. `data/<yeni_ders_id>/` klasöründe dönem tanımını (`final.json`, `vize.json`) ve modül JSON dosyalarını (`mod1.json` vb.) oluşturun.
2. Video ve ses dosyalarını `video/<yeni_ders_id>/` ve `audio/<yeni_ders_id>/` altına yerleştirin.
3. `data/manifest.json` içindeki `courses` dizisine yeni dersi ekleyin — site otomatik olarak yeni ders sekmesini ve alt dönemlerini oluşturur.

## Yerelde Test Etme
```bash
python -m http.server 8000
```
Tarayıcıdan `http://localhost:8000` adresine gidin.
