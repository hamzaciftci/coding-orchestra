[Proje](../README.tr.md) · [English](architecture.md) / **Türkçe** · [Kullanım kılavuzu](usage.tr.md)

# Mimari ve sürüm kontrolleri

Coding Orchestra, Agent Skills biçiminde yedi bağımsız beceri sunar. Ajan talimatları seçer, destek dosyalarını okur ve araçları kendi yetkileriyle çalıştırır. Depoda çalıştırılacak bir uygulama sunucusu, barındırılan API veya veritabanı yoktur.

## İstekten incelemeye

```mermaid
flowchart TD
    A["Kullanıcı isteği"] --> B{"Ajan beceri seçer"}
    B -->|Eşleşme yok| C["Ajan görevi doğrudan ele alır"]
    B -->|Tüm proje| D["production-delivery"]
    B -->|Belirli görev| E["Bir uzmanlık becerisi"]
    D -->|Kuruluysa| E
    D --> F["Kanıt ve kapsam incelemesi"]
    E --> G["Kaynaklar ve isteğe bağlı betikler"]
    G --> F
```

Örneğin yayın hazırlığı incelemesinde ajan doğrudan [`deployment-readiness`](../locales/tr/skills/deployment-readiness/SKILL.md) yükleyebilir. Tüm proje incelemesi [`production-delivery`](../locales/tr/skills/production-delivery/SKILL.md) ile başlar. Bu beceri [altı alanı](../locales/tr/skills/production-delivery/references/audit-lenses.md) ele alır, istemci çağrılarını sunucu sözleşmesiyle karşılaştırır ve eksik özellikleri belirler. Tek başına veya kurulu uzmanlık becerileriyle çalışır. Ortam alt ajanları destekliyorsa bağımsız incelemeler paralel yürütülebilir.

[Yol haritası](../locales/tr/skills/production-delivery/references/templates.md) kapsamın onaylanacağı noktadır. Yalnızca inceleme istendiyse süreç burada biter. Onaylanan işlerde ajan her değişikliği doğrular ve çözülemeyen sorunları sonuç raporuna ekler. Bu akış ajan talimatlarında tanımlanır. Fiilî erişimi ortamın ve projenin izinleri belirler.

## Hangi içerik ne zaman yüklenir

| Aşama | Dosyalar | İşlev |
| --- | --- | --- |
| Keşif | [`SKILL.md` ön bilgileri](../locales/tr/skills/deployment-readiness/SKILL.md) | `name` ve `description` görevi ve seçim koşullarını tanımlar. Diğer alanlar `license`, `compatibility` ve `metadata` şeklindedir. |
| Seçim | `SKILL.md` gövdesi | Tek görevin hedefini, sınırlarını ve karar noktalarını açıklar. |
| Ayrıntı | [`references/`](../locales/tr/skills/deployment-readiness/references/) | Tek düzeyli bağlantılar doğrudan teknoloji notlarına, kontrol listelerine veya rapor biçimlerine gider. |
| Çalıştırma | Varsa [`scripts/`](../locales/tr/skills/deployment-readiness/scripts/) | İsteğe bağlı Node.js betikleri tekrarlanabilir kontrollerle kanıt toplar. |
| Görünüm | [`agents/openai.yaml`](../locales/tr/skills/deployment-readiness/agents/openai.yaml) | Codex için görünen adı, kısa açıklamayı ve varsayılan istemi sağlar. |

Bu yaklaşımda ayrıntılar gerektiğinde yüklenir (*progressive disclosure*). Ajan genel hata düzeltmelerinde ve yeniden düzenlemelerde beceri gövdelerini yüklemeden çalışabilir. Proje genelindeki kuralları [çalışma anlaşmasında](../locales/tr/templates/AGENTS.md) tutun.

## Paketleme ve çalışma ortamı

- **İçerik.** [`skills/`](../skills/) İngilizce kaynaktır. [`locales/tr/skills/`](../locales/tr/skills/) aynı dosya yapısını ve birebir aynı yardımcı betikleri kullanır. [Eklenti kataloğu](../.claude-plugin/marketplace.json) ayrı [İngilizce](../.claude-plugin/plugin.json) ve [Türkçe](../locales/tr/.claude-plugin/plugin.json) eklenti köklerine işaret eder.
- **Kurulum.** [Bash](../install.sh) ve [PowerShell](../install.ps1) betikleri dizinlerin içerik özetlerini kaynakla, diğer dildeki kopyayla ve [bilinen sürümler kataloğuyla](../installer/releases.sha256) karşılaştırır. Her yeni kopya taranan dizinin dışında hazırlanır ve yerine taşınmadan önce doğrulanır. Kurtarma beceri başına yapılır. İçerik özetleri yerel düzenlemeleri saptamaya yardım eder. Kurucuyu güvenilir bir kaynaktan edinin.
- **Codex eklentileri.** [Yerel katalog](../evals/plugins/README.md) taşınabilir [eklenti bildirimini](../plugin.json) kullanarak her dil için ayrı bir paket hazırlar.
- **Çalışma ortamı.** Markdown dosyaları yardımcı betiklerden bağımsız kullanılabilir. Betikler Node.js 18+ yerleşik modüllerini kullanır. [Değişiklik incelemesi](../skills/production-delivery/scripts/delivery.mjs) ayrıca Git kullanır. [Sözleşme karşılaştırması](../skills/database-api-design/scripts/compare-contracts.mjs) ve [arayüz raporu](../skills/frontend-engineering/scripts/ui-report.mjs) yerel kanıtlarla çalışır. Yalnızca smoke testi HTTP isteği gönderir.
- **Hedef teknolojiler.** Kaynaklar Next.js App Router, React, TypeScript, Tailwind CSS, sunucusuz Node.js, PostgreSQL, Supabase, Prisma, Stripe ve Vercel kullanan uygulamaları ele alır. Beceri kurulumu bu hizmetlerin hiçbirini gerektirmez.

## Kontrolleri yerelde çalıştırma

Depo kökünde `v1.1.0` etiketine erişebilen bir Git kopyasıyla ve [CI matrisindeki](#değişiklikten-sürüme) Node.js sürümlerinden biriyle çalışın. Aşağıdaki test komutu Bash kullanır. İlk komut başarısız olursa [karşılaştırma etiketini indirme adımına](../CONTRIBUTING.md#checking-your-change) bakın.

```bash
git rev-parse --verify 'v1.1.0^{commit}'
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

[Doğrulayıcı](../evals/validate.mjs) beklenen becerileri, üst verileri, kaynakları, iki dilin yapısını, betiklerin birebir aynı olduğunu ve sürüm numaralarını denetler. [Çevrimdışı testler](../evals/tests/) kurucuları, smoke kontrollerini ve doğrulamayı sınar. Bağlam karşılaştırması karakter sayısından yaklaşık token sayısı çıkarır. Geçmiş verilerden kaynaklanan bilinen uyarı ve ayrı model testleri için [değerlendirme yöntemlerine](../evals/README.md) bakın. [Kayıtlı sonuçlar](../evals/RESULTS.md) belirli deneylere aittir. Statik kontroller çeviri kalitesini veya gerçek bir oturumda hangi becerinin seçileceğini doğrulayamaz.

## Değişiklikten sürüme

```mermaid
flowchart TD
    A["İncelenen commit"] --> B["Linux, Windows ve macOS üzerinde Validate"]
    B --> C["Linux üzerinde İngilizce ve Türkçe ZIP oluşturma"]
    C --> D["İki ZIP dosyasını SHA256SUMS ile doğrulama"]
    D --> E{"Proje sorumlusu sürümü yayımlıyor mu?"}
    E -->|Evet| F["İndirilen arşivleri doğrulama"]
    E -->|Hayır| G["Sürüm yayımlanmaz"]
```

[Paketleme komutu](../CONTRIBUTING.md#release-checks) bir Git commit'ini okur. [İndirme sonrası kontroller](../SECURITY.md#arşivi-doğrulama) yayımlanan arşivleri doğrular. Kurulum betiği ise yerel düzenlemeleri saptamak için her becerinin dizinini kendi kataloğuyla karşılaştırır.

1. İki dili eş zamanlı güncelleyin. Yardımcı betiklerde İngilizce kaynağı düzenledikten sonra `node evals/sync-scripts.mjs` çalıştırın ve farkları inceleyin. [Katkı rehberini](../CONTRIBUTING.md) izleyin.
2. Becerilerin üst verileri, iki dilin taşınabilir eklenti ve Claude Code bildirim dosyaları, katalog ve son [değişiklik kaydı](../CHANGELOG.md) aynı sürümü göstermeli. `node evals/validate.mjs --expect-version v2.2.0` komutundaki örnek etiketi hedef sürümle değiştirerek çalıştırın.
3. [Validate](../.github/workflows/validate.yml) pull request'lerde, `main` dalına ve `v*` etiketlerine yapılan gönderimlerde veya elle tetiklendiğinde çalışır. Matris Ubuntu'yu Node 22, Windows'u Node 24 ve macOS'i Node 26 ile eşler. Linux ayrıca iki dilin bağlam maliyetini karşılaştırır, iki ZIP arşivini oluşturur ve dosya özetlerini doğrular. Etiketli çalışmalarda sürüm etikete göre doğrulanır.
4. [GitHub Release](https://github.com/hamzaciftci/coding-orchestra/releases) yayımlamak proje sorumlusunun ayrı bir işlemidir. Validate depoya salt okunur erişir. [`hash-release.mjs`](../installer/hash-release.mjs), sonraki güncellemelerin sürümü tanıyabilmesi için güvenilen bir sürüm etiketinden katalog kayıtları üretip ekrana yazar.

Bu becerilerle incelenen bir uygulama kendi yayın sürecini izler. [Yayın kontrol listesi](../locales/tr/skills/deployment-readiness/references/release-checklist.md) doğrulama ve geri dönüş adımlarını kapsar.
