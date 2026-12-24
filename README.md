# SATOM Ulaştırma Hizmetleri

Samandıra Mesleki ve Teknik Anadolu Lisesi için hazırlanan ders uygulamasının güncelleme deposu.
Kurulu uygulamalar yeni sürümü buradan kendiliğinden indirir.

Uygulama yalnızca eğitim amaçlıdır, ticari amaç taşımaz. İçindeki belgeler gerçek değildir. Ders içeriklerinde kaynak olarak MEB kaynakları kullanılmıştır.

- `surum.json`: yayındaki sürüm
- `parca/`: ders dosyasının parçaları (elle değiştirmeyin)
- `arac/yayinla.py`: yeni sürüm hazırlama aracı
- `arac/masaustu/`: Windows uygulamasının kaynak dosyaları

## Yeni sürüm yayınlama

1. Ders dosyasındaki `<meta name="satom-surum" content="...">` sayısını artırın.
2. `python3 arac/yayinla.py ders.html "Bu sürümde neler değişti"`
3. Değişiklikleri `main` dalına gönderin.

Yayındaki ders dosyasını geri birleştirmek için: `python3 arac/birlestir.py ders.html`
