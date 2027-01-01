---
id: ai-prompt-caching
baslik: Prompt caching açık ama hiç cache hit yok. Bu istekte sorun ne?
soru_en: Prompt caching is enabled but the cache read count is always zero. Find what breaks the cache in this request and fix it.
konu: yapay-zeka
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["ai","prompt-caching","maliyet","latency","typescript"]
kaynaklar: []
ilgili: ["ai-cost-latency-rate-limits","ai-context-management","ai-observability"]
sahip: w7
---
## Soru

Uzun bir sistem prompt’un var ve sağlayıcının prompt caching özelliği açık. Yine de kullanım raporunda cache’ten okunan token hep **0**. Sorunları bul ve düzelt.

```ts
const system = `You are a support assistant for Acme.
Current time: ${new Date().toISOString()}
User: ${user.name} (${user.plan})
${LONG_POLICY_TEXT}`

const tools = Object.values(toolRegistry)
  .filter((t) => user.permissions.has(t.permission))
  .sort(() => Math.random() - 0.5) // "avoid position bias"

await llm.chat({ system, tools, messages: history })
```

## İpuçları

1. Cache neyi karşılaştırır: anlamı mı, baştan itibaren birebir aynı içeriği mi?
2. İlk farklı karakterden sonra gelen her şeye ne olur?
3. İstekte tool’lar, sistem prompt’u ve mesajlar hangi sırayla dizilir?
4. Değişeni sona taşı. Saat, kullanıcı ve tool sırası için ayrı ayrı çözüm düşün.

## Kısa cevap

Prompt caching, isteğin **baştan itibaren birebir aynı** kısmını yeniden kullanır. Burada saat ve kullanıcı adı en başta, tool sırası da her istekte rastgele. ==Sabit olanı başa, değişeni sona koyarsan uzun politika metni cache’ten okunur.==

## Cevap

### Cache nasıl çalışır?

Sağlayıcı, prompt’un başını işlediği ara durumu kısa süre saklar. Sonraki istek aynı başlangıçla gelirse o kısmı yeniden hesaplamaz: hem ilk token daha erken gelir hem giriş token’ı ucuzlar. Cevabın kendisi cache’lenmez, model her seferinde yeniden üretir.

Claude API’de sıra `tools`, `system`, `messages` şeklindedir. Bir katmandaki değişiklik o katmanı ve **sonrasını** geçersiz kılar.

### Üç hata

1. **Saat başta.** Milisaniyeye kadar yazılan zaman her istekte farklı, arkasındaki uzun metin hiç eşleşmez.
2. **Kullanıcı bilgisi başta.** Saati silsen bile her kullanıcı ayrı bir başlangıç üretir.
3. **Tool listesi oynak.** Rastgele sıra en baştaki katmanı bozar. Yetkiye göre süzmek de her yetki kümesi için ayrı bir önek (prefix, yani isteğin baştan aynı kalan kısmı) demektir.

### Düzeltilmiş hali

```ts
const system = `You are a support assistant for Acme.\n${LONG_POLICY_TEXT}` // hep aynı
const tools = ALL_SUPPORT_TOOLS // sabit sıra, yetki tool çalışırken kontrol edilir

const context = `<context>time: ${new Date().toISOString()}; plan: ${user.plan}</context>`
const messages = [...history, { role: 'user', content: `${context}\n${question}` }]

const res = await llm.chat({ system, tools, messages })
```

Kullanıcının asla görmemesi gereken tool’lar varsa rol başına birkaç **sabit** liste tut. Yetki kontrolü her durumda kodda kalır.

`context` eski mesajların içine geri yazılmamalı. Geçmişi değiştirirsen ondan sonrası yine eşleşmez.

### Bilmen gereken ayrıntılar

Rakamlar sağlayıcıya ve modele göre değişir, tasarlamadan önce belgeye bak. Ocak 2027 itibarıyla:

| | Claude API | OpenAI API (GPT-5.6 ve sonrası) |
| --- | --- | --- |
| Açma | `cache_control` ile | Otomatik, istersen açık işaret |
| Varsayılan süre | 5 dakika, istersen 1 saat | 30 dakika, istersen 12 saat |
| En kısa önek | Modele göre 512–4.096 token | 1.024 token |
| Yazma ücreti | Girişin 1,25 katı (1 saatlikte 2 kat) | Girişin 1,25 katı (12 saatlikte 2,5 kat) |
| Okuma ücreti | Girişin en çok 0,1 katı | Girişin en çok 0,1 katı |

Yazma normal girişten pahalıdır. ==Aynı önek süresi dolmadan tekrar gelmeyecekse cache para kaybettirir.==

### Nasıl izlersin?

Her istekte cache’ten okunan, cache’e yazılan ve normal giriş token’larını kaydet. Claude’da alanlar `cache_read_input_tokens` ve `cache_creation_input_tokens`, OpenAI’da `cached_tokens` adını taşır. Oran bir deploy’dan sonra düşerse prompt’un başına bir şey eklenmiştir.

## Aklında kalsın

- Cache önekle çalışır, anlamla değil.
- Sabit başa, değişken sona.
- Tool listesi de önekin parçasıdır, sırası sabit olmalı.
- Cache hit oranını metrik olarak izle.

## Tuzaklar

- Prompt caching’i, aynı cevabı saklayan uygulama cache’iyle karıştırmak.
- Çok kısa bir önekte hit beklemek.
- Aynı anda yüz istek atıp hepsinden hit ummak: cache ilk cevap başlayınca kullanılabilir olur.

## Devamı sorulabilir

- Uzun sohbetlerde geçmişi özetlemek cache’i nasıl etkiler?
- Her gece çalışan toplu bir işte cache’i nasıl planlarsın?

## Kaynaklar

- [Claude Docs: Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [OpenAI Docs: Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)
