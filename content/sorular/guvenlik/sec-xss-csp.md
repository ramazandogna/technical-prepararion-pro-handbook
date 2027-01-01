---
id: sec-xss-csp
baslik: Kullanıcı yorumlarını biçimli gösterirken XSS’i nasıl önlersin?
soru_en: Explain the types of XSS, where React and Vue protect you and where they do not, and how a CSP limits the damage in a feature that renders formatted user comments.
konu: guvenlik
zorluk: orta
onem: sart
tur: tasarim
dakika: 7
etiketler: ["xss","csp","sanitization","react","vue"]
kaynaklar: ["ios:sec-xss-csp","sbe:fe-browser-security"]
ilgili: ["sec-csrf-samesite","be-sec-csrf-cors-xss","sec-sessions-vs-jwt","fe-web-storage"]
sahip: w3
---
## Soru

Kullanıcılar kalın yazı, link ve liste içeren yorumlar yazabiliyor. Bu yorumları güvenle göster. XSS türlerini, React ile Vue’nun nerede koruyup nerede korumadığını ve Content Security Policy’nin (CSP) görevini anlat.

```jsx
// Bu satır neden tehlikeli?
<div dangerouslySetInnerHTML={{ __html: comment.body }} />
```

## İpuçları

1. Saldırganın kodu nereden geliyor: veritabanından mı, istekten mi, tarayıcıdaki bir veriden mi?
2. React ve Vue metni escape eder. Hangi API’ler ve hangi attribute’lar bu korumayı atlar?
3. Biçimli metin için kullanıcıdan HTML almak şart mı? HTML’i nerede ve hangi listeyle temizlersin?
4. Zincir: Markdown, HTML’e çevir, izin listeli sanitizer, güvenli link şeması, ikinci hat olarak nonce’lu CSP.

## Kısa cevap

XSS, saldırganın script’inin senin origin’inde çalışmasıdır. Framework metni escape eder ama `dangerouslySetInnerHTML`, `v-html` ve `javascript:` linkleri bunu atlar. ==Markdown’ı HTML’e çevirip izin listeli bir sanitizer’dan geçiririm, CSP’yi ikinci savunma hattı olarak eklerim.==

## Cevap

### XSS ne kazandırır, türleri neler?

Script senin origin’inde çalıştığı için sayfadaki veriyi okuyabilir, kullanıcının cookie’siyle API’ni çağırabilir, yazılanları dinleyebilir.

- **Stored:** Kod veritabanına kaydedilir, yorumu açan herkeste çalışır. En geniş etkili türdür.
- **Reflected:** Kod istektedir (`?q=...`), sunucu cevaba olduğu gibi basar. Kurban hazırlanmış linke tıklar.
- **DOM-based:** Tarayıcıdaki kodun `location.hash` ya da `postMessage` verisini `innerHTML` gibi tehlikeli bir yere yazar. Sunucu hiç görmeyebilir.

### Framework nerede bırakır?

`{value}` ve `{{ value }}` metin olarak basılır, güvenlidir. Şunlar değildir:

- `dangerouslySetInnerHTML`, `v-html`, `innerHTML`, `insertAdjacentHTML`.
- Kullanıcıdan gelen URL. Vue `javascript:` şemasını engellemez. React 19 engeller, ama yine de şemayı kendin denetle.
- SSR’da HTML içine gömülen JSON. Veride `</script>` geçerse blok erken kapanır, `<` karakterini `\u003c` yap.
- `eval`, `new Function` ve üçüncü parti script’ler.

### Yorum özelliği

```ts
import DOMPurify from 'dompurify'
import { marked } from 'marked'

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') node.setAttribute('rel', 'noopener noreferrer nofollow')
})

export function renderComment(markdown: string): string {
  const html = marked.parse(markdown, { async: false })
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'a', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: ['href'],
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i,
  })
}
```

==İzin listesi kullan, yasak listesi değil.== Yasak listesi her yeni etiketi ve tuhaf yazımı bilmek zorundadır, izin listesi bilmediğini atar.

Ham Markdown’ı sakla, gösterirken temizle. Böylece kural değişince eski yorumlar da düzelir. API’yi başka istemciler de okuyorsa temizliği sunucuda da yap.

### CSP: ikinci hat

```text
Content-Security-Policy: default-src 'self';
  script-src 'nonce-R4nd0m' 'strict-dynamic';
  object-src 'none'; base-uri 'none'; frame-ancestors 'none'
```

- Tarayıcı yalnızca doğru nonce’u taşıyan script’i çalıştırır. Nonce her cevapta yeniden ve rastgele üretilir.
- `strict-dynamic` güvenilen script’in yüklediği script’lere de izin verir.
- Domain listesi yerine nonce tercih edilir. İzin verilen bir CDN’de saldırganın işine yarayan başka dosyalar da durabilir.
- Önce `Content-Security-Policy-Report-Only` ile yayınla, kırılanları gör, sonra zorunlu yap.

`HttpOnly` cookie token’ın çalınmasını önler ama XSS o sırada kullanıcı adına istek atabilir. ==CSP ve HttpOnly zararı azaltır, açığı kapatan şey doğru çıktı üretmektir.== Büyük uygulamalarda Trusted Types, `innerHTML` gibi yerlere düz string yazılmasını engeller.

## Aklında kalsın

- Girdiyi doğrula, çıktıyı bağlama göre encode et.
- Framework’ün koruması `v-html` ve benzerinde biter.
- Zengin metin = kısıtlı biçim + izin listeli sanitizer.
- CSP ikinci hattır, asıl çözüm değildir.

## Tuzaklar

- “React XSS’i tamamen engeller” demek.
- Regex ile kendi sanitizer’ını yazmak.
- “Girdiyi temizledim, bitti” demek. Aynı veri HTML’de, URL’de ve JSON’da farklı encode ister.

## Devamı sorulabilir

- Yorumlara YouTube videosu gömmeyi nasıl güvenle desteklersin?
- Trusted Types tam olarak neyi zorunlu kılar?
