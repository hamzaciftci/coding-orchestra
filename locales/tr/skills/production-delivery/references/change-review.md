# Değişikliği inceleme ve kanıtlarla devam etme

Komutu bu skill'in dizininde çalıştır. Komut yerel Git deposunu okur ve varsayılan olarak Markdown çıktısı verir. Yeniden kullanılabilir rapor için `--json` kullan. Çıktıyı yalnızca istendiğinde proje dışında kaydet. Komut proje kodunu veya testlerini çalıştırmaz ve paket kurmaz.

## Kapsamı seç

```sh
node scripts/delivery.mjs <repo>
node scripts/delivery.mjs <repo> --base main --head HEAD --json
```

Depo kökünü belirt. Varsayılan karşılaştırma HEAD ile çalışma ağacı arasındadır. Git'e eklenen ve henüz eklenmeyen değişiklikler ile yoksayılmayan yeni dosyalar kapsama girer. Yalnızca `--base` verirsen hedef yine çalışma ağacıdır. `--head` verirsen seçilen iki commit doğrudan karşılaştırılır. Dalların ayrıldığı noktadan sonraki değişiklikler için ortak atayı açıkça belirt. Yeniden adlandırmalar silme ve ekleme olarak görünür.

Önce `changed` listesini incele. Önerilen bağımlılıkları (`dependencies`), API istemcilerini (`clients`) ve testleri (`tests`) hedef sürümde kontrol et. Yerel import ifadelerini ve metinde geçen Next.js API yollarını kullanıcı akışına kadar izle. Örneğin sipariş durumu değiştiyse route'u, yanıtı okuyan istemciyi, durumu gösteren ekranı ve testleri kontrol et. Yalnızca ilgili uzmanları (`specialists`) veya denetim merceklerini kullan. Sadece belgeler değiştiyse varsayılan olarak uzman çağırma.

Belirsizlikleri (`uncertainties`) incele. Statik eşleştirme JS/TS dosyalarındaki göreli import ifadelerini, yaygın `@/` takma adlarını ve metinde geçen API yollarını kapsar. Dinamik yolları, üretilen istemcileri, harici tüketicileri ve kaldırılan kodu ayrıca doğrula. Kaynak taraması hassas adları, sembolik bağlantıları, 1 MiB üzerindeki dosyaları ve toplam 32 MiB sınırından sonraki içeriği atlar. Eksik kanıtları mutlaka incele.

## Denetimi devret

Aynı bulgu için uzmanlar ve oturumlar arasında değişmeyen kısa bir kimlik kullan. Yeni gözlemleri yalnızca ilgili kontrolleri yaptıktan sonra JSON dosyasında ver. Aşağıdaki örnek kurgusaldır.

```json
{
  "schemaVersion": 1,
  "findings": [
    {"id":"orders-status","specialist":"backend-engineering","files":["app/api/orders/route.ts"],"status":"verified"},
    {"id":"orders-status","specialist":"testing-qa","files":["tests/orders.test.ts"],"status":"open"}
  ]
}
```

```sh
node scripts/delivery.mjs <repo> --findings findings.json --json
node scripts/delivery.mjs <repo> --previous report.json
node scripts/delivery.mjs <repo> --previous report.json --findings rechecked.json --json
```

Devam ederken aynı proje ve amaçlanan hedefi kullan. Sürüm 1 raporu karşılaştırma kapsamını, etki listelerini ve her kimlik için uzmanları, durumu ve kanıt dosyalarının SHA-256 özetlerini içerir. Depo köküne göre, eğik çizgiyle ayrılmış yollar kullan. Kimliklere ve yollara gizli değerler, ham günlükler veya müşteri verileri ekleme.

Açık bir gözlem doğrulanmış olandan önce gelir. Değişen ya da eksik kanıt dosyası bulguyu `needs-verification` durumuna geçirir. Bu durum sonraki raporlarda korunur. İlgili kontrolleri yeniden çalıştır ve etkilenen bulgunun dosyaları için yeni gözlemleri ilet. Eski bir gözlem dosyasını yeniden doğrulama amacıyla kullanma. Özetler yalnızca dosya içeriğinin değişip değişmediğini gösterir. Gerçek test sonuçlarını ve yapılamayan kontrolleri ayrıca raporla.
