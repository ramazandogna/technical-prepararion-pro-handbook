---
id: arch-binary-hex-conversion
baslik: Elle çevir: 0x2F ve 200. Ardından toBinary fonksiyonunu yaz
soru_en: Without a calculator, convert 0x2F to decimal and binary, and 200 to binary and hex. Then write toBinary(n) without toString(2).
konu: bilgisayar-mimarisi
zorluk: kolay
onem: sart
tur: kod
dakika: 8
etiketler: ["binary","hexadecimal","bitwise","typescript"]
kaynaklar: ["ios:arch-binary-hex-conversion"]
ilgili: ["arch-floating-point-output","cs-bit-manipulation","arch-memory-addressing"]
sahip: w4
---
## Soru

Hesap makinesi kullanmadan:

1. `0x2F` sayısını onluk ve ikilik yaz.
2. `200` sayısını ikilik ve onaltılık yaz.
3. Bir byte kaç farklı değer tutar?
4. Negatif olmayan tam sayılar için `toBinary(n: number): string` yaz. `toString(2)` kullanma.

## İpuçları

1. Bir hex rakamı tam 4 bittir. Her rakamı ayrı çevir.
2. 200’ü ikinin kuvvetlerine böl: 128 + 64 + 8.
3. En sağdaki bit `n % 2`’dir. Sonra sayıyı ikiye böl.
4. `n = 0` verilirse döngün ne döndürür?

## Kısa cevap

`0x2F` = 47 = `0010 1111`, 200 = `1100 1000` = `0xC8`. Bir byte 256 değer tutar. ==Hex, ikilik yazının kısaltmasıdır: her hex rakamı 4 bite karşılık gelir.==

## Cevap

### Elle çevirme

```text
0x2F   2 = 0010, F = 1111      ikilik: 0010 1111
       2 × 16 + 15             onluk:  47

200    128 + 64 + 8            ikilik: 1100 1000
       1100 = C, 1000 = 8      hex:    0xC8
```

Bir byte 8 bittir, 2⁸ = 256 değer eder: işaretsiz 0 ile 255, işaretli −128 ile 127. İşaretli sayılar two’s complement ile tutulur: bitleri ters çevir, 1 ekle. 8 bitte −1 bu yüzden `1111 1111`’dir, 1 ile toplanınca taşma atılır ve 0 kalır.

Akılda tutulacak büyüklükler: 2¹⁰ yaklaşık bin, 2²⁰ yaklaşık bir milyon, 2³² yaklaşık 4,29 milyar (32 bit adresle 4 GiB).

### Kod

```ts
function toBinary(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new RangeError('non-negative safe integer expected')
  }
  if (n === 0) return '0'
  let out = ''
  while (n > 0) {
    out = (n % 2) + out     // en sağdaki bit
    n = Math.floor(n / 2)   // bir bit sağa kaydır
  }
  return out
}
// toBinary(200) → '11001000'
```

Döngü bit sayısı kadar döner, yani O(log n).

### Neden `>>` kullanmadım?

==JavaScript’te bitwise operatörler sayıyı önce 32 bit işaretli tam sayıya çevirir.== `n >>= 1` bu yüzden 2³¹ ve üstünde yanlış sonuç verir. Büyük sayıda bit işlemi gerekiyorsa `BigInt` kullan: `n & 1n`, `n >>= 1n`.

### Nerede karşına çıkar?

- Renk: `#FF8800`.
- Linux izni: `chmod 755` sekizliktir, her rakam 3 bit: `rwx r-x r-x`.
- Yetki bayrakları: `if (flags & CAN_EDIT)`.
- Alt ağ maskesi: `/24` = 24 tane 1 = `255.255.255.0`.
- UTF-8 byte’ları ve hex dump okumak.

## Aklında kalsın

- 1 hex rakamı = 4 bit, 2 hex rakamı = 1 byte.
- 1 byte = 256 değer.
- Kalanı al, ikiye böl, başa ekle.
- JS bitwise işlemleri 32 bit işaretlidir.

## Tuzaklar

- `n = 0` için boş string döndürmek.
- Kalanları başa değil sona eklemek. Sonuç ters çıkar.

## Devamı sorulabilir

- 32 bitlik bir sayıda kaç tane 1 olduğunu nasıl sayarsın?
- Aynı fonksiyonu her taban için nasıl genellersin?
