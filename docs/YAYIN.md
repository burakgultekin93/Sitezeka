# Demoyu internete açma (Render, ücretsiz)

Yalnızca **sahte** demo verisiyle çalışır. Veritabanı her açılışta imajdaki temiz seed'den başlar;
ziyaretçinin yaptığı değişiklikler sunucu yeniden başlayınca (≈15 dk boşta kalınca) silinir.

## Koruma
- `ERISIM_SIFRE` tanımlıysa site şifrelidir (`apps/web/src/lib/erisim.ts`):
  - Paylaşılan bağlantı: `https://<adres>/?erisim=<şifre>` → 30 günlük çerez, şifre adres çubuğundan silinir.
  - Ya da tarayıcının şifre kutusu (kullanıcı adı önemsiz, şifre = `ERISIM_SIFRE`).
- Arama motorlarına kapalı: `robots.txt` hepsini yasaklar, her yanıtta `X-Robots-Tag: noindex`, sayfalarda `<meta name="robots" content="noindex">`.
- `ERISIM_SIFRE` yoksa (yerel `pnpm demo`) hiçbir şey değişmez.

## Kurulum (bir kez, Burak)
1. https://render.com → "Get Started" → **GitHub ile giriş** (kart istemez).
2. Dashboard → **New → Blueprint** → `burakgultekin93/Sitezeka` reposunu seç, dal: `claude/project-thread-3y2mkz`.
3. `ERISIM_SIFRE` sorulur → şifreyi yaz → **Apply**. İlk derleme ~5-8 dk.
4. Adres: `https://sitezeka-demo.onrender.com` (ad doluysa Render sonuna ek koyar; panelde görünür).

Dosyalar: `Dockerfile`, `.dockerignore`, `render.yaml`.
Not: ücretsiz planda 15 dk boşta kalınca uyur; ilk açılış ~1 dk sürebilir.
