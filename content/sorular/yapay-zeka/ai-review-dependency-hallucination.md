---
id: ai-review-dependency-hallucination
baslik: AI’ın açtığı PR yeni bir npm paketi ekliyor. Onaylamadan önce ne yaparsın?
soru_en: A teammate's AI-generated PR adds a new sanitizer dependency and CI is green. Which actions are appropriate before approving?
konu: yapay-zeka
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["ai","code-review","supply-chain","bagimlilik","guvenlik","npm"]
kaynaklar: ["ios:ai-review-dependency-hallucination"]
ilgili: ["ai-debug-generated-retry","ai-assisted-coding-round","ai-prompt-injection-data-leak"]
sahip: w7
---
## Soru

Ekip arkadaşının AI ile hazırladığı PR şunu ekliyor ve `package.json`’a yeni bir bağımlılık yazıyor:

```ts
import { sanitizeHtml } from 'html-safe-sanitize'
```

CI yeşil. Onaylamadan önce **hangileri doğru adımdır**? Birden fazla seçebilirsin.

- **a)** Paketin registry’de var olduğunu, kastedilen paket olduğunu, bakımcılarını, indirme sayısını ve yaşını kontrol etmek.
- **b)** Onaylamak: yeşil CI bağımlılığın güvenli olduğunu kanıtlar.
- **c)** Zaten kullanılan, incelenmiş bir bağımlılığın ya da platform API’sinin bu işi görüp görmediğine bakmak.
- **d)** Bilinen XSS girdileriyle, temizleyicinin etkisizleştirmesi gereken bir test eklemek.
- **e)** AI asistanına paketin güvenli olup olmadığını sorup cevabını kabul etmek.

## İpuçları

1. Bir dil modeli, geçerli görünen ama var olmayan ne üretebilir?
2. Yeşil CI yeni bir bağımlılık hakkında gerçekte neyi kanıtlar?
3. Hangi seçenek bağımsız kanıta, hangisi öneriyi yapan kaynağa dayanıyor?

## Kısa cevap

Doğru olanlar a, c ve d. Model paket adı uydurabilir, saldırgan da o adı kaydedebilir. ==Yeşil CI paketin kurulduğunu gösterir, güvenilir olduğunu göstermez.==

## Cevap

### Doğru seçenekler

- **a)** Modelin sık uydurduğu paket adlarını saldırganların kaydetmesine **slopsquatting** denir. Registry sayfasına, kaynak repoya, bakımcılara, sürüm geçmişine ve kurulum script’ine bak.
- **c)** Her bağımlılık tedarik zinciri riski ve bakım yüküdür. HTML temizlemek için DOMPurify gibi bilinen bir kütüphane dururken yenisine gerek yok.
- **d)** Güvenlik kodunda tehdidi teste yaz:

```ts
const payloads = [
  '<img src=x onerror=alert(1)>',
  '<a href="javascript:alert(1)">x</a>',
  '<svg onload=alert(1)>',
]

test.each(payloads)('zararsız hale getirir: %s', (html) => {
  const out = sanitize(html)
  expect(out).not.toMatch(/onerror|onload|javascript:/i)
})
```

### Yanlış seçenekler

- **b)** CI yalnızca kurulumun ve var olan testlerin geçtiğini gösterir. Zararlı bir `postinstall`, tam da CI **çalışırken** kod çalıştırır.
- **e)** Öneriyi yapan modele sormak doğrulama değildir.

### Paketi kurmadan incele

```bash
npm view html-safe-sanitize name version time.created maintainers repository.url scripts
```

Bu komut paketi kurmaz, yalnız registry bilgisini okur. Sonuç 404 ise paket hiç yoktur.

### AI PR’ında nereye sert bakarsın?

==Makul görünen ama yanlış olanın en pahalı olduğu yere:== bağımlılıklar, kimlik doğrulama ve girdi işleme, veri migration’ları, eşzamanlılık, hata yolları. Diff’i hızlı ama fazla özgüvenli bir junior yazmış gibi oku.

## Aklında kalsın

- Model paket adı uydurabilir, o ad kötü niyetle alınmış olabilir.
- Registry, repo, bakımcı ve kurulum script’ini kontrol et.
- Önce elindeki incelenmiş bağımlılık.
- CI ve modelin kendisi doğrulama değildir.

## Tuzaklar

- CI’ı güvenlik incelemesi saymak.
- Modelden kendi önerisine kefil olmasını istemek.

## Devamı sorulabilir

- Bunu CI’da nasıl zorunlu kılarsın? (Lockfile incelemesi, izin listesi, script’leri kapalı kurulum, provenance kontrolü.)

## Kaynaklar

- [OWASP Top 10 for LLM Applications: Supply Chain](https://genai.owasp.org/llm-top-10/)
- [npm Docs: npm view](https://docs.npmjs.com/cli/commands/npm-view)
