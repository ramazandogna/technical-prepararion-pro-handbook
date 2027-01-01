---
id: os-mutex-semaphore-deadlock
baslik: Mutex ile semaphore farkı nedir? Deadlock’un dört koşulu neler?
soru_en: What is the difference between a mutex and a semaphore? Implement an async semaphore, and name the four deadlock conditions.
konu: isletim-sistemi
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["mutex","semaphore","deadlock","typescript"]
kaynaklar: ["ios:os-mutex-semaphore-deadlock"]
ilgili: ["be-conc-problems","be-conc-sync-tools","js-promise-pool","db-locks-deadlocks"]
sahip: w4
---
## Soru

Aynı anda en fazla 5 Puppeteer sayfası açılsın. Bunu sağlayan bir async semaphore yaz. Mutex ile farkını anlat, sonra deadlock’un dört koşulunu ve her birini nasıl kıracağını söyle.

## İpuçları

1. Biri tek anahtar, diğeri sayılı izin.
2. Anahtarı alan geri verir. İzni ise başka biri de geri verebilir.
3. İzin yokken gelen çağrıyı bir kuyrukta beklet.
4. Dört koşulun hepsi gerekir. Birini bozmak yeter.

## Kısa cevap

Mutex’i aynı anda bir kişi tutar ve tutan bırakır, semaphore ise N izinli bir sayaçtır ve sahibi yoktur. ==Deadlock için mutual exclusion, hold and wait, no preemption ve circular wait aynı anda gerekir.== En pratik önlem, kilitleri sabit sırayla alıp döngüyü kırmaktır.

## Cevap

### Async semaphore

```ts
class Semaphore {
  private waiting: (() => void)[] = []
  constructor(private permits: number) {}

  private async acquire() {
    if (this.permits > 0) { this.permits--; return }
    await new Promise<void>((resolve) => this.waiting.push(resolve))
  }
  private release() {
    const next = this.waiting.shift()
    if (next) next()          // izni doğrudan sıradakine ver
    else this.permits++
  }
  async run<T>(task: () => Promise<T>): Promise<T> {
    await this.acquire()
    try { return await task() } finally { this.release() }
  }
}

const pages = new Semaphore(5)
const results = await Promise.all(urls.map((u) => pages.run(() => scrape(u))))
```

`run` metodu `release`’i unutmayı imkansız kılar.

### Fark

| | Mutex | Semaphore |
|---|---|---|
| Kaç kişi | 1 | N |
| Sahiplik | Kilitleyen bırakır | Yok |
| İş | Kritik bölgeyi korumak | Kaynağı sınırlamak, haber vermek |
| Örnek | Ortak listeye yazmak | Bağlantı havuzu, sayfa sınırı |

N = 1 olan semaphore mutex değildir. Sahibi olmadığı için yanlış thread bırakabilir ve işletim sistemi priority inheritance uygulayamaz.

### Dört koşul (Coffman)

| Koşul | Nasıl kırılır |
|---|---|
| Mutual exclusion: kaynak paylaşılamaz | Immutable veri, mesajlaşma |
| Hold and wait: tutarken başkasını bekler | Hepsini birden al ya da hiç alma |
| No preemption: zorla alınamaz | Timeout, alamazsan bırak |
| Circular wait: bekleme döngüsü | **Sabit kilit sırası** |

Veritabanları önlemek yerine **tespit eder**: döngüyü bulur ve bir transaction’ı iptal eder. Uygulaman bu hatayı yakalayıp yeniden denemelidir.

İlerleme olmayan iki durum daha: **livelock** (herkes sürekli yol verir, kimse geçemez) ve **starvation** (birine hiç sıra gelmez).

### Kilidi ne kadar tutarsın?

==Kilit içinde I/O yapma.== 50 ms süren bir HTTP çağrısını kilit içinde yaparsan o bölge saniyede en fazla 20 kez geçilir, kaç çekirdeğin olduğu fark etmez.

## Aklında kalsın

- Mutex sahip ister, semaphore sayar.
- Dört koşul birlikte gerekir.
- Sabit sıra döngüyü kırar.
- Kilidi kısa tut.

## Tuzaklar

- “İkili semaphore ile mutex aynı şeydir” demek.

## Devamı sorulabilir

- Priority inversion nedir?
- Bu semaphore üç instance’ta çalışırsa toplam sınır ne olur?
