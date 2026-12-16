<p align="center">
  <img src="assets/banner.svg" width="100%" alt="Coding Orchestra — Claude Code ve Codex için altı uzman beceri ve bir koordinatör. Güvenlik denetimi, test planlama ve yayın kontrolleri.">
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Türkçe</strong>
  &nbsp; / &nbsp;
  <a href="docs/usage.tr.md">Kullanım kılavuzu</a> ·
  <a href="docs/architecture.tr.md">Teknik belgeler</a> ·
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases/latest">Son sürümü indir</a>
</p>

<p align="center">
  <a href="https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml"><img src="https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml/badge.svg?branch=main" alt="Ana dal doğrulaması"></a>
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases"><img src="https://img.shields.io/github/v/release/hamzaciftci/coding-orchestra?label=release&amp;color=6E56CF" alt="Yayımlanan son sürüm"></a>
  <a href="https://agentskills.io/specification"><img src="https://img.shields.io/badge/format-Agent%20Skills-A74629" alt="Agent Skills"></a>
  <a href="skills/deployment-readiness/scripts/"><img src="https://img.shields.io/badge/Node.js-18%2B-397649" alt="Yardımcı araçlar için Node.js 18 ve üzeri"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-6E56CF" alt="MIT lisansı"></a>
</p>

**Coding Orchestra**, Next.js ve serverless uygulamalarını yayına hazırlamak için [Claude Code](https://claude.com/claude-code) ve [Codex](https://developers.openai.com/codex) ile kullanabileceğiniz yedi [Agent Skills](https://agentskills.io) becerisi sunar. Yayın incelemesi istediğinizde ajan, yayını engelleyen sorunları öncelik sırasına koyar, depodan kanıt gösterir ve kodu değiştirmeden önce planı onayınıza sunar.

[Hızlı başlangıç](#hızlı-başlangıç) · [Beceriler](#beceriler) · [Kullanım](#kullanım) · [İade örneği](#yayın-öncesi-değişikliği-inceleyin) · [Mimari](#mimari) · [Test ve yayın](#test-ve-yayın) · [Sonuçlar](#sonuçlar)

## Hızlı başlangıç

[Örnek yayın kararını okuyun](docs/examples/refunds.tr.md) veya [yerel Codex eklentisi](docs/usage.tr.md#codex-eklentisi) için kurulum adımlarına bakın.

Tek bir kurulum yöntemi seçin. [Kurulum kılavuzu](docs/usage.tr.md) proje kapsamını, çevrimdışı kopyalamayı, güncellemeleri ve [v1’den geçişi](docs/usage.tr.md#v1den-geçiş) anlatır.

**Claude Code eklentisi** için iki komutu da Claude Code içinde çalıştırın.

```
/plugin marketplace add hamzaciftci/coding-orchestra
/plugin install coding-orchestra-tr@coding-orchestra
```

**Codex** için depoyu klonlayın ve kurulumdan önce yapılacak değişiklikleri inceleyin.

```bash
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
./install.sh --agent codex --tr --dry-run
./install.sh --agent codex --tr
```

Windows’ta depoyu klonlayıp dizine geçtikten sonra PowerShell kullanın.

```powershell
./install.ps1 -Agent codex -Tr -DryRun
./install.ps1 -Agent codex -Tr
```

Her iki ajana da kurmak için `codex` yerine `all` yazın. Varsayılan dil İngilizcedir. İngilizce kurulum için `--tr` veya `-Tr` seçeneğini kaldırın ya da `coding-orchestra@coding-orchestra` eklentisini seçin. Her hedefe tek dil kurun.

**İlk incelemeyi** değerlendirmek istediğiniz projede deneyin.

> Cuma günü ödeme akışını yayına alacağız. Satın alma düğmesinden sipariş kaydına kadar akışı incele. Yayını engelleyen sorunları dosya ve satırlarıyla listele, çalıştıramadığın kontrolleri belirt ve değişiklik yapmadan önce onayımı bekle.

Yanıtı [denetim ve yol haritası şablonuyla](locales/tr/skills/production-delivery/references/templates.md) karşılaştırın.

## Beceriler

| Beceri | Ne zaman kullanılır? | Ne sağlar? |
| --- | --- | --- |
| [`production-delivery`](locales/tr/skills/production-delivery/SKILL.md) | Projenin tamamını değerlendirirken | Altı alanda inceleme, öncelikli yol haritası, değişiklik öncesi onay, yayın kararı ve geri alma adımları |
| [`security-audit`](locales/tr/skills/security-audit/SKILL.md) | İnceleme yetkiniz olan bir uygulamayı denetlerken | Giriş noktalarının listesi ve her bulgu için kanıt, etki ve güven düzeyi |
| [`backend-engineering`](locales/tr/skills/backend-engineering/SKILL.md) | Server Action, webhook veya zamanlanmış görev değiştirirken | Yetki, yeniden deneme ve serverless çalışma sınırlarına yönelik kontroller |
| [`database-api-design`](locales/tr/skills/database-api-design/SKILL.md) | Şema veya API değiştirirken | Eski istemcileri ve veritabanı kilitlerini hesaba katan aşamalı geçiş planı |
| [`frontend-engineering`](locales/tr/skills/frontend-engineering/SKILL.md) | Arayüz geliştirirken veya iyileştirirken | Arayüz durumları, erişilebilirlik ve App Router davranışlarının incelemesi |
| [`testing-qa`](locales/tr/skills/testing-qa/SKILL.md) | Kritik bir akışı doğrularken | Risk öncelikli testler ve hangi işlemi kimin yapabileceğini gösteren yetki matrisi |
| [`deployment-readiness`](locales/tr/skills/deployment-readiness/SKILL.md) | Yayına hazırlanırken veya yayını doğrularken | Ortam değişkeni adları, yayın kontrol listesi ve temel işlev kontrolleri |

## Kullanım

İşi anlatın veya beceriyi doğrudan seçin. Örneğin `database-api-design` ile `users.fullname` sütununun adını eski istemcileri bozmadan nasıl değiştirebileceğinizi sorun.

| Kurulum | Doğrudan çağrı |
| --- | --- |
| Claude Code eklentisi | `/coding-orchestra-tr:production-delivery` |
| Claude Code betiği veya elle kurulum | `/production-delivery` |
| Codex | `$production-delivery` veya `/skills` listesinden seçim |

### Depodaki örneği deneyin

Depo kökünde Node.js 18 veya üzeriyle bu çevrimdışı kontrolü çalıştırın. Araç kaynak kodu ve örnek dosyaları okur, yalnızca değişken adlarını raporlar.

```bash
node skills/deployment-readiness/scripts/env-inventory.mjs evals/fixtures/leaky-shop
```

[Örnek uygulama](evals/fixtures/leaky-shop/) **sekiz değişken** okur. Bulgulardan birini [dışa aktarma kodunda](evals/fixtures/leaky-shop/app/api/export/route.ts) görebilirsiniz. Kodun kullandığı `MAIL_FROM` adı [`.env.example`](evals/fixtures/leaky-shop/.env.example) dosyasında eksiktir.

Diğer araçlar da ek npm paketi gerektirmez. Örnek yolları ve adresi kendi projenizle veya incelemeye yetkili olduğunuz hedeflerle değiştirin. Son komut HTTP istekleri gönderir.

```bash
node skills/security-audit/scripts/attack-surface.mjs path/to/project
node skills/deployment-readiness/scripts/env-inventory.mjs path/to/project
node skills/deployment-readiness/scripts/smoke.mjs http://127.0.0.1:3000 login api/health=200
```

### Yayın öncesi değişikliği inceleyin

[Yerel iade örneğinde](evals/fixtures/order-ui/) ilk istek kasıtlı olarak başarısız olur. İade gerekçesi alanda kalır. Yeniden denediğinizde klavye odağı onay mesajına geçer. Bu görüntüler test formunun 360 piksel genişliğindeki hâlini gösterir.

<p align="center">
  <img src="docs/examples/refund-360-error.png" width="230" alt="Hata sonrası gerekçe korunur ve klavye odağı alana geri döner">
  <img src="docs/examples/refund-360-success.png" width="230" alt="İkinci denemede klavye odağı onay mesajına geçer">
</p>

Tek bir dalın değerlendirilmesini isteyin veya iki commit'i yerel olarak karşılaştırın. [Değişiklik inceleme aracı](locales/tr/skills/production-delivery/SKILL.md) olası istemcileri, bağımlılıkları, testleri ve ilgili uzmanları listeler. Varsayılan çıktı Markdown'dır. Devam kaydı için `--json`, mevcut kanıtların değişip değişmediğini kontrol etmek için `--previous report.json` kullanın. Özellikle dinamik adreslerde ve dış istemcilerde eşleşmeleri ayrıca doğrulayın.

```bash
node skills/production-delivery/scripts/delivery.mjs . --base v2.0.0 --head v2.0.1
```

Kısmi iade örneğini bu repoda çevrimdışı deneyin. İlk karşılaştırmanın **1 ile çıkması beklenir**. Eski istemci `partially_refunded` değerini okuyamaz ve yeni zorunlu para birimini göndermez. İkinci karşılaştırmanın **0 ile çıkması beklenir**. Eski durumlar korunur ve isteğe bağlı tutar alanı eklenir. Yeni durumu göndermeden önce istemcileri güncelleyin.

```bash
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/next.json
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/compatible.json
node --test evals/tests/orders.test.mjs
```

Testler tekrarlanan, geciken ve kesintiye uğrayan olayları yerelde canlandırır. Ödeme gönderilmez. Playwright ve Chromium kuruluysa `node evals/fixtures/order-ui/check.mjs` ile dört form durumunu 360 ve 1440 pikselde sınayın. Yayından önce yetkili bir ortamda [sağlık yanıtının](locales/tr/skills/deployment-readiness/SKILL.md) içerik türünü ve beklenen alanlarını doğrulayın. Örneklerin geçmesi tek başına yayın için yeterli kanıt sağlamaz.

---

## Mimari

[`skills/`](skills/) ve [Türkçe karşılığındaki](locales/tr/skills/) her beceri klasörü bağımsızdır. [Claude Code](https://code.claude.com/docs/en/skills) ve [Codex CLI](https://learn.chatgpt.com/docs/build-skills) becerileri farklı biçimlerde listeler. İstemciye ve ayarlarına göre ajan beceriyi otomatik olarak veya adıyla seçer, `SKILL.md` dosyasını okur ve gerektiğinde ilgili kaynakları açar ya da yardımcı betik çalıştırır. Genel kodlama ve hata düzeltme işlerinde beceri yüklemeden ilerleyebilir.

`production-delivery` tek başına çalışabilir. Diğer altı beceri kuruluysa ve ajan alt ajanları destekliyorsa uzman incelemelerini paralel yürütür. Düzeltme öncesinde kapsam onayı ister ve her değişikliği etkilenen katmanlarda doğrular.

Başvuru belgeleri **Next.js App Router, React, TypeScript, Tailwind CSS, Node.js, PostgreSQL, Supabase, Prisma, Vercel ve Stripe** teknolojilerini kapsar. Agent Skills biçimini okuyabilen diğer ajanlar da aynı klasörleri kullanabilir. [Mimari diyagramı ve dosya yapısını](docs/architecture.tr.md) ya da isteğe bağlı [proje çalışma kurallarını](locales/tr/templates/AGENTS.md) inceleyin.

## Test ve yayın

Etiketleri içeren tam bir klonda [GitHub Actions](.github/workflows/validate.yml) kontrollerini ve ek değerlendirmeleri çalıştırın.

```bash
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

CI, pull request’leri, `main` dalına gönderilen değişiklikleri ve `v*` etiketlerini Linux, Windows ve macOS üzerinde denetler. Linux ayrıca iki eklenti arşivini oluşturur ve dosya özetlerini doğrular. Etiket gönderildiğinde sürümün manifestlerle eşleştiğini de kontrol eder. [Sürüm sayfasında](https://github.com/hamzaciftci/coding-orchestra/releases/latest) dil arşivleri ve `SHA256SUMS` bulunur. Kurulum betikleri için kaynak kodun tamamını indirin.

Bir uygulamayı yayına alırken `deployment-readiness` ile derleme sonuçlarını, dağıtım kontrollerini ve geri alma adımlarını inceleyin. Dağıtımdan önce açık onay alın.

## Sonuçlar

### Mevcut bağlam tahmini

<!-- context-cost:start -->
Her hücre **İngilizce / Türkçe** tahmini token sayısını gösterir. İki liste sütunu alternatif senaryolardır. Codex için örnek bir proje yolu kullanılır. Referanslar yalnızca gerektiğinde yüklenir.

| Skill | Ad + açıklama | Codex (ad + konum) | Gövde | Tüm referanslar |
|---|---:|---:|---:|---:|
| `backend-engineering` | 120 / 201 | 16 / 21 | 861 / 1264 | 2908 / 4059 |
| `database-api-design` | 126 / 213 | 16 / 21 | 881 / 1274 | 3343 / 4782 |
| `deployment-readiness` | 116 / 204 | 17 / 22 | 906 / 1306 | 2687 / 3824 |
| `frontend-engineering` | 123 / 203 | 17 / 22 | 1014 / 1471 | 2587 / 3666 |
| `production-delivery` | 77 / 123 | 16 / 21 | 1148 / 1650 | 2925 / 4156 |
| `security-audit` | 115 / 207 | 14 / 18 | 1193 / 1757 | 3121 / 4446 |
| `testing-qa` | 112 / 198 | 12 / 15 | 788 / 1127 | 1706 / 2364 |
| **Toplam** | 789 / 1349 | 108 / 140 | 6791 / 9849 | 19277 / 27297 |
<!-- context-cost:end -->

`node evals/quality/check.mjs` komutu 14 görev ve iki dilde toplam 28 istem için çevrimdışı kontrolleri çalıştırır. [Kalite kılavuzu](evals/quality/README.md) örnek çıktıları, CLI simülasyonlarını ve isteğe bağlı model karşılaştırmalarını ayrı ele alır. Gerçek model denemeleri açıkça etkinleştirilir ve ücret doğurabilir.

### Önceki deneyler

[Ekim 2026 değerlendirmesinde](evals/RESULTS.md) v2.0.0 ile v1.1.0 karşılaştırıldı. Seçim testinde **32 ilgili isteğin 31–32’sinde** doğru beceri seçildi. **14 ilgisiz isteğin hiçbirinde** beceri yüklenmedi. Beceri gövdeleri %57–86 küçülürken İngilizce açıklama listesi %23 büyüdü. Tüm kaynakları açmak bu tasarrufu ortadan kaldırabilir.

Sonnet beceri kullanmadan, v1 ile ve v2’nin ilk taslağıyla yapılan denemelerin her birinde kasıtlı olarak eklenen 30 kusurun tamamını buldu. Haiku ortalama olarak yayımlanan v2 ile 25,7, v1 ile 21,5, beceri kullanmadan 19,5 kusur buldu. Denetimde kullanılan token sayısı v1’e yakındı. Örnek uygulamayı projenin yazarı hazırladı, örneklem küçüktü ve testler Codex’i kapsamıyordu. [Değerlendirme notları](evals/README.md) ilk taslağın bir denemesindeki sayım tutarsızlığını açıklar.

## Proje kaynakları

[Katkı rehberi](CONTRIBUTING.md) · [Güvenlik politikası](SECURITY.md) · [Değişiklik günlüğü](CHANGELOG.md) · [MIT lisansı](LICENSE) © 2026 Hamza Çiftçi

<sub>Coding Orchestra, Anthropic ve OpenAI’dan bağımsızdır. Claude ve Claude Code, Anthropic’in, Codex ise OpenAI’ın ticari markasıdır.</sub>
