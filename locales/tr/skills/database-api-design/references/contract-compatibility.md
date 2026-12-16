# Eski istemci çalışmaya devam edebilir mi?

## İki sözleşmeyi yerelde karşılaştır

Bu örneği `old.json` olarak kaydet. Bir kopyasını `next.json` adıyla oluştur ve yanıtın enum listesine `"partially_refunded"` ekle. Skill dizininde `node scripts/compare-contracts.mjs old.json next.json` çalıştır. Eski istek hâlâ geçerli, ancak yeni sunucu eski istemcinin reddettiği bir durum döndürebilir.

```json
{
  "unknownResponseFields": "ignore",
  "request": { "orderId": { "type": "string", "required": true } },
  "response": { "status": { "type": "string", "required": true, "enum": ["paid", "refunded"] } }
}
```

Her seferinde tek bir endpoint ve tek bir yanıt biçimi tanımla. İstek ve yanıtta alanları tek seviyeli nesnelerle göster. `required` değerini açıkça yaz. Desteklenen tipler `string`, `integer`, `number` ve `boolean`. Metin alanındaki enum geçerli tüm değerleri listeler. Ad değişikliğinde yeni alana `renamedFrom` ile eski adı ekle.

Eski istemcinin `unknownResponseFields` ayarı `ignore` veya `reject` olabilir. Bilinmiyorsa bu ayarı boş bırakmak için alanı tamamen çıkar. Tek bir başarılı istekten genelleme yapma. Kullanımdaki her istemci sürümünü ayrı değerlendir.

| Değişiklik | Eski istemciye etkisi |
|---|---|
| İsteğe bağlı yeni girdi | Alan atlandığında davranış korunuyorsa uyumlu |
| Yeni zorunlu girdi veya isteğe bağlı girdinin zorunlu olması | Eski istekler reddedilebilir |
| Yanıta alan ekleme | Alan isteğe bağlı olsa bile istemcinin kuralına bağlı |
| Zorunlu çıktının kaldırılması veya isteğe bağlı olması | Eski istemci yanıtı işleyemeyebilir |
| Enum listesinin genişlemesi | Eski girdiler hâlâ geçerlidir. Eski istemci yeni çıktı değerlerini reddedebilir |
| Ad değişikliği | Geçiş sırasında eski adı da destekle |

Çıkış kodu 0 bu modelde yapısal uyumluluğu gösterir. 1 kodu `breaking` veya `review` bulgusu olduğunu gösterir. Bilinmeyen kısıtlar, iç içe tipler ve belgelenmemiş istemci davranışı inceleme gerektirir. 2 kodu girdinin kullanılamadığını gösterir. Araç örnek verilerden varsayılanları, null desteğini, alanların anlamını veya sürüm seçimini çıkaramaz. Bunları gerçek yanıt ayrıştırıcısı ve istek işleyicisiyle sınamak gerekir.

## Geçiş ve geri dönüş

1. İstemcileri ve arka plan işlerini listele. Eski bir isteği, beklenen sonucu ve yanıt ayrıştırma testini kaydet. Para biriminde ve durumların anlamında anlaş.
2. Depolamayı genişlet ve iki alan adını da kabul et. Çelişen değerleri reddet. Katı istemciler için eski yanıt biçimini koru. `partially_refunded` değerini üreten koddan önce bu değeri tanıyan okuyucuları dağıt.
3. Yeni yanıtı güncellenmiş istemcilere aç. Eski istemci durumu doğru gösteremiyorsa özelliği kapalı tut. Eksik girdileri, bilinmeyen değerleri ve ayrıştırma hatalarını sürüm bazında izle.
4. Geçişi doğrulayıp onay aldıktan sonra eski biçimi kaldır. Hata çıkarsa yeni yazımları durdur, iki biçimi de okumaya devam et ve mevcut iadeleri karşılaştır. Geri dönüşte finansal olayları silme.
