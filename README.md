# Temrin

[![Temrin](https://github.com/ramazandogna/technical-prepararion-pro-handbook/actions/workflows/temrin.yml/badge.svg?branch=main)](https://github.com/ramazandogna/technical-prepararion-pro-handbook/actions/workflows/temrin.yml)

Teknik mülakata yazarak çalıştıran, işletim sistemi gibi davranan ücretsiz kılavuz. Yolunu seçersin, cevabını not, çizim ya da kodla önce sen verirsin, sonra bakarsın. Öğrendiğine sen karar verir, mührü basarsın.

**Aç:** https://ramazandogna.github.io/technical-prepararion-pro-handbook/

- 26 konuda 561 soru, her birinde ipuçları ve açıklamalı cevap
- Düzenlenebilir beş hazır yol ya da sorularını kendin seçtiğin liste
- Üyelik yok. Kayıtların tarayıcında durur, istersen bir şifre belirler, bütün cihazlarında şifreli olarak sürdürürsün
- On renk paleti, dört yazı tipi, günün vaktine göre ışığı değişen beş arka plan

## Çalıştırma

Node.js 22.18 ya da üstü gerekir.

```sh
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/ içine yayına hazır site
```

## Denetimler

```sh
npm run test:icerik                     # soru dosyaları
npm run type-check                      # tipler
npm test                                # birim testleri
npx playwright install chromium         # bir kez
npm run build && npm run test:uctan     # tarayıcıda, masaüstü ve telefon boyutunda
```

Aynı denetimler her gönderimde GitHub Actions'ta koşar. `main` dalında hepsi geçerse site GitHub Pages'e çıkar.

## Yeni soru

Sorular `content/sorular/<konu>/` altında Markdown dosyalarıdır. Biçimi [content/SOZLESME.md](content/SOZLESME.md) anlatır.

`docs/` klasörü önceki sürüm olan Interview OS'u anlatır, yenisi hazırlanıyor.

Yapan: [Ramazan Doğan](https://ramazandogna.com)
