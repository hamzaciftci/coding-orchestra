[Proje](../README.tr.md) · [English](usage.md) / **Türkçe** · [Mimari](architecture.tr.md)

# Coding Orchestra kullanım kılavuzu

Her hedef için **tek bir kurulum yöntemi** seçin. Claude Code eklentisinde komutlar eklenti adıyla başlar. Kurulum betikleriyle Claude Code, Codex veya ikisi için tek tek beceri seçebilirsiniz. Agent Skills destekleyen başka bir araçta beceri klasörünün tamamını kopyalayın.

## Kurulum

| Amaç | Başlangıç noktası |
| --- | --- |
| Claude Code'da eklenti adıyla başlayan komutları kullanmak | [Claude Code eklentisi](#claude-code-eklentisi) |
| Codex'e yerel eklenti kataloğu eklemek | Tam depo kopyasıyla [Codex eklentisi](#codex-eklentisi) |
| Belirli becerileri seçmek veya tek projeye kurmak | Tam depo kopyası ya da kaynak kodu arşiviyle [Bash veya PowerShell](#bash-veya-powershell) |
| Kurulum betiği çalıştırmadan beceri kopyalamak | [Dil arşivini doğrulayın](../SECURITY.md#arşivi-doğrulama) ve [elle kurulum](#elle-kurulum) adımlarını izleyin. |

### Claude Code eklentisi

Claude Code içinde önce aşağıdaki komutu çalıştırın. Ardından [eklenti kataloğundan](../.claude-plugin/marketplace.json) **tek bir dil** seçin.

```text
/plugin marketplace add hamzaciftci/coding-orchestra
```

| Dil | Kurulum komutu |
| --- | --- |
| İngilizce | `/plugin install coding-orchestra@coding-orchestra` |
| Türkçe | `/plugin install coding-orchestra-tr@coding-orchestra` |

Claude Code'da uygun kapsamı seçin (user, project veya local). Eklenti güncellemelerini Claude Code üzerinden yönetin.

### Codex eklentisi

Her ortamda tek kurulum yöntemi seçin. Depo kökünde yerel eklenti kataloğu için yeni bir dizin oluşturun. Codex bu dizini kullandığı sürece dizini koruyun.

```bash
node evals/plugins/stage.mjs ../coding-orchestra-market
codex plugin marketplace add ../coding-orchestra-market
codex plugin add coding-orchestra-tr@coding-orchestra
codex plugin list --json | node evals/plugins/check.mjs
```

Son komut etkin eklentileri denetler. Daha önce becerileri doğrudan `~/.agents/skills` altına kurduysanız bu dizini de [çift kurulum kontrolüne](../evals/plugins/README.md) ekleyin.

```bash
codex plugin list --json | node evals/plugins/check.mjs "$HOME/.agents/skills"
```

### Bash veya PowerShell

Depoyu klonlayın veya [sürüm sayfasındaki](https://github.com/hamzaciftci/coding-orchestra/releases) **Source code** arşivini açın. Tek dil içeren arşivlerde kurulum betikleri bulunmaz. `installer/` klasörünü ve iki dilin dosyalarını betiklerin yanında tutun.

```sh
git clone https://github.com/hamzaciftci/coding-orchestra.git
cd coding-orchestra
```

İlk denemede yalnızca `deployment-readiness` becerisinin Codex için Türkçe kurulumunu önizleyin. İkinci satırı çalıştırmadan önce hedef yolu kontrol edin.

**Bash** · `sha256sum` veya `shasum` bulunan macOS, Linux ya da Git Bash

```bash
./install.sh --agent codex --tr --skill deployment-readiness --dry-run
./install.sh --agent codex --tr --skill deployment-readiness
```

**Windows PowerShell 5.1+**

```powershell
./install.ps1 -Agent codex -Tr -Skill deployment-readiness -DryRun
./install.ps1 -Agent codex -Tr -Skill deployment-readiness
```

Seçenek verilmezse betikler yedi beceriyi İngilizce olarak Claude Code için `~/.claude/skills/` altına kurar. Codex, `~/.agents/skills/` dizinini kullanır. Proje kapsamında aynı gizli dizinler proje kökünde oluşur. **`--project` bulunduğunuz dizini hedefler.** Hâlâ Coding Orchestra klasöründeyseniz başka bir projeye kurulum için `--dir` ile o projenin mevcut yolunu verin.

| [Bash](../install.sh) | [PowerShell](../install.ps1) | İşlev |
| --- | --- | --- |
| `--agent all` | `-Agent all` | `claude`, `codex` veya `all` seçer. |
| `--lang tr`, `--tr`, `--en` | `-Lang tr`, `-Tr`, `-En` | Türkçe veya İngilizceyi seçer. Klasör adları aynı olduğu için her konuma tek dil kurun. |
| `--project` | `-Project` | Bulunduğunuz dizine kurar. |
| `--dir ../my-app` | `-Dir ../my-app` | Belirtilen projeye kurar. |
| `--skill testing-qa --skill frontend-engineering` | `-Skill testing-qa,frontend-engineering` | Kurulacak becerileri sınırlar. |
| `--dry-run` | `-DryRun` | Dosya yazmadan planlanan işlemleri gösterir. |
| `--force` | `-Force` | Çakışan beceriyi yedekleyip değiştirir. Önce çakışmayı inceleyin. |
| `--prune-legacy` | `-PruneLegacy` | Beceri filtresi kullanılsa bile hedefteki bilinen ve değiştirilmemiş eski becerilerin tümünü kaldırır. |

### Elle kurulum

[İngilizce](../skills/) veya [Türkçe](../locales/tr/skills/) dizininden bir beceri klasörünün tamamını ajanın taradığı dizine kopyalayın. Örneğin Codex'te `~/.agents/skills/deployment-readiness/SKILL.md` dosyasıyla aynı klasörde `references/`, `scripts/` ve `agents/` dizinleri bulunmalı. Önce mevcut bir kopya olup olmadığını kontrol edin.

Her oturumda geçerli olacak kurallar için [İngilizce](../templates/AGENTS.md) veya [Türkçe](../locales/tr/templates/AGENTS.md) çalışma anlaşmasının ilgili bölümlerini projenizin `AGENTS.md` (Codex) ya da `CLAUDE.md` (Claude Code) dosyasına ekleyin. Mevcut proje talimatlarını koruyun.

## Yayın öncesi inceleme

Kullandığınız kodlama aracında **kendi uygulamanızı** açın. Görevi doğrudan tarif edin veya başına uygun komutu ekleyin.

| Kurulum | Doğrudan çağrı |
| --- | --- |
| Claude Code, betikle veya elle | `/deployment-readiness` |
| Claude Code, İngilizce eklenti | `/coding-orchestra:deployment-readiness` |
| Claude Code, Türkçe eklenti | `/coding-orchestra-tr:deployment-readiness` |
| Codex | `$deployment-readiness` veya `/skills` üzerinden seçim |

> Ödeme akışını cuma günü yayımlayacağız. Mevcut dalı incele ve yayını engelleyen sorunları raporla. Çalıştırdığın kontrolleri, doğrulanması gereken noktaları ve geri dönüş planını ekle. Dosyaları ve ortam değişkenlerini değiştirme, yayına alma.

[Kontrol listesindeki](../locales/tr/skills/deployment-readiness/references/release-checklist.md) maddeler için kanıt ve **Hazır**, **Koşullu hazır** veya **Hazır değil** şeklinde bir karar arayın. Örneğin derlemenin geçmesi, platformdaki ortam ayarlarını doğrulamaya yetmez. Değişiklik onayından önce eksik kanıtları isteyin. Onaylı bir dağıtımın ardından HTTP durum kodlarıyla birlikte gerçek ödeme akışını da doğrulayın.

Tüm proje için [`production-delivery`](../locales/tr/skills/production-delivery/SKILL.md) ile önceliklendirilmiş bir yol haritası isteyin. Beceri, düzenlemelere başlamadan önce kapsam onayı alınmasını ister.

## Yardımcı betikleri doğrudan çalıştırma

Coding Orchestra kökünde Node.js 18+ kullanın. Ek paket kurulumu gerekmez. `../my-app` ve yerel yolları yetkili olduğunuz hedeflerle değiştirin.

```sh
node skills/deployment-readiness/scripts/env-inventory.mjs ../my-app
node skills/security-audit/scripts/attack-surface.mjs ../my-app
node skills/deployment-readiness/scripts/smoke.mjs http://127.0.0.1:3000 login api/health=200
```

- [Ortam envanteri](../skills/deployment-readiness/scripts/env-inventory.mjs) kaynak kod ve örnek dosyalardaki değişken adlarını karşılaştırır. Sunucuda hangi değerlerin tanımlandığını doğrulayamaz.
- [Yerel envanter](../skills/security-audit/scripts/attack-surface.mjs) elle inceleme için giriş noktalarını listeler. Sonuca varmadan önce her metin eşleşmesini doğrulayın.
- [Smoke testi](../skills/deployment-readiness/scripts/smoke.mjs) yönlendirmeleri izlemeden GET istekleri gönderir. Varsayılan olarak 2xx kabul eder. `login=307` gibi kesin bir durum kodu da belirtebilirsiniz. Git Bash'te yolların başına eğik çizgi koymayın. Yalnızca GET isteği göndermenin güvenli olduğu yolları seçin. URL'lere gizli bilgi eklemeyin ve paylaşmadan önce çıktıyı gözden geçirin.

Üçü de `--json` kabul eder. Smoke testi başarısız kontrolde `1`, kullanım hatasında `2` döndürür.

## v1'den geçiş

Uzak dalı izleyen temiz bir dalı `git pull --ff-only` ile güncelleyin veya yeni kaynak kodu arşivini açın. İlk kurulumdaki ajanı ve kapsamı koruyun. **Türkçe kullanmaya devam etmek için `--tr` veya `-Tr` ekleyin.** Varsayılan dil v1’de Türkçeydi, v2’de İngilizce oldu.

Eski becerilerden hangilerinin kaldırılacağını görmek için bu seçeneklere `--prune-legacy --dry-run` ekleyin. PowerShell’de `-PruneLegacy -DryRun` kullanın. Listeyi inceleyip uygun bulursanız komutu önizleme seçeneğini kaldırarak tekrarlayın.

| v1 | v2 |
| --- | --- |
| `fullstack-delivery` | `production-delivery` içine alındı. |
| `ui-ux-polish` | [Arayüz incelemesine](../locales/tr/skills/frontend-engineering/references/polish-review.md) eklendi. |
| `general-coding` | Yerini isteğe bağlı çalışma anlaşması aldı. |
| `bug-fix-refactor` | Kaldırıldı. İsteğinizi doğrudan ajana iletin. |
| `production-delivery` ve altı uzmanlık becerisi | Aynı adlarla yeniden yazıldı. |

İngilizce `skills/` altına taşındı ve varsayılan dil oldu. Türkçe `locales/tr/skills/` altına taşındı. Eski `trigger:` alanı kaldırıldı. Her becerinin ne zaman seçileceği artık açıklamasında yer alıyor.

## Güncelleme ve kaldırma

- Elle güncelleme için [GitHub Releases](https://github.com/hamzaciftci/coding-orchestra/releases/latest) üzerinden dilinize ait ZIP ve `SHA256SUMS` dosyasını indirin. [Arşivi açmadan önce doğrulayın](../SECURITY.md#arşivi-doğrulama). Kurulum betikleri için tam kaynak kodunu indirin.
- Git ile güncellemek için temiz kopyada `git pull --ff-only` çalıştırın. İlk kurulumdaki dil, ajan ve kapsam seçeneklerini aynen koruyun. Önce `--dry-run` veya `-DryRun` ile inceleyin.
- Eklentiyi kurduğunuz istemcinin eklenti yöneticisinden kaldırın. Elle veya betikle kurduysanız yalnızca kurduğunuz beceri klasörlerini taranan dizinin dışına taşıyın. Özel değişiklikleri ve diğer paketleri koruyun. Yeni oturumda listeyi kontrol edin.

## Sorun giderme

| Belirti | Sonraki adım |
| --- | --- |
| ZIP içinde `install.sh` veya `install.ps1` yok | Dil arşivi elle kurulum içindir. Betikler için **Source code** arşivini indirin. |
| Codex aynı beceriyi iki kez gösteriyor | Doğrudan kurulum yoluyla [çift kurulum kontrolünü](#codex-eklentisi) çalıştırın. Tek dil ve tek kurulum yöntemi seçin. Fazladan kopyayı kaldırmadan önce yerel düzenlemeleri koruyun. |
| Smoke testi `2` döndürdü | URL ve yol seçeneklerini inceleyin. Aynı protokol, sunucu ve portu kullanan yollar seçin. Yetkili olduğunuz diğer hedefleri ayrı ayrı kontrol edin. |
| Beceri görünmüyor | Çıktıdaki yolu, dili ve kapsamı kontrol edin. Eklenti kurulumundan sonra Claude Code'da `/reload-plugins` deneyin. Diğer durumlarda yeni bir oturum açın. |
| Kurucu `2` döndürdü | Atlanan kayıtlarda yerel değişiklik veya aynı adlı başka bir beceri arayın. Diğer beceriler kurulmuş olabilir. İncelediğiniz tek bir çakışmayı gidermek için `--skill AD --force` veya `-Skill AD -Force` kullanın. Çıktıdaki yedek yolunu saklayın. |
| Kurulum hatası (çıkış `1`) | Çelişen dil veya hedef seçeneklerini, eksik kataloğu, dosya sistemi kökünü ya da güvenli olmayan dizini kontrol edin. Kurtarma her beceri için ayrı yapılır. Bildirilen yolları inceleyip önizlemeyi tekrarlayın. |
