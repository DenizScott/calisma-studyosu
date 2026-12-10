# Çalışma Stüdyosu

Üniversite sınavlarına kısa sürede ve aktif öğrenme yöntemleriyle hazırlanmak için geliştirilmiş, **mobil uyumlu, modüler ve tamamen ücretsiz** açık statik web uygulaması.

## Özellikler
- **🎧 Sesli Podcast Stüdyosu:** 1x–2x hız kontrollü, kilit ekranı destekli (`MediaSession API`) ve transkriptli sesli özetler.
- **🗺️ Zihin Haritası, Kronoloji ve Karşılaştırma Tabloları:** Anlık Türkçe arama destekli etkileşimli konu ağacı ve sınav tuzak tabloları.
- **🃏 Akıllı Bilgi Kartları (Flashcards):** Mobilde sola/sağa kaydırma (`swipe`), masaüstünde klavye kısayolları (`Boşluk`, `←`, `→`) ve "Sadece Bilmediklerim" filtresi.
- **⏱️ Gerçek Sınav Simülatörü & Konu Testleri:** Geri sayım sayacı, optik form soru haritası, modül bazlı başarı analizi ve yanlış soruları tekrar çözme akışı.
- **⚡ Yazdırılabilir Hızlı Özet:** Sınav sabahı 10 dakikalık son tekrar ekranı.
- **📱 PWA / Mobil Hazır:** Telefon tarayıcısından "Ana Ekrana Ekle" ile uygulama gibi kullanılabilir; tüm ilerleme yalnızca kullanıcının kendi tarayıcısında (`localStorage`) saklanır.

## Klasör Yapısı (Geliştirmeye Açık Mimari)
```text
├── index.html                  # Uygulama kabuğu ve mobil alt menü
├── manifest.webmanifest        # PWA tanımı
├── css/styles.css              # Tema değişkenleri ve mobil-öncelikli stiller
├── js/
│   ├── main.js                 # Ders seçici, sekme yönetimi ve başlatıcı
│   ├── dataLoader.js           # data/manifest.json üzerinden dinamik yükleyici
│   ├── storage.js              # Ders bazlı localStorage yönetimi
│   ├── utils.js                # Ortak yardımcılar
│   └── ui/                     # Her sekme ayrı modül (dashboard, podcast, mindmap, flashcards, quiz, cheat)
├── data/
│   ├── manifest.json           # Tüm derslerin kayıt defteri
│   └── tar2002/                # TAR 2002 ders tanımı ve 4 modül JSON'u
└── audio/
    └── tar2002/                # Mobil için optimize edilmiş MP3 podcast dosyaları
```

## Yeni Ders veya Modül Nasıl Eklenir?
1. `data/<yeni_ders_id>/` klasöründe `course.json` ve `mod1.json` dosyalarını `data/tar2002/` şemasını örnek alarak oluşturun.
2. Ses dosyası varsa `audio/<yeni_ders_id>/` altına koyun.
3. `data/manifest.json` içindeki `courses` dizisine yeni dersi ekleyin — üst çubuktaki **Ders Seçici** otomatik olarak görünür!
4. Yeni bir özellik (ör. Pomodoro sayacı veya kişisel notlar) eklemek için `js/ui/` altına yeni bir ES modülü ekleyip `index.html` ve `js/main.js` üzerinden bağlamanız yeterlidir.

## Yerelde Çalıştırma
ES modülleri (`fetch`) nedeniyle dosyayı yerel bir sunucu üzerinden açın:
```bash
python -m http.server 8000
```
Ardından tarayıcıdan `http://localhost:8000` adresine gidin.
