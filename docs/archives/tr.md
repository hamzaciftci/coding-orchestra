# Coding Orchestra

Bu pakette Claude Code ve Codex ile Next.js ve serverless web uygulamalarını incelemek, test etmek ve yayına hazırlamak için yedi beceri bulunur. Her becerinin talimatları ve yardımcı dosyaları `skills/` altında kendi klasöründedir.

## İlk inceleme

1. ZIP dosyasının özetini [sürüm sayfasındaki](https://github.com/hamzaciftci/coding-orchestra/releases) `SHA256SUMS` ile karşılaştırın. Arşivi yeni bir klasöre açın.
2. `skills/production-delivery` klasörünü içeriğiyle birlikte Claude Code için `~/.claude/skills/`, Codex için `~/.agents/skills/` altına kopyalayın. Her konumda tek dil kullanın. Aynı klasör zaten varsa değiştirmeden önce yerel düzenlemeleri kontrol edin. Eklenti kuruluysa bu adımı atlayın.
3. Projenizde yeni bir oturum açıp şu isteği deneyin.

> Son commit'i production-delivery ile incele. Hangi kullanıcı akışları değişti? İlgili testleri göster ve kanıtlardaki eksikleri belirt. Dosyalarımı değiştirme.

Elle kurulumu kaldırmak için yalnızca kopyaladığınız klasörleri taranan dizinin dışına taşıyın. Kurulum betikleri, otomatik kontroller ve örnekler için [projenin tamamını](https://github.com/hamzaciftci/coding-orchestra/blob/main/README.tr.md) indirin.
