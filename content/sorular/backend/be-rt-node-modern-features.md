---
id: be-rt-node-modern-features
baslik: Node’un yerleşik özellikleri hangi paketleri kaldırmanı sağlar, sınırları ne?
soru_en: We are on a current Node LTS. Which built-in features let you remove dependencies from a TypeScript service, and where are their limits?
konu: backend
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["node","typescript","fetch","test-runner","tooling"]
kaynaklar: ["ios:be-rt-node-modern-features"]
ilgili: ["be-rt-bun-vs-node","be-event-loop-phases"]
sahip: w5
---
## Soru

Servisin güncel bir Node LTS sürümünde çalışıyor. TypeScript projesinden hangi bağımlılıkları yerleşik özelliklerle çıkarabilirsin? Her birinin sınırı ne?

## İpuçları

1. Tipik bir serviste HTTP istemcisi, test aracı, `nodemon`, `dotenv` ve `ts-node` bulunur.
2. Bunların her birinin bugün yerleşik bir karşılığı var. Hangileri?
3. En incesi TypeScript: Node `.ts` dosyasını çalıştırırken tipleri kontrol ediyor mu, yoksa siliyor mu?
4. `enum` ve decorator silinerek çalıştırılabilir mi? NestJS projesi için sonucu düşün.

## Kısa cevap

`fetch`, `node:test`, `--watch`, `--env-file` ve doğrudan `.ts` çalıştırma; `axios`, Jest, `nodemon`, `dotenv` ve `ts-node` ihtiyacını küçük servislerde kaldırır. ==Node tipleri kontrol etmez, yalnızca siler; bu yüzden CI’da `tsc --noEmit` kalır.== NestJS decorator kullandığı için hâlâ derleme ister.

## Cevap

### Hangi LTS?

Ocak 2027’de LTS olan sürümler 22, 24 ve 26. Node 27 ile yılda bir ana sürüm çıkacak. Üretimde yalnızca LTS sürüm kullan.

### Karşılıklar ve sınırlar

| Paket | Yerleşik karşılığı | Sınırı |
|---|---|---|
| `axios`, `node-fetch` | `fetch` | 4xx ve 5xx’te hata fırlatmaz, zaman aşımını sen verirsin |
| Jest | `node:test`, `node --test` | Ekosistemi daha küçük. Coverage hâlâ deneysel bayrakla açılır |
| `nodemon` | `node --watch` | Basit yeniden başlatma |
| `dotenv` | `node --env-file=.env` | Değerleri doğrulamaz |
| `ts-node`, `tsx` | `node app.ts` | Yalnızca silinebilir sözdizimi, tip kontrolü yok |
| `npm run` | `node --run build` | `pre` ve `post` script’lerini çalıştırmaz |

### fetch’i güvenli kullan

```ts
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(3000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res.json() as Promise<T>
}
```

### TypeScript’i doğrudan çalıştırmak

Node tip yazımlarını boşlukla değiştirir ve kalan JavaScript’i çalıştırır. Buna type stripping denir. 22.18’den beri varsayılan açık, 24.12’den beri kararlı.

Çalışmayanlar:

- `enum`, çalışan kod içeren `namespace`, constructor’da `private readonly x` kısaltması. Bunlar yeni kod üretmeyi gerektirir.
- Decorator’lar. ==NestJS bu yolla çalışmaz.==
- `tsconfig` içindeki `paths`. Node `tsconfig.json` okumaz, yerine `#` ile başlayan subpath import kullan.
- `node_modules` içindeki `.ts` dosyaları.
- Uzantısız import. `./user.ts` yazman gerekir.

`--experimental-transform-types` bayrağı eskiden `enum` desteği veriyordu, Node 26’da kaldırıldı. TypeScript’in `erasableSyntaxOnly` ayarı silinemeyen sözdizimini editörde gösterir:

```json
{
  "compilerOptions": {
    "noEmit": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "allowImportingTsExtensions": true
  }
}
```

### Ortam değişkenini doğrula

`--env-file` yalnızca yükler. Eksik değeri başlangıçta yakala:

```ts
import { z } from 'zod'

export const env = z
  .object({ DATABASE_URL: z.string().min(1), PORT: z.coerce.number().default(3000) })
  .parse(process.env)
```

### Öneri

Küçük servis ve kütüphanede yerleşikleri kullan, `tsc --noEmit`’i CI’da tut. NestJS’te derlemeye devam et. Çalışan büyük bir Jest paketini yalnızca bağımlılık azaltmak için taşımak çoğu zaman emeğine değmez.

Başka yararlı yerleşikler: global `WebSocket` istemcisi, `fs.glob`, `--permission` ile dosya ve süreç erişimini kısıtlama, CommonJS’ten senkron ES modüllerini `require()` ile yükleme.

## Aklında kalsın

- `fetch` HTTP hatasında fırlatmaz, `res.ok` bak.
- Type stripping tipleri siler, kontrol etmez.
- `enum` ve decorator çalışmaz.
- `--env-file` yükler, doğrulama sende.

## Tuzaklar

- “Node artık TypeScript’i kontrol ediyor” demek.
- Zaman aşımı vermeden `fetch` kullanmak.

## Devamı sorulabilir

- Mevcut Jest testlerini `node:test`’e taşır mıydın?
- CI’da hangi Node sürümlerini test edersin?
