---
id: cs-monotonic-stack
baslik: Her gün için daha sıcak günü kaç gün bekleyeceğini nasıl bulursun?
soru_en: For each day, return how many days you must wait for a warmer temperature, or 0 if there is none.
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["stack","monotonic-stack","array"]
kaynaklar: ["ios:cs-monotonic-stack"]
ilgili: ["cs-warm-valid-parentheses","cs-sliding-window-longest-unique","be-dsa-queue-deque"]
sahip: w2
---
## Soru

Günlük sıcaklıklar veriliyor. `answer[i]`, i. günden sonra daha sıcak bir gün için kaç gün bekleneceğini göstersin. Yoksa 0.

`[73,74,75,71,69,72,76,73]` için `[1,1,4,2,1,1,0,0]`.

## İpuçları

1. Kaba kuvvet her günden ileri tarar. Hangi günlere tekrar tekrar bakıyor?
2. Cevabı henüz bulunmamış günleri bir kenarda tut. Bugünkü sıcaklık onlardan hangilerini çözer?
3. Bekleyenlerin sıcaklığı alttan üste azalır. Neden başka türlü olamaz?
4. Stack’te sıcaklık değil index tut. Bugün tepedekinden sıcaksa çıkar ve farkı yaz, sonra bugünü ekle.

## Kısa cevap

Daha sıcak gün bekleyen index’leri bir stack’te tutarım. Yeni gün tepedekinden sıcaksa onu çıkarır, index farkını yazarım. ==Her index stack’e bir kez girer ve en fazla bir kez çıkar, bu yüzden toplam O(n)’dir.==

## Cevap

### Desen: monotonic stack

Kaba kuvvet O(n²). Soru “sağdaki ilk daha büyük eleman” kalıbıdır ve bunun aracı sıralı kalan bir stack’tir.

```ts
function dailyTemperatures(temps: readonly number[]): number[] {
  const answer = new Array<number>(temps.length).fill(0)
  const waiting: number[] = [] // index'ler, sıcaklıkları alttan üste artmaz
  for (let i = 0; i < temps.length; i++) {
    while (waiting.length > 0 && temps[i] > temps[waiting[waiting.length - 1]]) {
      const j = waiting.pop()!
      answer[j] = i - j
    }
    waiting.push(i)
  }
  return answer
}
```

### Elle yürüt

```text
i  sıcaklık  çıkan              stack (sıcaklık)
0  73        -                  73
1  74        0 -> 1             74
2  75        1 -> 1             75
3  71        -                  75 71
4  69        -                  75 71 69
5  72        4 -> 1, 3 -> 2     75 72
6  76        5 -> 1, 2 -> 4     76
7  73        -                  76 73
```

Stack’te kalanlar 0 olarak kalır.

### İç içe döngü neden O(n²) değil?

`while` bir turda çok dönebilir ama toplam çıkarma sayısı toplam ekleme sayısını, yani n’i geçemez. Zaman O(n), bellek en kötü O(n).

### Ayrıntılar

- ==Değer değil index sakla, çünkü mesafe gerekiyor.== Değere index’ten ulaşırsın.
- “Daha sıcak” kesin büyük demekse `>` kullan. Eşitleri de sayacaksan `>=`.

### Aynı kalıp nerede?

Bir sonraki büyük eleman, histogramdaki en büyük dikdörtgen, hisse fiyatı aralığı, yağmur suyu tutma. Kayan pencerenin maksimumu da aynı fikri deque ile kullanır.

JavaScript’te `push` ve `pop` O(1)’dir. `shift` ise baştan sildiği için büyük dizide O(n) olabilir.

## Aklında kalsın

- “Sonraki büyük” kalıbı: monotonic stack.
- Stack çözülmemiş index’leri tutar.
- Ekleme ve çıkarma toplamı 2n.
- `>` ve `>=` seçimini bilerek yap.

## Tuzaklar

- Stack’e sıcaklığı koyup mesafeyi hesaplayamamak.
- `for` içindeki `while` yüzünden O(n²) demek.

## Devamı sorulabilir

- Dizi dairesel olsaydı ne değişirdi?
- Sağdan sola gidip aynı cevabı O(1) ek bellekle bulabilir misin?
