# Security policy

This policy covers the Coding Orchestra skill files, references, plugin manifests, installers, helper scripts and release archives. For problems in an application you reviewed, use that application's own reporting channel.

## Reporting a vulnerability

**Keep technical details private.** Do not include code, logs, screenshots, credentials, customer data or reproduction steps in a public issue, pull request or commit.

1. If the repository's [Security page](https://github.com/hamzaciftci/coding-orchestra/security) offers **Report a vulnerability**, use that private form.
2. Otherwise, [request a private contact](https://github.com/hamzaciftci/coding-orchestra/issues/new) from [@hamzaciftci](https://github.com/hamzaciftci). The issue is public. A message such as “Please provide a private channel for a security report” is enough. Wait for the maintainer to confirm the channel before sharing details.

In private, include the release tag or commit, affected component and language, agent, operating system, relevant runtime versions, expected and observed behavior, and potential impact. Use a minimal example with synthetic data. Mention any workaround you verified. If you suspect a credential was exposed, follow the issuing service's revocation process immediately.

## Checking a release

Compare the downloaded archive's SHA-256 hash with its entry in the same [release's SHA256SUMS](https://github.com/hamzaciftci/coding-orchestra/releases/latest). For older versions, use the [matching release](https://github.com/hamzaciftci/coding-orchestra/releases). Stop if the hashes differ. Matching hashes check file integrity. Review the contents before granting an agent access to your project.

- Inspect the [installer options](docs/usage.md) with `--dry-run` or `-DryRun`. Review skipped files and backups before overriding any conflict.
- Treat skill instructions as guidance. Limit the host agent's permissions and require explicit approval for deployments, destructive actions and changes involving secrets.
- Use the review tools only on systems you own or have permission to assess. The smoke helper sends real HTTP requests. Keep credentials out of URLs and review reports before sharing them.

## Türkçe

Güvenlik bildirimlerinde teknik ayrıntıları gizli tutun. [Security sayfasında](https://github.com/hamzaciftci/coding-orchestra/security) özel bildirim seçeneği varsa onu kullanın. Yoksa [herkese açık bir issue](https://github.com/hamzaciftci/coding-orchestra/issues/new) üzerinden yalnızca özel iletişim kanalı isteyin. Proje sahibi kanalı doğrulayana kadar ayrıntı paylaşmayın.

Sürüm, bileşen, dil, çalışma ortamı, beklenen ve gözlenen davranış ile etkiyi özel kanalda iletin. Örnekte yapay veri kullanın. Anahtar, parola veya kişisel veri paylaşmayın. Arşiv özetini aynı sürümün `SHA256SUMS` dosyasıyla karşılaştırın ve [kurulum önizlemesini](docs/usage.tr.md) inceleyin. Araçları yalnızca yetkili olduğunuz sistemlerde çalıştırın.
