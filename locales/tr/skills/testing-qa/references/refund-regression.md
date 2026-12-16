# İade regresyon senaryoları

En küçük para biriminde 10.000 tahsil edilmiş tek kullanımlık bir sipariş oluştur. A ve B, aynı siparişin artan sürüm numaralarını ve sırasıyla 2.500 ve 10.000 birikimli iade tutarını taşıyan doğrulanmış iki kayıttır. Yeniden başlatmayı canlandırdıktan sonra da kalıcı bildirim kayıtlarını say.

| Teslim sırası | Beklenen sonuç |
|---|---|
| A, A | 2.500, `partially_refunded`, tek bildirim |
| B, A | 10.000, `refunded`, yalnızca B bir geçiş olarak kaydedilir |
| İki işleyicide A | İkisi de ilk durumu okur, tek geçiş kaydedilir |
| A okuma sonrası durur, B kaydedilir, A devam eder | Tam iade korunur, yalnızca B kuyruğa alınır |
| Commit öncesi dur, A'yı tekrar dene | Tekrardan önce yarım kayıt yoktur, sonrasında tek kalıcı etki vardır |
| Commit sonrasında onaydan önce dur, A'yı tekrar dene | İki denemede toplam tek bildirim |
| A, B | Toplam 10.000, kabul edilen iki geçiş |
| Geçersiz toplam veya farklı sipariş | Tutar, durum ve outbox değişmez |

Eşzamanlılığı sınamak için işleyicileri belirlenmiş bir noktada durdur. Her tekrar senaryosunu önce test ortamında bilerek hatalı yazılmış bir örnek üzerinde çalıştırarak regresyonu göster. Sonra düzeltilmiş işleyicide çalıştır. Kalıcı durumu yeni bir veritabanı bağlantısıyla doğrula. Tek süreçli bir model, veritabanı oturumları arasındaki izolasyonu kanıtlayamaz.
