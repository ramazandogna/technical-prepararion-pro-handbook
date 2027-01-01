---
id: arch-memory-addressing
baslik: Endianness ve alignment nedir? Bu byte’lar hangi sırayla durur?
soru_en: What are memory addresses, alignment and endianness? What does this JavaScript print on a typical laptop?
konu: bilgisayar-mimarisi
zorluk: zor
onem: ek
tur: cikti
dakika: 6
etiketler: ["bellek","endianness","alignment","dataview","node"]
kaynaklar: ["ios:arch-memory-addressing"]
ilgili: ["arch-binary-hex-conversion","os-virtual-memory-paging"]
sahip: w4
---
## Soru

Yaygın bir dizüstü bilgisayarda çıktı ne olur? Endianness’i açıkla, sonra 32 ve 64 bit adres ile alignment’ı anlat.

```js
const buf = new ArrayBuffer(4)
new DataView(buf).setUint32(0, 0x12345678)
console.log([...new Uint8Array(buf)].map((b) => b.toString(16)))
console.log(new Uint32Array(buf)[0].toString(16))
```

## İpuçları

1. Bellek byte byte adreslenir. 4 byte’lık sayının hangi byte’ı önce gelir?
2. `DataView` bir sıra seçmeni ister, vermezsen big-endian kullanır.
3. `Uint32Array` ise donanımın sırasını kullanır. x86 ve ARM dizüstüler hangisi?

## Kısa cevap

İlk satır `['12', '34', '56', '78']`, ikincisi `78563412`. ==Endianness, çok byte’lı sayının byte sırasıdır.== `DataView` varsayılan olarak big-endian yazar, typed array ise donanımın sırasıyla, yani bu makinelerde little-endian okur.

## Cevap

### Byte sırası

`0x12345678` için:

```text
adres:          0    1    2    3
big-endian      12   34   56   78    en anlamlı byte önde
little-endian   78   56   34   12    en anlamsız byte önde
```

x86 ve yaygın ARM sistemler little-endian’dır. IP ve TCP header’ları big-endian’dır, buna network byte order denir.

### Nerede karşılaşırsın?

İkili dosya ve protokol okurken. PNG sayıları big-endian, WAV little-endian saklar.

```js
import { readFile } from 'node:fs/promises'

const png = await readFile('logo.png')
const width = png.readUInt32BE(16)    // PNG genişliği 16. byte’ta
const height = png.readUInt32BE(20)
```

==Sırayı adında söyleyen metodu kullan:== `readUInt32BE`, `readUInt32LE` ya da `DataView.getUint32(offset, true)`. Typed array’i dış veriye doğrudan uygulama.

### 32 ve 64 bit

Adres, byte’ın numarasıdır, pointer bu numarayı tutan değişkendir. 32 bit adres 2³² byte, yani 4 GiB’a ulaşır. 64 bit sistemlerde fiilen 48 ya da 57 bit sanal adres kullanılır. Büyük pointer daha çok yer kaplar, Chrome’daki V8 bu yüzden heap içinde 32 bitlik sıkıştırılmış pointer kullanır.

### Alignment

4 byte’lık değerin adresi 4’ün katıysa hizalıdır. CPU hizalı veriyi tek seferde okur. Derleyici hizayı sağlamak için struct’a boşluk koyar:

```text
{ u8, u64, u8 }   1 + 7 boşluk + 8 + 1 + 7 boşluk = 24 byte
{ u64, u8, u8 }   8 + 1 + 1 + 6 boşluk            = 16 byte
```

JavaScript’te kural görünür hale gelir: `new Float64Array(buf, 4)` `RangeError` verir, offset 8’in katı olmalıdır.

## Aklında kalsın

- Big-endian: büyük byte önce. Ağ böyle konuşur.
- Typed array donanımın, `DataView` senin seçtiğin sırayla çalışır.
- Alan sırası struct boyutunu değiştirir.

## Tuzaklar

- Yerelde çalışan typed array kodunu dosya biçimi için doğru sanmak.

## Devamı sorulabilir

- UTF-8’de endianness sorunu neden yoktur?
- WebSocket frame’inin uzunluk alanı hangi sıradadır?
