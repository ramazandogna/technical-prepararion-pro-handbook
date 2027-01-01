---
id: be-conc-problems
baslik: Bu para transferi neden kilitleniyor? Deadlock nasıl bulunur ve önlenir?
soru_en: This transfer method sometimes hangs forever. Why? Explain race condition, deadlock, livelock and starvation, and how you detect and prevent a deadlock.
konu: eszamanlilik
zorluk: orta
onem: sart
tur: hata-bul
dakika: 7
etiketler: ["java","deadlock","race-condition","livelock","starvation"]
kaynaklar: ["sbe:be-conc-problems"]
ilgili: ["os-mutex-semaphore-deadlock","be-conc-locks","db-locks-deadlocks","os-race-condition-js"]
sahip: w4
---
## Soru

Bu metot yük altında bazen sonsuza kadar takılıyor. Nedenini bul, düzelt. Sonra race condition, deadlock, livelock ve starvation’ı ayır.

```java
void transfer(Account a, Account b, BigDecimal amount) {
  synchronized (a) {
    synchronized (b) {
      a.debit(amount);
      b.credit(amount);
    }
  }
}
```

## İpuçları

1. Aynı anda `transfer(x, y)` ve `transfer(y, x)` çağrılsın. Her thread ilk olarak neyi kilitler?
2. Deadlock için döngüsel bekleme gerekir. Herkes kilitleri aynı sırayla alsa döngü oluşur mu?
3. Hesapların değişmeyen, sıralanabilir bir alanı var.
4. Takılan JVM’e hangi komutla bakarsın?

## Kısa cevap

Ters yönde iki transfer, iki hesabı farklı sırayla kilitler ve birbirini bekler. ==Kilitleri her zaman aynı sırayla, örneğin hesap id’sine göre alırsan döngü oluşamaz.== Teşhis için thread dump alırım: `jcmd <pid> Thread.print`.

## Cevap

### Nasıl kilitleniyor?

```text
T1: transfer(x, y)   x’i kilitler, y’yi bekler
T2: transfer(y, x)   y’yi kilitler, x’i bekler
```

### Düzeltme

```java
void transfer(Account a, Account b, BigDecimal amount) {
  if (a.id() == b.id()) throw new IllegalArgumentException("same account");
  Account first  = a.id() < b.id() ? a : b;
  Account second = first == a ? b : a;
  synchronized (first) {
    synchronized (second) {
      a.debit(amount);
      b.credit(amount);
    }
  }
}
```

Diğer önlemler:

- `tryLock(timeout)` ile al, alamazsan elindekini bırak ve rastgele kısa süre sonra dene.
- Kilit kapsamını küçült. **Kilit içinde HTTP ya da DB çağrısı yapma.**
- Mümkünse tek kilit ya da concurrent koleksiyon kullan.

### Dört sorun

| Sorun | Ne olur | Örnek |
|---|---|---|
| Race condition | Sonuç zamanlamaya bağlıdır | İki thread aynı bakiyeyi okuyup azaltır |
| Deadlock | Herkes birbirini bekler, CPU boştadır | Yukarıdaki kod |
| Livelock | Herkes çalışır, kimse ilerlemez | İki thread sürekli geri çekilip aynı anda yeniden dener |
| Starvation | Bir thread’e hiç sıra gelmez | Uzun tutulan kilit, adil olmayan sıralama |

Race condition’ı iki kalıptan tanırsın: **check-then-act** (`if (!map.containsKey(k)) map.put(k, v)`) ve **read-modify-write** (`count++`).

### Tespit

```bash
jcmd <pid> Thread.print     # ya da: jstack <pid>
```

Çıktıda `Found one Java-level deadlock` satırı ve hangi thread’in hangi kilidi beklediği yazar. Thread’lere anlamlı isim verdiysen sorun dakikalar içinde bulunur. Deadlock’ta CPU düşüktür, livelock’ta yüksektir.

### Veritabanında da olur

İki transaction aynı satırları ters sırayla güncellerse veritabanı döngüyü fark eder, birini kurban seçip geri alır. Orada da çözüm satırları sabit sırayla güncellemek ve hata alan transaction’ı yeniden denemektir.

Bu örnek tek JVM içindir. Gerçek bakiyeler veritabanındaysa kilit de orada olmalıdır.

## Aklında kalsın

- Sabit kilit sırası en pratik deadlock önlemidir.
- Kilidi kısa tut, içinde I/O yapma.
- Thread dump kimin kimi beklediğini gösterir.
- Livelock’ta CPU çalışır, deadlock’ta boş durur.

## Tuzaklar

- `synchronized` ekleyince her sorunun çözüldüğünü sanmak. Kilit sayısı arttıkça deadlock ihtimali de artar.

## Devamı sorulabilir

- Id’ler eşit olabilseydi sırayı nasıl sabitlerdin?
- Yeniden denemeye neden rastgele bekleme (jitter) eklenir?
