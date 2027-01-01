---
id: ip-testing-your-solution
baslik: “Bitti” demeden önce bu çözümü sesli test et: hangi hatayı bulursun?
soru_en: You wrote this to return the index of the first duplicate value, or -1. Before saying done, test it out loud. What do you find?
konu: mulakat-sureci
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["test","sinir-durumu","dry-run","typescript","set"]
kaynaklar: ["ios:ip-testing-your-solution"]
ilgili: ["ip-problem-solving-framework","ip-handling-mistakes","ai-debug-generated-retry"]
sahip: w7
---
## Soru

Bu fonksiyon **ilk tekrar eden değerin index’ini**, tekrar yoksa `-1` döndürmeli. “Bitti” demeden önce mülakattaymış gibi sesli test et. Ne bulursun?

```ts
function firstDuplicateIndex(nums: number[]): number {
  const seen = new Set<number>()
  for (let i = 1; i < nums.length; i++) {
    if (seen.has(nums[i])) return i
    seen.add(nums[i])
  }
  return -1
}
```

## İpuçları

1. Küçük bir girdiyi elle yürüt: `[3, 1, 3]`.
2. Her turda `seen` kümesinin içini yaz.
3. Hangi eleman kümeye hiç eklenmiyor?

## Kısa cevap

Döngü `i = 1`’den başladığı için `nums[0]` kümeye hiç girmez. `[3, 1, 3]` için `2` yerine `-1` döner, başlangıç `0` olmalı. ==Hatayı koda bakarak değil, küçük bir girdiyi yürüterek bulursun.==

## Cevap

### 1. Normal durumu yürüt

Girdi `[3, 1, 3]`, beklenen `2`:

| i | nums[i] | Önce seen | Sonuç |
| --- | --- | --- | --- |
| 1 | 1 | {} | 1 eklendi |
| 2 | 3 | {1} | 3 eklendi, tekrar bulunmadı |

Tablo, index 0’daki 3’ün hiç kaydedilmediğini gösterir.

### 2. Sınır durumları

- `[]` → `-1`, doğru.
- `[5]` → `-1`, doğru.
- `[2, 2]` → `1` olmalı, `-1` dönüyor. Aynı hata.

### 3. Düzelt ve yeniden test et

```ts
function firstDuplicateIndex(nums: number[]): number {
  const seen = new Set<number>()
  for (let i = 0; i < nums.length; i++) {
    if (seen.has(nums[i])) return i
    seen.add(nums[i])
  }
  return -1
}
// O(n) zaman, O(n) alan
```

`[3, 1, 3]` artık `2`, `[2, 2]` artık `1` döndürür. ==Düzeltmeden sonra düşen örneği mutlaka tekrar yürüt.==

### Sınır durumu listen

- Boş girdi, tek eleman.
- Hepsi aynı, zaten sıralı, ters sıralı.
- Sıfır ve negatif sayı.
- Çok büyük n.
- İlk ve son index (bir eksik, bir fazla hataları).

### Mülakatta nasıl söylersin?

```text
"Before I call it done, let me trace [3, 1, 3].
 At i = 1 the set is empty... so index 0 was never added.
 The loop should start at 0. Let me fix it and re-run the same input."
```

Kendi hatanı sakince bulmak olumlu sinyaldir. Mülakatçı hata bekler, onu nasıl bulduğunu puanlar.

## Aklında kalsın

- Somut bir girdiyi satır satır yürüt.
- Kısa bir sınır durumu listen olsun.
- Düzeltince aynı örneği tekrar dene.
- Karmaşıklığı söyleyerek bitir.

## Tuzaklar

- Yürütmeden “bana doğru görünüyor” demek.
- Yalnızca her şeyin yolunda gittiği örneği denemek.

## Devamı sorulabilir

- Bellek kısıtlı olsaydı bunu O(1) ek alanla yapabilir miydin, bedeli ne olurdu?
