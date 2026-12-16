# Kısmi iadeyi yayına açabilir miyiz?

[English](refunds.md) · [Örneği çalıştırın](../../README.tr.md#yayın-öncesi-değişikliği-inceleyin)

**Karar: Yeni durum şimdilik kapalı kalmalı.** Uyumlu sözleşme ayrı yayımlanabilir. Bazı istemcilerin önce kısmi iadeyi gösterebilmesi gerekiyor.

Bu örnek rapor v2.1.0 ile gelen sentetik sipariş verilerini kullanır. Arayüz ve işlem testleri birbirinden bağımsız çalışır. Müşteri verisi, ödeme ağı veya canlı sipariş kullanılmadı.

## Ne değişti?

Eski istemci `{"orderId":"order-1"}` gönderiyor ve yalnızca `paid` ile `refunded` durumlarını tanıyor. Önerilen uç nokta iki yeni alan istiyor, yanıttaki kimlik alanını değiştiriyor ve `partially_refunded` döndürebiliyor. Başarılı bir HTTP yanıtı bile bu istemciyi bozabilir.

| Kanıt | İlk öneri | Aşamalı değişiklik |
|---|---|---|
| [İstek ve yanıt](../../evals/fixtures/order-contract/) | `next.json` eski sözleşmeyi bozuyor, çıkış 1 | `compatible.json` mevcut alanları koruyup isteğe bağlı tutar ekliyor, çıkış 0 |
| [Tekrar testleri](../../evals/tests/orders.test.mjs) | Hatalı örnek tekrarda, ters sırada, eşzamanlılıkta ve kesintide başarısız | Bellekteki işlem modeli aynı kontrolleri geçiyor |
| [Tarayıcı](../../evals/fixtures/order-ui/) | İlk gönderim örnek gereği başarısız oluyor | Girdi korunuyor ve tekrar denendiğinde klavye odağı sonuca geçiyor |
| Gerçek veritabanı ve istemcilerin güncellenmesi | Doğrulanmadı | Doğrulanmadı |

## Kullanıcının gördüğü ekranlar

<img src="refund-360-error.png" width="260" alt="İstek başarısız olduğunda gerekçe korunuyor ve klavye odağı alana dönüyor"> <img src="refund-360-success.png" width="260" alt="Tekrar denemede istek alındı ve klavye odağı onaya geçti">

Yerel Chromium testinde 360 ve 1440 pikselde boş, yükleniyor, hata ve başarı durumları sınandı. Mobil görüntüler hatadan sonra kullanıcının nasıl devam ettiğini gösteriyor. İsteğin alınması, iadenin gerçekleştiğini kanıtlamaz.

## Yayın sırası

1. Mevcut yanıt kimliğini ve eski durum değerlerini koruyun. Eski istek biçimini kabul edin.
2. Yeni durumu anlayan istemcileri yayımlayın. Git incelemesinde görünmeyen dış istemcileri belirleyin.
3. Yetkili bir önizlemede veritabanı izolasyonunu, olay tekrarlarını ve sağlık yanıtını doğrulayın. Commit ve testleri kaydedin.
4. Tüm kontroller geçince yeni durumu açın. Geri dönüşte yeni değer üretimini durdurun. Mevcut kayıtları gösterebilen istemcileri koruyun.

Sipariş kodu değiştiğinde [kanıtların yeniden kontrolü](../../locales/tr/skills/production-delivery/references/change-review.md) ile hangi testlerin yinelenmesi gerektiğini belirleyin.
