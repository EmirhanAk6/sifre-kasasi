# Şifre kasası

Yalnızca kendi cihazında çalışan, ana şifreyle kilitlenen kişisel şifre kasası.

- Kayıtlar ana şifreden türetilen anahtarla (PBKDF2-SHA256, 600.000 tur) AES-256-GCM ile şifrelenir ve yalnızca cihazda saklanır. Ana şifre hiçbir yere kaydedilmez.
- Bu repoda yalnızca uygulamanın kodu var; hiçbir şifre ya da kasa verisi yok.
- İsteğe bağlı cihazlar arası eşleme: kasanın şifreli kopyası (`kasa.json`, yalnızca ana şifreyle açılır) kullanıcının ayrı, **gizli** bir GitHub reposunda tutulur. Uygulama ona yalnızca o repoya yetkili, kasanın içinde şifreli saklanan bir erişim anahtarıyla bağlanır.

## İçerik

| Klasör / dosya | Ne işe yarar |
| --- | --- |
| `web/` | Uygulamanın kendisi (tek sayfa). Telefonda ve tarayıcıda bu çalışır. |
| `main.js` | Windows masaüstü sarmalayıcısı (Electron): sistem tepsisi, otomatik güncelleme. |
| `.github/workflows/release.yml` | `package.json` sürümü değişince Windows kurulum dosyasını derleyip Releases'a koyar. |
| `.github/workflows/pages.yml` | `web/` klasörünü GitHub Pages'te yayınlar. |

## Yeni sürüm çıkarmak

1. `package.json` içindeki `version` değerini artır (ör. `1.2.1`).
2. Değişikliği `main`'e gönder. Akış kurulum dosyasını derler ve `v1.2.1` adıyla Releases'a koyar.
3. Kurulu uygulamalar yeni sürümü en geç bir saat içinde sessizce indirir ve uygulama tepsideyken soru sormadan kurar. Sürüm numarası güncelleyici için gereklidir ama kullanıcıya gösterilmez.
