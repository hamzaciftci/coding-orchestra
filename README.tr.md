<p align="center">
  <a href="README.md" lang="en">English</a> · <strong>Türkçe</strong>
</p>

<h1 align="center">
  <img src="assets/banner.svg" width="100%" alt="Coding Orchestra — Claude Code ve Codex için altı uzman ve bir koordinatör. Güvenlik denetimi, test planlama ve yayın kontrolleri.">
</h1>

<p align="center">
  <a href="https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml"><img src="https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml/badge.svg?branch=main" alt="Ana dal doğrulaması"></a>
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases/latest"><img src="https://img.shields.io/github/v/release/hamzaciftci/coding-orchestra?label=version&amp;color=6E56CF" alt="Yayımlanan son sürüm"></a>
  <a href="locales/tr/skills/deployment-readiness/scripts/"><img src="https://img.shields.io/badge/Node.js-18%2B-397649" alt="Yardımcı araçlar için Node.js 18 ve üzeri"></a>
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases"><img src="https://img.shields.io/github/release-date/hamzaciftci/coding-orchestra?label=published&amp;color=397649" alt="Son sürümün yayın tarihi"></a>
  <a href="https://agentskills.io/specification"><img src="https://img.shields.io/badge/format-Agent%20Skills-A74629" alt="Agent Skills"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-6E56CF" alt="MIT lisansı"></a>
</p>

**Coding Orchestra**, Next.js ve serverless projeleri için [Agent Skills](https://agentskills.io/home) biçiminde yedi beceri sunar. Bunları [Claude Code](https://claude.com/product/claude-code) ve [Codex](https://openai.com/codex/) ile yerel projenizde kullanabilirsiniz. Yayın incelemesi istediğinizde ajan, yayını engelleyen sorunları kodda gösterir ve hangi düzeltmelere öncelik vermeniz gerektiğini açıklar.

<p align="center">
  <a href="docs/usage.tr.md"><strong>Kılavuz</strong></a> ·
  <a href="docs/architecture.tr.md"><strong>Teknik rehber</strong></a> ·
  <a href="https://github.com/hamzaciftci/coding-orchestra/releases/latest"><strong>Son sürümü indir</strong></a>
</p>

<p align="center">
  <a href="#hızlı-başlangıç">Hızlı&nbsp;başlangıç</a> · <a href="#beceriler">Beceriler</a> · <a href="#kullanım">Kullanım</a> · <a href="#yayın-öncesi-değişikliği-inceleyin">İade&nbsp;örneği</a> · <a href="#mimari">Mimari</a> · <a href="#testler">Testler</a> · <a href="#dağıtım">Dağıtım</a> · <a href="#sonuçlar">Sonuçlar</a> · <a href="#changelog">CHANGELOG</a>
</p>

## Hızlı başlangıç

**Örnek inceleme** · [Kısmi iadeyi yayına açabilir miyiz?](docs/examples/refunds.tr.md) Eski bir istemci, başarılı bir HTTP yanıtı alsa bile sipariş durumunu okuyamayabilir.

Her hedef için tek bir kurulum yöntemi ve dil seçin. [Kurulum kılavuzu](docs/usage.tr.md#kurulum) proje kapsamını, çevrimdışı kopyalamayı, [güncellemeleri](docs/usage.tr.md#güncelleme-ve-kaldırma) ve [v1’den geçişi](docs/usage.tr.md#v1den-geçiş) anlatır.

### Claude Code eklentisi

İki komutu da Claude Code içinde çalıştırın.

```text
/plugin marketplace add hamzaciftci/coding-orchestra
/plugin install coding-orchestra-tr@coding-orchestra
```

### Codex

[Yerel Codex eklentisini](docs/usage.tr.md#codex-eklentisi) kurun veya aşağıdaki betikleri kullanın. Betikle kurulum için depoyu klonlayıp dizine geçin.

```bash
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
```

**Bash** · İlk komutla hedefi kontrol edin. Kurmak için ikinci komutu çalıştırın.

```bash
./install.sh --agent codex --tr --dry-run
./install.sh --agent codex --tr
```

**Windows PowerShell 5.1+** · İlk komut önizlemeyi gösterir, ikincisi kurulumu yapar.

```powershell
./install.ps1 -Agent codex -Tr -DryRun
./install.ps1 -Agent codex -Tr
```

Her iki ajana da kurmak için `codex` yerine `all` yazın. Varsayılan dil İngilizcedir. İngilizce kurulum için `--tr` veya `-Tr` seçeneğini kaldırın ya da `coding-orchestra@coding-orchestra` eklentisini seçin. Codex için varsayılan hedef `~/.agents/skills/` dizinidir.

### İlk inceleme

Uygulamanızı yeni bir ajan oturumunda açıp şu isteği deneyin.

> Cuma günü ödeme akışını yayına alacağız. Satın alma düğmesinden sipariş kaydına kadar akışı incele. Yayını engelleyen sorunları dosya ve satırlarıyla listele, çalıştıramadığın kontrolleri belirt ve değişiklik yapmadan önce onayımı bekle.

Yanıtı [denetim ve yol haritası şablonuyla](locales/tr/skills/production-delivery/references/templates.md#denetim-raporu-ve-yol-haritası) karşılaştırın.

## Beceriler

Tüm proje için [`production-delivery`](locales/tr/skills/production-delivery/SKILL.md) kullanın. Bu beceri projeyi [altı alanda](locales/tr/skills/production-delivery/references/audit-lenses.md) inceler, işleri öncelik sırasına koyar ve değişiklikten önce kapsamı onayınıza sunar. Son rapor, yayın kararını ve geri alma adımlarını içerir.

Belirli bir iş için ilgili uzmanı seçin.

| Uzman | Neyi inceler? |
| --- | --- |
| [`security-audit`](locales/tr/skills/security-audit/SKILL.md) | Denetleme yetkiniz olan uygulamanın giriş noktalarını listeler. Her bulgu için kanıt, etki ve güven düzeyini belirtir. |
| [`backend-engineering`](locales/tr/skills/backend-engineering/SKILL.md) | Server Action, webhook ve zamanlanmış görevlerde yetkileri, yeniden denemeleri ve serverless çalışma sınırlarını denetler. |
| [`database-api-design`](locales/tr/skills/database-api-design/SKILL.md) | Eski istemcileri ve veritabanı kilitlerini hesaba katarak şema veya API değişikliklerini aşamalı planlar. |
| [`frontend-engineering`](locales/tr/skills/frontend-engineering/SKILL.md) | Arayüz durumlarını, klavyeyle kullanımı, erişilebilirliği ve App Router davranışlarını inceler. |
| [`testing-qa`](locales/tr/skills/testing-qa/SKILL.md) | Testleri riske göre sıralar ve hangi rolün hangi işlemi yapabileceğini gösteren bir yetki matrisi hazırlar. |
| [`deployment-readiness`](locales/tr/skills/deployment-readiness/SKILL.md) | Ortam değişkeni adlarını listeler, yayın kontrol listesini ve temel işlev testlerini hazırlar. |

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

[Örnek rapor](docs/examples/refunds.tr.md), eski istemciler yeni durumu okuyabilene kadar bu özelliği kapalı tutmayı önerir. [Yerel iade örneğinde](evals/fixtures/order-ui/) ilk istek kasıtlı olarak başarısız olur. İade gerekçesi alanda kalır. Yeniden denediğinizde klavye odağı onay mesajına geçer. Bu görüntüler test formunun 360 piksel genişliğindeki hâlini gösterir.

<p align="center">
  <a href="docs/examples/refund-360-error.png"><img src="docs/examples/refund-360-error.png" width="230" alt="Hata sonrası gerekçe korunur ve klavye odağı alana geri döner"></a>
  <a href="docs/examples/refund-360-success.png"><img src="docs/examples/refund-360-success.png" width="230" alt="İkinci denemede klavye odağı onay mesajına geçer"></a>
</p>

#### İki commit’i karşılaştırın

Tek bir dalın değerlendirilmesini isteyin veya iki commit’i yerel olarak karşılaştırın. [Değişiklik inceleme aracı](locales/tr/skills/production-delivery/references/change-review.md) olası istemcileri, bağımlılıkları, testleri ve ilgili uzmanları listeler. Varsayılan çıktı Markdown’dır. Raporu başka bir oturuma aktarmak için `--json`, mevcut kanıtların değişip değişmediğini kontrol etmek için `--previous report.json` kullanın. Özellikle dinamik adreslerde ve dış istemcilerde eşleşmeleri ayrıca doğrulayın.

```bash
node skills/production-delivery/scripts/delivery.mjs . --base v2.0.0 --head v2.0.1
```

#### İstemci uyumluluğunu sınayın

[Örnek sözleşmeleri](evals/fixtures/order-contract/) bu depoda çevrimdışı sınayın. İlk karşılaştırmanın **1 ile çıkması beklenir**. Eski istemci `partially_refunded` değerini okuyamaz ve zorunlu hâle gelen para birimi ve dil alanlarını göndermez. Yanıttaki `orderId` alanının adı da `id` olarak değişir. İkinci karşılaştırmanın **0 ile çıkması beklenir**. Eski durumlar korunur ve isteğe bağlı tutar alanı eklenir. Yeni durumu göndermeden önce istemcileri güncelleyin.

```bash
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/next.json
node skills/database-api-design/scripts/compare-contracts.mjs evals/fixtures/order-contract/old.json evals/fixtures/order-contract/compatible.json
node --test evals/tests/orders.test.mjs
```

Testler tekrarlanan, geciken ve kesintiye uğrayan olayları yerelde canlandırır. Ödeme gönderilmez. Playwright ve Chromium kuruluysa `node evals/fixtures/order-ui/check.mjs` ile dört form durumunu 360 ve 1440 pikselde sınayın. Yayından önce yetkili bir ortamda [sağlık yanıtının](locales/tr/skills/deployment-readiness/SKILL.md) içerik türünü ve beklenen alanlarını doğrulayın. Örneklerin geçmesi tek başına yayın için yeterli kanıt sağlamaz.

## Mimari

[`skills/`](skills/) ve [Türkçe karşılığındaki](locales/tr/skills/) her beceri klasörü bağımsızdır. Agent Skills biçimini destekleyen diğer ajanlar da aynı klasörleri kullanabilir. [Claude Code](https://code.claude.com/docs/en/skills) ve [Codex](https://learn.chatgpt.com/docs/build-skills) farklı üst veriler gösterebilir.

1. **Seçim** · İstemciye ve ayarlarına göre ajan isteğinize uygun beceriyi bulur veya adını verdiğiniz beceriyi seçer. Rutin kodlama ve hata düzeltme işlerinde bu adımı atlayabilir.
2. **İnceleme** · Ajan `SKILL.md` dosyasını okur, ilgili kaynakları açar ve gerekirse istemcinin izinleriyle yardımcı betikleri çalıştırır. `production-delivery` tek başına çalışabilir. İstemci alt ajanları destekliyorsa kurulu uzmanların incelemelerini paralel yürütebilir.
3. **Karar** · İnceleme, yol haritası önerisiyle sona erebilir. Uygulamayı onaylarsanız ajan her değişikliği etkilenen katmanlarda doğrular.

Başvuru belgeleri **Next.js App Router, React, TypeScript, Tailwind CSS, Node.js, PostgreSQL, Supabase, Prisma, Vercel ve Stripe** teknolojilerini kapsar. Becerileri kurmak için bu hizmetleri çalıştırmanız gerekmez.

[Mimari diyagramı ve dosya yapısı](docs/architecture.tr.md) · [İsteğe bağlı proje kuralları](locales/tr/templates/AGENTS.md)

## Testler

`v1.1.0` etiketini içeren tam bir Git klonunda Bash kullanarak [CI kontrollerini](.github/workflows/validate.yml) ve ek çevrimdışı değerlendirmeleri çalıştırın. CI’da kullanılan Node.js sürümlerinden birini seçin.

```bash
node evals/validate.mjs
node evals/context-cost.mjs --check-readme
node evals/quality/check.mjs
node --test --test-concurrency=1 evals/tests/*.test.mjs
node evals/context-cost.mjs --lang en
node evals/context-cost.mjs --lang tr
```

[GitHub Actions](https://github.com/hamzaciftci/coding-orchestra/actions/workflows/validate.yml) her pull request’te, `main` dalına değişiklik veya `v*` etiketi gönderildiğinde ve elle tetiklendiğinde çalışır. CI, Linux’ta Node.js 22, Windows’ta 24 ve macOS’ta 26 kullanır. Linux ayrıca her iki ZIP dosyasını oluşturur ve dosya özetlerini doğrular. Etiketli çalıştırmalarda manifest sürümleri etiketle karşılaştırılır.

## Dağıtım

**Yayımlanmış sürümü kurmak için** [GitHub Releases](https://github.com/hamzaciftci/coding-orchestra/releases/latest) üzerinden İngilizce veya Türkçe eklenti arşivini ve `SHA256SUMS` dosyasını indirin. Kurulumdan önce [ZIP dosyasını doğrulayın](docs/usage.tr.md#güncelleme-ve-kaldırma). Kurulum betikleri için kaynak kodun tamamını indirin.

**Paket yayımlamak için** proje sorumluları, incelenmiş bir commit’ten [arşivleri yeniden oluşturabilir](.github/package-release.py). [Sürüm sürecinde](docs/architecture.tr.md#değişiklikten-sürüme) CI yalnızca okuma izniyle doğrulama yapar. GitHub Release yayımlama adımını proje sorumluları üstlenir.

**Uygulamanızı yayına almak için** yerelde çalışan `deployment-readiness` ile derleme sonuçlarını, dağıtım kontrollerini ve geri alma adımlarını inceleyin. Açık onay aldıktan sonra uygulamanızın kendi dağıtım sürecini izleyin ve [yayını doğrulayın](locales/tr/skills/deployment-readiness/references/release-checklist.md).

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

## CHANGELOG

| Sürüm | Öne çıkan değişiklikler |
| --- | --- |
| [v2.2.0](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.2.0) | Yerel Codex marketplace, iki dilde çevrimdışı kalite kontrolleri, ortak bağlam tahminleri ve adım adım kısmi iade örneği eklendi. |
| [v2.1.0](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.1.0) | Git değişikliklerini inceleme, kanıt takibi, API sözleşmelerini karşılaştırma, sağlık yanıtı kontrolleri ve iade olaylarını yeniden oynatma testleri eklendi. |
| [v2.0.1](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.0.1) | Yükseltmelerde yerel düzenlemeler korumaya alındı. Windows’taki smoke testleri düzeltildi. Çevrimdışı testler Linux, Windows ve macOS’u kapsayacak şekilde genişletildi. |

[Tüm değişiklikler](CHANGELOG.md) · [Tüm sürümler](https://github.com/hamzaciftci/coding-orchestra/releases)

## Proje kaynakları

[Katkı rehberi](CONTRIBUTING.md) · [Güvenlik politikası](SECURITY.md) · [MIT lisansı](LICENSE) © 2026 Hamza Çiftçi

<sub>Coding Orchestra, Anthropic ve OpenAI’dan bağımsızdır. Claude ve Claude Code, Anthropic’in, Codex ise OpenAI’ın ticari markasıdır.</sub>
