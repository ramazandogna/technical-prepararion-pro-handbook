---
id: sec-ssrf
baslik: Kullanıcının verdiği URL’i sunucu çekiyorsa SSRF’i nasıl önlersin?
soru_en: Your product fetches user-submitted URLs on the server. What is SSRF, what can an attacker reach, and how do you defend against it properly?
konu: guvenlik
zorluk: zor
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["ssrf","dns","cloud","puppeteer"]
kaynaklar: ["ios:sec-ssrf"]
ilgili: ["sec-owasp-top10","net-dns-resolution","sd-accessibility-scanner-saas"]
sahip: w3
---
## Soru

Ürünün kullanıcıdan URL alıp sunucuda açıyor: link önizleme, webhook ya da headless browser taraması. SSRF nedir, saldırgan nereye ulaşır, nasıl savunursun? `localhost`’u engellemek neden yetmez?

## İpuçları

1. İstek senin ağının içinden çıkıyor. Dışarıdan görünmeyen neye ulaşabilir?
2. `localhost` metnini engelledin. Aynı adresi başka nasıl yazarsın? DNS’in döndürdüğü IP’yi kim denetliyor?
3. Dışarıdaki masum bir adres seni iç ağa yönlendirirse ne olur?
4. DNS’i kendin çöz, IP’yi denetle, o IP’ye bağlan, her yönlendirmede tekrarla, ağı da kapat.

## Kısa cevap

SSRF’te saldırgan, sunucuna kendi seçtiği adrese istek attırır ve iç servislere ya da bulut metadata adresine ulaşır. URL metnine bakmak yetmez. ==DNS’i çözüp IP’yi denetler ve tam o IP’ye bağlanırım, her yönlendirmede bunu tekrarlarım.== En güçlü katman, bu işi iç ağa çıkışı kapalı bir ortamda çalıştırmaktır.

## Cevap

### Saldırgan neye ulaşır?

- **Bulut metadata adresi** (`169.254.169.254`): geçici bulut kimlik bilgileri dönebilir.
- **İç servisler:** Parolasız Redis, Elasticsearch, yönetim panelleri, Kubernetes API.
- **Bilgi toplama:** Cevap dönmese bile süre ve hata farkından açık portlar anlaşılır (blind SSRF).

### Metin kontrolü neden yetmez?

- Aynı IP farklı yazılabilir: ondalık, onaltılık ya da IPv6 içine gömülü IPv4.
- Saldırganın kendi domain’i özel bir IP’ye çözülebilir.
- **DNS rebinding:** Kontrol anında dış IP, bağlantı anında iç IP döner.
- **Yönlendirme:** Dış adres 302 ile iç adrese gönderir.

### Savunma

1. Hedefler belliyse **izin listesi** kullan. En basit ve sağlam çözüm budur.
2. Yalnızca `http` ve `https`, yalnızca standart portlar.
3. DNS çözümünü bağlantı anında denetle, böylece araya ikinci bir çözüm giremez:

```ts
import dns from 'node:dns'
import { BlockList, isIP } from 'node:net'
import { Agent, fetch } from 'undici'

const blocked = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, bits, 'ipv4')

// Basit ve katı: yalnızca genel IPv4'e izin ver, IPv6'yı hiç kullanma
const isPublic = (ip: string) => isIP(ip) === 4 && !blocked.check(ip, 'ipv4')

const agent = new Agent({
  connect: {
    lookup(hostname, options, cb) {
      dns.lookup(hostname, { family: 4, all: true }, (err, addrs) => {
        if (err) return cb(err, [] as never, 4)
        if (!addrs.length || !addrs.every((a) => isPublic(a.address)))
          return cb(new Error('yasak adres'), [] as never, 4)
        if (options.all) return cb(null, addrs as never, 4)
        cb(null, addrs[0].address, 4)
      })
    },
  },
})

export async function safeFetch(input: string, hops = 3): Promise<Response> {
  const url = new URL(input)
  if (!['http:', 'https:'].includes(url.protocol) || url.port) throw new Error('yasak URL')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host) && !isPublic(host)) throw new Error('yasak adres') // IP yazılırsa lookup çalışmaz

  const res = await fetch(url, { dispatcher: agent, redirect: 'manual', signal: AbortSignal.timeout(5000) })
  const next = res.headers.get('location')
  if (res.status >= 300 && res.status < 400 && next) {
    if (hops === 0) throw new Error('çok fazla yönlendirme')
    return safeFetch(new URL(next, url).href, hops - 1) // her adım yeniden denetlenir
  }
  return res as unknown as Response
}
```

Gerçek kullanımda cevap boyutuna da sınır koy.

4. **Ağ yalıtımı:** Çeken servisi ayrı bir ağda çalıştır, iç aralıklara ve metadata adresine çıkışı kapat. AWS’de IMDSv2’yi zorunlu kıl, servise bulut yetkisi verme. ==Kodda hata yapsan bile bu katman ayakta kalır.==

### Headless browser

Puppeteer ya da Playwright yönlendirmeyi izler, alt kaynak yükler, sayfadaki JavaScript’i çalıştırır. Yalnızca ilk URL’i denetlemek yetmez. İstek yakalama ile her isteği denetle, ama asıl sınırı ağda kur: çıkışı filtreleyen bir proxy ve kimlik bilgisi olmayan ayrı bir container.

## Aklında kalsın

- SSRF = senin ağından, saldırganın adresine istek.
- Metni değil IP’yi denetle, denetlediğin IP’ye bağlan.
- Her yönlendirme yeni bir URL’dir.
- Ağ yalıtımı en güçlü katmandır.

## Tuzaklar

- `localhost` ve `127.0.0.1` metinlerini engelleyip bitti saymak.
- Önce denetleyip sonra normal `fetch` çağırmak. DNS ikinci kez çözülür.

## Devamı sorulabilir

- Yüzlerce tarama worker’ı için çıkış ağını nasıl kurarsın?
- Webhook özelliğinde müşterinin kendi iç adresini istemesi normal mi?
