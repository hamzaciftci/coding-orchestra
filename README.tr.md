<p align="center">
  <img src=".github/social-preview.png" alt="Coding Orchestra — production web uygulamaları için Agent Skills" width="100%">
</p>

# 🎻 Coding Orchestra

**Bir coding agent'ın Next.js / serverless web uygulamasını production'a taşımasına yardım eden yedi Agent Skill. [Claude Code](https://claude.com/claude-code), [Codex](https://developers.openai.com/codex) ve açık [Agent Skills](https://agentskills.io) formatını okuyan diğer agent'larda çalışır.**

[![Release](https://img.shields.io/github/v/release/hamzaciftci/coding-orchestra?color=6E56CF)](https://github.com/hamzaciftci/coding-orchestra/releases)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-green.svg)](LICENSE)
[![Skill](https://img.shields.io/badge/skill-7-6E56CF)](#skilller)
[![Diller](https://img.shields.io/badge/skill-TR%20%2B%20EN-blue)](#kurulum)
[![Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-D97757)](https://agentskills.io)
[![Katkıya Açık](https://img.shields.io/badge/PR-hoş%20geldin-brightgreen.svg)](CONTRIBUTING.md)

> 🇬🇧 English → [README.md](README.md) · v1'den (11 skill) mi geliyorsunuz? → [v1'den geçiş](#v1den-geçiş)

**[Kısmi iade için örnek yayın raporu](docs/examples/refunds.tr.md)** · [Kurulum](#kurulum) · [Son sürüm](https://github.com/hamzaciftci/coding-orchestra/releases/latest)

Bir Git değişikliğinden başlayın. Etkilenen istemcileri bulun, eski sözleşmeyi deneyin ve test sonuçlarını aynı raporda toplayın. Dosyalar değişirse önceki bulgular yeniden doğrulama bekler. Yalnızca bir konuda yardıma ihtiyacınız varsa ilgili skill'i tek başına kurabilirsiniz.

---

## Hızlı başlangıç

**Claude Code** (plugin):

```
/plugin marketplace add hamzaciftci/coding-orchestra
/plugin install coding-orchestra-tr@coding-orchestra
```

**Claude Code ya da Codex** (kurulum script'i):

```bash
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
./install.sh --agent all --tr        # Windows: ./install.ps1 -Agent all -Tr
```

Bir projede şu isteği deneyin.

```
Son commit hangi kullanıcı akışlarını etkiliyor? İlgili istemcileri ve testleri göster.
Kanıtlanamayanları ayrı belirt. Dosyaları değiştirme.
```

Doğrudan seçim için Codex'te `$production-delivery`, Claude Code Türkçe plugin'inde `/coding-orchestra-tr:production-delivery` kullanın.

---

## Skill'ler

| Skill | Ne zaman | Ne katar |
|---|---|---|
| `production-delivery` | Bütün bir projenin denetlenmesini, bitirilmesini ya da production'a hazırlanmasını istediğinizde | Altı mercekten denetim (agent subagent destekliyorsa paralel), önceliklendirilmiş yol haritası, onay kapısı, doğrulanmış dikey dilimlerle düzeltmeler ve nihai hazır / hazır değil raporu |
| `security-audit` | Sahibi olduğunuz bir uygulamada güvenlik açıklarının bulunmasını ya da kapatılmasını istediğinizde | Route'lar, Server Actions, cron, middleware kapsamı ve row level security için envanter script'i; Next.js, Supabase, Prisma ve Stripe tuzakları; güven etiketli 8 alanlı bulgu formatı |
| `deployment-readiness` | Deploy etmek üzereyken, production build'i kırıldığında ya da bir deploy'un doğrulanması gerektiğinde | Env değişkeni envanter script'i (yalnızca isimler, asla değerler), Vercel / serverless / edge tuzakları, kanıtlı release checklist'i, smoke script'i |
| `backend-engineering` | Endpoint, Server Action, webhook, cron job, auth ya da ödeme akışı eklerken veya değiştirirken | Sunucu kodu için "bitti" tanımı ve serverless'ın uzun ömürlü sunucudan ayrıldığı yerler |
| `database-api-design` | Şema değiştirirken, migration yazarken ya da API sözleşmesini değiştirirken | Aşamalı expand/contract tarifleri, kilitlemeyen DDL, Prisma ve Supabase tuzakları, uyumluluk kuralları |
| `frontend-engineering` | Arayüz geliştirirken ya da bir arayüzün profesyonel görünmesi gerektiğinde | Arayüz için "bitti" tanımı, App Router notları, cila inceleme yöntemi |
| `testing-qa` | Test eklerken, QA planlarken ya da bir düzeltmeyi doğrularken | Risk öncelikli test planı, yetkilendirme matrisi, webhook, cron ve Server Action'ların gerçekten nasıl test edileceği |

**Next.js (App Router) · React · TypeScript · Tailwind · Node serverless · PostgreSQL / Supabase / Prisma · Vercel · Stripe** için yazıldı. Her skill'deki yöntem başka stack'lere de taşınır; reference ayrıntıları taşınmaz.

`production-delivery` tek başına çalışır; diğer altı skill kuruluysa daha derine iner. Genel kodlama ya da hata düzeltme için bilerek bir skill yok: güncel modeller bunu skill olmadan iyi yapıyor ve her kodlama görevini sahiplenen bir skill hepsinde context harcar.

Güvenlik çalışması savunma amaçlıdır. Skill'ler sahibi olduğunuz ya da değerlendirmeye yetkili olduğunuz sistemleri denetlemek ve düzeltmek içindir; agent'a silah haline getirilmiş exploit yazmamasını ve üçüncü taraf host'ları yoklamamasını söyler.

---

## Kullanım

[Claude Code](https://code.claude.com/docs/en/skills) seçimde açıklamaları kullanır. [Codex CLI](https://learn.chatgpt.com/docs/build-skills) 0.176.0 ve sonrasında varsayılan başlangıç listesi adları ve konumları içerir. Otomatik seçim istemciye ve ayarlarına bağlıdır.

```
Bu projeyi baştan sona denetle ve bana bir yol haritası çıkar. Kapsamı onaylayana kadar kod değiştirme.
Cuma günü deploy ediyoruz. Release'i ne engelliyor?
users.fullname kolonunu kesinti olmadan display_name olarak yeniden adlandır.
Ödeme akışına test ekle; en çok bozulma ihtimali olan yerden başla.
```

Ya da skill'i adıyla çağırın:

| Agent | Doğrudan çağırma |
|---|---|
| Claude Code (script ya da elle kurulum) | `/security-audit` |
| Claude Code (plugin) | `/coding-orchestra-tr:security-audit` |
| Codex | `$security-audit` ya da `/skills` listesinden seçin |

Yardımcı script'ler tek başına da çalışır; Node 18+ yeterlidir, bağımlılık yoktur:

```bash
node skills/security-audit/scripts/attack-surface.mjs path/to/project
node skills/deployment-readiness/scripts/env-inventory.mjs path/to/project
node skills/deployment-readiness/scripts/smoke.mjs https://staging.example.com / /login /api/health
```

### Yayın öncesi değişikliği inceleyin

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

## Anthropic ve OpenAI önerilerine göre tasarlandı

v2, iki firmanın Agent Skills için yayımladığı önerileri izler; böylece aynı klasör iki agent'ta da değişmeden çalışır:

| Öneri | Coding Orchestra'da nasıl uygulandı |
|---|---|
| Yalnızca Agent Skills spesifikasyonunda tanımlı alanları kullan | Frontmatter `name`, `description`, `license`, `compatibility` ve `metadata` ile sınırlı. v1'deki standart dışı `trigger:` alanı kaldırıldı. |
| Açıklama üçüncü şahıs ağzından yazılır; skill'in ne yaptığını **ve ne zaman kullanılacağını** söyler | Her açıklama önce kapsamı, sonra bir "Use when…" cümlesini içerir. Kapsam dışı istekler (hata düzeltme, refactor, CI) agent'a skill'siz bırakılır. |
| `SKILL.md` kısa tutulur (500 satırın çok altında); ayrıntı yalnızca gerektiğinde yüklenen dosyalara taşınır (kademeli yükleme), tek seviye derinlikte | Her `SKILL.md` 60 satırın altında. Stack'e özgü ayrıntı `references/` altında ve doğrudan `SKILL.md`'den link verilir. |
| Katı kurallar yığmak yerine gerekçeyi açıkla, yöntemi modele bırak | Skill'ler sonucu, sınırları ve muhakeme gerektiren kararları gerekçeleriyle anlatır. Büyük harfli MUST listeleri yok. |
| Deterministik, tekrarlanabilir işler için script kullan | `scripts/` altında envanter ve smoke kontrol script'leri; agent çalıştırır, tek başına da okunabilir. |
| Codex, isteğe bağlı görüntüleme bilgilerini `agents/openai.yaml` dosyasından okur | Her skill görünen ad, kısa açıklama ve varsayılan prompt içeren bir `agents/openai.yaml` ile gelir. |
| Her zaman geçerli proje kuralları skill'e değil `AGENTS.md` (Codex) ya da `CLAUDE.md` (Claude Code) dosyasına yazılır | Altı satırlık bir [çalışma anlaşması](locales/tr/templates/AGENTS.md) kapsamı, onay noktalarını, secret'ların ele alınışını ve dürüst raporlamayı kapsar. |
| Skill'in işe yaradığını varsayma, ölç | [`evals/`](evals/) altında validator, context maliyeti karşılaştırması, seçim testi ve tohumlanmış hatalı denetim benchmark'ı var. |

Bir skill'in yapısı:

```
skills/security-audit/
├── SKILL.md              # ~50 satır: sonuç, yaklaşım, sınırlar, muhakeme gerektiren kararlar
├── references/           # yalnızca görev gerektirdiğinde yüklenir
│   ├── stack-pitfalls.md
│   └── report-template.md
├── scripts/
│   └── attack-surface.mjs
└── agents/openai.yaml    # Codex için görüntüleme bilgileri
```

---

## Ölçümler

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

[5 Ekim 2026 kayıtlarında](evals/RESULTS.md) v2.0.0, dört toplu seçim denemesinde kapsam içi 32 isteğin 31-32'sini doğru yanıtladı. Her denemede kapsam dışı 14 istekte gereksiz seçim sıfırdı. O tarihte ad ve açıklama listesi v1'e göre İngilizcede %23, Türkçede %59 büyüdü. Bunlar o sürümün tahminleridir.

Haiku'nun üç v2.0.0 denetiminde ortalama sonuç 25,7/30 oldu. Sonnet ilk v2 taslağında sınandı. Örneklem küçük ve tek proje kullanıldı. Bu sonuçlarla güncel sürümün veya başka bir istemcinin başarımı ölçülemez. [Yeni deneyleri inceleyin](evals/README.md).

---

## Kurulum

Varsayılan dil İngilizcedir. Her yolun Türkçe karşılığı vardır.

| İhtiyaç | Kurulum yolu |
|---|---|
| Hemen denemek | [Yerel örnek](docs/examples/refunds.tr.md), kurulum gerektirmez |
| Claude Code | Aşağıdaki plugin komutları |
| Codex plugin | Tek dil için [yerel marketplace](evals/plugins/README.md) |
| Codex veya iki istemci | Klasik kurulum betiği, proje kapsamı için `--project` |
| Tek skill | Betikte `--skill testing-qa` veya arşivden elle kurulum |

### Claude Code plugin

```
/plugin marketplace add hamzaciftci/coding-orchestra
/plugin install coding-orchestra-tr@coding-orchestra    # Türkçe
/plugin install coding-orchestra@coding-orchestra       # İngilizce
```

Claude Code kurulum kapsamını sorar (user, project ya da local). Plugin skill'leri namespace ile gelir: `/coding-orchestra-tr:security-audit`, `/coding-orchestra:security-audit`.

### Codex plugin

Her ortamda tek kurulum yöntemi seçin. Repo kökünde yeni bir yerel marketplace dizini oluşturun. Codex bu dizini kullandığı sürece dizini koruyun.

```bash
node evals/plugins/stage.mjs ../coding-orchestra-market
codex plugin marketplace add ../coding-orchestra-market
codex plugin add coding-orchestra-tr@coding-orchestra
codex plugin list --json | node evals/plugins/check.mjs
```

Son komut etkin plugin'leri denetler. Doğrudan kopyalanan skill'leri de kontrol etmek için mevcut kurulum dizinini komutun sonuna ekleyin. Ayrıntılar [yerel marketplace kılavuzunda](evals/plugins/README.md).

### Kurulum script'i (Claude Code, Codex ya da ikisi)

```bash
./install.sh --tr                    # Claude Code, Türkçe -> ~/.claude/skills
./install.sh --tr --agent codex      # Codex               -> ~/.agents/skills
./install.sh --tr --agent all        # ikisi birden
```

Windows PowerShell: `./install.ps1 -Tr`, `./install.ps1 -Tr -Agent codex`, `./install.ps1 -Tr -Agent all`.

| Flag (sh / ps1) | Etki |
|---|---|
| `--agent claude\|codex\|all` / `-Agent` | Hangi agent'ın skill dizinine kurulacağı (varsayılan `claude`) |
| `--lang en\|tr`, `--en`, `--tr` / `-Lang`, `-En`, `-Tr` | Dil (varsayılan `en`) |
| `--project` / `-Project` | Bulunduğunuz projeye kurar (`.claude/skills`, `.agents/skills`); ekip arkadaşlarınız skill'leri repo'dan alır |
| `--dir PATH` / `-Dir PATH` | `PATH` konumundaki projeye kurar |
| `--skill NAME` / `-Skill a,b` | Yalnızca adı verilen skill'leri kurar |
| `--prune-legacy` / `-PruneLegacy` | Artık var olmayan v1 skill'lerini kaldırır |
| `--force` / `-Force` | Coding Orchestra'dan gelmeyen aynı adlı bir skill'in üzerine yazar |
| `--dry-run` / `-DryRun` | Hiçbir şeyi değiştirmeden ne olacağını gösterir |

Güncelleyeceğiniz hedef ve agent için önce `--dry-run` çalıştırın. Kurucu her kopyayı yerine taşımadan önce doğrular. İki dilin mevcut kopyalarını ve yayımlanmış sürümleri içeriklerine göre tanır. `installer/` klasörünü kurulum betiklerinin yanında tutun.

- Yerel düzenlemeler ve başka bir pakete ait skill'ler atlanır (çıkış 2). Diğer skill'lerin kurulumu sürebilir. Çakışmayı inceledikten sonra gerekirse `--skill AD --force` kullanın. Kurucu sakladığı yedeğin yolunu gösterir.
- Eski sürüm temizliği yalnızca tanınan ve değiştirilmemiş kopyaları kaldırır. Çelişen hedef ve dil seçenekleri ile dosya sistemi kökleri reddedilir. Çıkış 1 hata anlamına gelir. Kurtarma her skill için ayrı yapılır.

### Elle

Herhangi bir skill klasörünü agent'ınızın taradığı dizine kopyalayın. Her klasör kendi kendine yeterlidir.

```bash
cp -r locales/tr/skills/security-audit ~/.claude/skills/     # Claude Code
cp -r locales/tr/skills/security-audit ~/.agents/skills/     # Codex
```

İngilizce skill'ler `skills/` altındadır. İki dil aynı skill adlarını kullanır; bir konuma tek dil kurun.

### Güncelleme ve kaldırma

- [GitHub Releases](https://github.com/hamzaciftci/coding-orchestra/releases/latest) üzerinden dilinize ait ZIP ve `SHA256SUMS` dosyasını indirin. Çıktıyı aynı dosya adının satırıyla karşılaştırın. PowerShell'de `Get-FileHash -Algorithm SHA256 <dosya>`, macOS veya Linux'ta `shasum -a 256 <dosya>` kullanın. Betikler için tam kaynak kodunu indirin.
- Git ile güncellemek için temiz kopyada `git pull --ff-only` çalıştırın. İlk kurulumdaki dil, agent ve kapsam seçeneklerini aynen koruyun. Önce `--dry-run` veya `-DryRun` ile inceleyin.
- Eklentiyi kurduğunuz istemcinin plugin yöneticisinden kaldırın. Elle veya betikle kurduysanız yalnızca kurduğunuz skill klasörlerini taranan dizinin dışına taşıyın. Özel değişiklikleri ve diğer paketleri koruyun. Yeni oturumda listeyi kontrol edin.

### İsteğe bağlı: çalışma anlaşması

Skill'ler ihtiyaç olduğunda yüklenir. Her oturumda geçerli olmasını istediğiniz birkaç kural için [`locales/tr/templates/AGENTS.md`](locales/tr/templates/AGENTS.md) içindeki bölümü projenizin `AGENTS.md` (Codex ve diğerleri) ya da `CLAUDE.md` (Claude Code) dosyasına kopyalayın. İngilizcesi: [`templates/AGENTS.md`](templates/AGENTS.md).

Claude Code da Codex de yeni kurulan skill'leri kendiliğinden algılar. Bir skill görünmezse Claude Code'da plugin kurulumundan sonra `/reload-plugins` çalıştırın ya da yeni bir oturum başlatın.

---

## v1'den geçiş

v1, adım adım yönetilmesi gereken modeller için yazılmış on bir uzun kural kitabıydı. v2, davranışı hâlâ değiştiren kısımları tutar, gerisini bırakır.

| v1 skill | v2 |
|---|---|
| `production-delivery` | `production-delivery` (yeniden yazıldı) |
| `fullstack-delivery` | `production-delivery` içine alındı |
| `ui-ux-polish` | `frontend-engineering` içine alındı (cila incelemesi) |
| `security-audit`, `backend-engineering`, `database-api-design`, `deployment-readiness`, `frontend-engineering`, `testing-qa` | aynı adlar, yeniden yazıldı |
| `general-coding` | kaldırıldı; yerini [çalışma anlaşması](locales/tr/templates/AGENTS.md) aldı |
| `bug-fix-refactor` | kaldırıldı; güncel modeller bunu skill olmadan yapıyor |

Diğer kırıcı değişiklikler:

- İngilizce `skills/` altına taşındı ve artık kurulum script'inin varsayılanı. Türkçe `locales/tr/skills/` altına taşındı; kurmak için `--tr` verin.
- `trigger:` frontmatter alanı kaldırıldı.

Mevcut bir kurulumu güncellemek ve kaldırılan skill'leri silmek için:

```bash
git pull
./install.sh --tr --prune-legacy     # Windows: ./install.ps1 -Tr -PruneLegacy
```

---

## Repository yapısı

```
coding-orchestra/
├── skills/                  # İngilizce skill'ler (aynı zamanda Claude Code plugin'inin skill'leri)
├── locales/tr/              # Türkçe skill'ler, plugin manifest'i ve çalışma anlaşması
├── templates/AGENTS.md      # isteğe bağlı, her zaman açık çalışma anlaşması
├── .claude-plugin/          # plugin ve marketplace manifest'leri
├── .agents/plugins/         # Codex marketplace
├── plugin.json              # taşınabilir plugin manifesti
├── evals/                   # validator, context maliyeti, seçim testi, denetim benchmark'ı
├── docs/examples/          # örnek yayın kararı ve ekran görüntüleri
├── installer/             # SHA-256
├── install.sh, install.ps1
└── README.md, README.tr.md, CONTRIBUTING.md, CHANGELOG.md, LICENSE
```

## Katkı

[CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın. Kısaca: modelin zaten bilmediği bilgiyi ekleyin, `SKILL.md` dosyasını yalın tutun, İngilizce ve Türkçeyi birlikte değiştirin ve her commit'ten önce `node evals/validate.mjs` çalıştırın.

## Lisans

[MIT](LICENSE) © Hamza Çiftçi.

---

<sub>Anthropic ya da OpenAI ile bağlantılı değildir. "Claude" ve "Claude Code" Anthropic'in, "Codex" OpenAI'ın ticari markasıdır.</sub>
