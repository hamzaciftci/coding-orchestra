# Çalışma şablonları

Projeye uyan kısımları kullan. Boş bir tablo hiçbir şey katmaz; içeriği olmayan bölümleri çıkar ve bunu tek satırla belirt.

## İçindekiler

- Öncelik ölçeği
- Denetim raporu ve yol haritası
- Dilim güncellemesi
- Asgari yayın kontrol listesi
- Karar kuralları
- Son rapor

## Öncelik ölçeği

| Seviye | Anlamı |
|---|---|
| Engelleyici | Ürün yayınlanamaz: temel bir akış bozuk, build başarısız ya da veri veya para herkese açık. |
| Kritik | Yayından kısa süre sonra bir olaya yol açar: normal bir hesapla istismar edilebilir, olağan kullanımda veri kaybı, kurtarma yolu olmayan bir hata. |
| Önemli | Gerçek kullanıcılar karşılaşır; bir geçici çözümü vardır ya da hasarı sınırlıdır. |
| Küçük | Pürüzler ve küçük borçlar. |
| Cila | Ürünü daha bitmiş hissettirir. |

## Denetim raporu ve yol haritası

```markdown
# Canlıya hazırlık denetimi — <proje> @ <commit>

## Özet
<Ürünün ne yaptığı, stack ve genel durum, üç dört cümleyle.>

Başlangıç kontrolleri: install <ok/fail>, typecheck <…>, lint <…>, testler <n geçti / n kaldı / yok>, build <…>.

## Özellik envanteri
| Özellik | Durum | Uçtan uca çalışıyor | Notlar |
|---|---|---|---|
| Kayıt ve giriş | Tam / Kısmi / Eksik | Doğrulandı / Doğrulanmadı / Bozuk | |

## Frontend–backend sözleşmesi
| Client çağrısı | Endpoint | Eşleşme | Sorun |
|---|---|---|---|
| `lib/api.ts:42` createOrder | POST /api/orders | Uyuşmuyor | client `qty` gönderiyor, sunucu `quantity` bekliyor |

## Bulgular
| # | Öncelik | Alan | Bulgu | Kanıt | Güven |
|---|---|---|---|---|---|
| 1 | Engelleyici | Güvenlik | Siparişler giriş yapmış her kullanıcı tarafından okunabiliyor | app/api/orders/[id]/route.ts:10 | Doğrulandı |

<Engelleyici ve Kritik maddeler için ayrıntı: ne, etki, önerilen düzeltme, büyüklük.>

## Yol haritası
1. <madde> — <neden ilk> — <S/M/L>
2. …

## Sizden beklenen kararlar
<Kapsam soruları, onaya bağlı değişiklikler için onaylar, yalnızca sizin yapabileceğiniz şeyler (key rotate etmek, dashboard ayarlarını teyit etmek).>

## Kapsanmayanlar
<Repository'den kontrol edilemeyenler.>
```

## Dilim güncellemesi

```markdown
### Dilim: <ad> (yol haritası #<n>)
- **Değişen:** <ne, hangi dosyalarda>
- **Doğrulanan:** <çalıştırılan komutlar ve sonuçları; elle kontrol edilenler>
- **Doğrulanmayan:** <ve nedeni>
- **Yan etkiler ya da takip işleri:** <sözleşme değişiklikleri, yeni env değişkenleri, onay bekleyen migration'lar>
- **Sırada:** <sonraki dilim>
```

## Asgari yayın kontrol listesi

`deployment-readiness` kurulu değilse bu listeyi kullan. Her kontrol için **Geçti** ise kanıtı, **Kaldı** ise engeli, **Teyit et** ise kimin nasıl doğrulayacağını, **N/A** ise kapsam dışı olma gerekçesini yaz.

1. Projenin zorunlu kontrollerini ve production build'ini hataları gizlemeden çalıştır.
2. Gerekli yapılandırma değişkenlerini adlarıyla, çalışma ortamının uyumunu, veritabanı bağlantılarını ve zamanlanmış işleri kontrol et. Göremediğin platform ayarlarını **Teyit et** olarak işaretle.
3. Açık Kritik veya Yüksek güvenlik bulgularını ve veri risklerini gözden geçir. Migration sırasını, veri silen veya yeniden yazan değişiklikler için yedeğin varlığını ve önceki sürümün yeni şemayla çalışıp çalışmadığını kontrol et.
4. Nasıl geri dönüleceğini, bu işlemin neleri geri alamayacağını ve yayın sonrasında hataların nereden izleneceğini belirle.
5. Kontrol etme yetkin olan bir önizleme veya canlı ortamda beklenen sayfayı ya da sağlık kontrolü yanıtını ve kritik kullanıcı akışlarını doğrula. Ortamı ve sonuçları kaydet. Böyle bir ortam yoksa bu kontrolleri **Teyit et** olarak işaretle. Sırf listeyi tamamlamak için yayına çıkma.

## Karar kuralları

Her iki kontrol listesinde de aşağıdaki kurallardan ilk eşleşeni uygula.

- **Hazır değil** — Zorunlu bir kontrol başarısız olduysa, yayın engeli varsa veya bilinen bir risk nedeniyle güvenle geri dönülemiyorsa ve kurtarma planı yoksa. Yol haritasındaki açık Engelleyici ve Kritik maddeler ile Yüksek ve Kritik güvenlik bulguları yayını engeller.
- **Koşullu hazır** — Test edilmemiş kritik akış veya bekleyen smoke testi dahil herhangi bir zorunlu kanıt eksikse. Yayın öncesinde her koşulu, sorumlusunu ve doğrulama adımını listele.
- **Hazır** — Tüm geçerli kontrollerin başarıyla tamamlandığı kanıtlandıysa ve yayını engelleyen bir sorun kalmadıysa.

## Son rapor

```markdown
# Canlıya hazırlık — <proje> @ <commit>

**Karar:** Hazır | Koşullu hazır | Hazır değil
<Gerekçe, iki üç cümleyle.>

## Alan bazında durum
| Alan | Durum | Notlar |
|---|---|---|
| Güvenlik | İyi / Koşullu / Engelli | |
| Backend | | |
| Veri | | |
| Frontend | | |
| Testler | | |
| Deploy | | |

## Yapılanlar
<Dilim bazında, kısaca.>

## Kapatılan güvenlik bulguları
| Bulgu | Önem derecesi | Düzeltme | Doğrulandı |
|---|---|---|---|

## Hâlâ açık olanlar
<Kabul edilen riskler ve kalan yol haritası maddeleri, öncelikleriyle.>

## Sizin yapmanız gerekenler
<Rotate işlemleri, dashboard kontrolleri, onaylar.>

## Release checklist ve smoke sonucu
<Tam veya asgari kontrol listesi, kanıtlar, bekleyen teyitler ve ortama göre smoke testi sonucu.>

## Rollback
<Nasıl yapılır ve neyi geri almaz.>
```
