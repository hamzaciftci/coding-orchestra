# Kısmi iade toplamını işleme

## Olayın anlamını belirle

Doğrulanmış bir sağlayıcı bildirimi ve en küçük para biriminde 10.000 tahsil edilmiş bir sipariş düşün. A olayı 1. sürümü ve 2.500 birikimli `refundedAmount` değerini, B olayı 2. sürümü ve 10.000 birikimli toplamı taşır. Sipariş `paid` durumundan `partially_refunded` durumuna, ardından `refunded` durumuna geçer. B önce gelirse sipariş tamamen iade edilmiş kalır. İki tutarı toplamak iadeyi fazla gösterir.

Bu sıralama kuralını yalnızca kaynak sipariş bazında sürüm ve azalmayan birikimli toplam garantisi veriyorsa kullan. Bağımsız tutarlarda her benzersiz iade kimliğini deftere bir kez işle ve toplamı oradan hesapla. Sıralama belirsizse önce yetkili kaynaktan güncel toplamı doğrula. Bildirim gerçekleşmiş bir iadeyi kaydeder. Bildirimi işlerken yeni bir ödeme başlatma.

## Tek işlemde kaydet ve kesintiden sonra devam et

1. Olayı, hesabı, siparişi ve para birimini doğrula. Güvenli tamsayı aralığı dışındaki, negatif veya tahsilatı aşan toplamları reddet.
2. Tek transaction içinde sağlayıcı, hesap ve olay kimliği bileşimini benzersiz kaydet. Siparişi kilitle veya sürüm koşullu güncelleme kullan ve güncel sürümü tekrar oku. Tekrarlanan veya eski olayları atla. Aynı sürümde çelişen verileri araştır.
3. Birikimli toplamı ve durumu güncelle. Aynı transaction içinde durum geçişiyle anahtarlanan bir outbox kaydı ekle. Hata olursa olay kaydı, güncelleme ve bildirim birlikte geri alınır.
4. Yalnızca commit sonrasında alındı onayı ver. Onay kaybolursa olay tekrar gelir. Geçişi tekrarlamadan kayıtlı sonucu döndür. Outbox iletimini tekrarları ayıklayan bir alıcıyla bağımsız olarak yeniden dene.

Kesintiyi iki sınırda da sına. Kaydedilmiş tutarı ve bildirim sayısını ikinci bağlantıdan doğrula. Bellek içi kilitler ayrı serverless instance'larını korumaz.
