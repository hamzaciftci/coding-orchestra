# Security policy

This policy covers the Coding Orchestra skill files, references, plugin manifests, installers, helper scripts and release archives. For problems in an application you reviewed, use that application's own reporting channel.

## Reporting a vulnerability

**Keep technical details private.** Do not include code, logs, screenshots, credentials, customer data or reproduction steps in a public issue, pull request or commit.

1. If the repository's [Security page](https://github.com/hamzaciftci/coding-orchestra/security) offers **Report a vulnerability**, use that private form.
2. Otherwise, [request a private contact](https://github.com/hamzaciftci/coding-orchestra/issues/new) from [@hamzaciftci](https://github.com/hamzaciftci). The issue is public. A message such as “Please provide a private channel for a security report” is enough. Wait for the maintainer to confirm the channel before sharing details.

In private, include the release tag or commit, affected component and language, agent, operating system, relevant runtime versions, expected and observed behavior, and potential impact. Use a minimal example with synthetic data. Mention any workaround you verified. If you suspect a credential was exposed, follow the issuing service's revocation process immediately.

## Checking a release

Download a language ZIP and `SHA256SUMS` from the [same release](https://github.com/hamzaciftci/coding-orchestra/releases). Before extracting the ZIP, run one of these commands in the download directory. The examples use the [v2.2.0](https://github.com/hamzaciftci/coding-orchestra/releases/tag/v2.2.0) assets.

| Shell | One English ZIP | Both language ZIPs |
| --- | --- | --- |
| Linux or Git Bash | `sha256sum coding-orchestra-en-v2.2.0.zip` | `sha256sum -c SHA256SUMS` |
| macOS | `shasum -a 256 coding-orchestra-en-v2.2.0.zip` | `shasum -a 256 -c SHA256SUMS` |
| PowerShell | `Get-FileHash -Algorithm SHA256 ./coding-orchestra-en-v2.2.0.zip` | Run the same command for `coding-orchestra-tr-v2.2.0.zip` too. |

For individual files, compare the entire digest with the line for that exact filename in `SHA256SUMS`. Letter case is immaterial. The `-c` commands check every listed file and require both ZIPs. Stop if an entry is missing or a hash differs. A match confirms that the ZIP agrees with the checksum file. Review the contents before granting an agent access to your project.

- Inspect the [installer options](docs/usage.md) with `--dry-run` or `-DryRun`. Review skipped files and backups before overriding any conflict.
- Treat skill instructions as guidance. Limit the host agent's permissions and require explicit approval for deployments, destructive actions and changes involving secrets.
- Use the review tools only on systems you own or have permission to assess. The smoke helper sends real HTTP requests. Keep credentials out of URLs and review reports before sharing them.

## Türkçe

Güvenlik bildirimlerinde teknik ayrıntıları gizli tutun. [Security sayfasında](https://github.com/hamzaciftci/coding-orchestra/security) özel bildirim seçeneği varsa onu kullanın. Yoksa [herkese açık bir issue](https://github.com/hamzaciftci/coding-orchestra/issues/new) üzerinden yalnızca özel iletişim kanalı isteyin. Proje sahibi kanalı doğrulayana kadar ayrıntı paylaşmayın.

Özel kanalda sürüm etiketini veya commit kimliğini, bileşeni, dili, ajanı, işletim sistemini, çalışma ortamı sürümlerini, beklenen ve gözlenen davranışı, olası etkiyi ve doğruladığınız geçici çözümü belirtin. Örnekte yapay veri kullanın. Anahtar, parola veya kişisel veri paylaşmayın. Bir erişim anahtarının açığa çıktığından şüpheleniyorsanız sağlayıcının iptal sürecini hemen uygulayın.

### Arşivi doğrulama

[Aynı sürümden](https://github.com/hamzaciftci/coding-orchestra/releases) Türkçe ZIP dosyasını ve `SHA256SUMS` dosyasını indirin. Örneğin v2.2.0 için indirme dizininde aşağıdaki komutlardan birini çalıştırın.

| Ortam | Türkçe arşivin SHA-256 özeti |
| --- | --- |
| Linux veya Git Bash | `sha256sum coding-orchestra-tr-v2.2.0.zip` |
| macOS | `shasum -a 256 coding-orchestra-tr-v2.2.0.zip` |
| PowerShell | `Get-FileHash -Algorithm SHA256 ./coding-orchestra-tr-v2.2.0.zip` |

Özetin tamamını `SHA256SUMS` içindeki aynı dosya adına ait satırla karşılaştırın. Büyük ve küçük harf farkını yok sayın. Satır yoksa veya özet farklıysa kurulumu durdurun. [Yukarıdaki tabloda](#checking-a-release) yer alan `-c` komutları her iki arşivin de indirilmesini gerektirir.

Eşleşme, arşivin özet dosyasıyla tutarlı olduğunu gösterir. Ajana erişim vermeden önce dosyaları ve [kurulum önizlemesini](docs/usage.tr.md) inceleyin. Yayın, veri silme ve gizli bilgileri etkileyen değişiklikler için açık onay isteyin. Yalnızca yetkili olduğunuz sistemleri inceleyin. Smoke testi gerçek HTTP istekleri gönderir. URL'lere gizli bilgi eklemeyin ve paylaşmadan önce raporları kontrol edin.
