# Kapı 05 — İşletim sistemi ve eşzamanlılık

> Durum: ☐ açık · Kanıt: [`evidence/CONCURRENCY.md`](../evidence/CONCURRENCY.md) · Faz: Sistem neden böyle davranıyor

## Amaç

Concurrency'yi kütüphane seviyesinde değil, mekanizma seviyesinde anlamak.

## Neden bu kapı

Kapı 02'de Node'un event loop'unu ölçtün. Bu kapı o davranışın altındaki genel
mekanizmayı veriyor: neden thread pahalı, neden async I/O ucuz, neden paylaşılan
durum tehlikeli. Bu bilgi olmadan "worker sayısını 20 yapalım" gibi kararlar
tahmine dayanır.

## Konu anlatımı

<!-- Sıra bu kapıya geldiğinde doldurulacak. -->

İşlenecek başlıklar:

- **Process vs thread** — ayrı adres alanı vs paylaşılan adres alanı. İzolasyon ile
  maliyet arasındaki takas.
- **Scheduling ve context switching** — bir switch'in gerçek maliyeti (register kaydetme +
  TLB/cache soğuması). Neden 1000 thread 100 thread'den *yavaş* olabilir.
- **Virtual memory** — sanal adres → fiziksel adres, sayfa tablosu, page fault,
  her thread'in kendi stack'i (varsayılan ~8 MB sanal) ve bunun bellek muhasebesindeki anlamı.
- **Stack vs heap** — ömür, maliyet, kim temizler.
- **CPU cache ve false sharing** — aynı cache line'ı yazan iki thread neden birbirini yavaşlatır.
- **System call maliyeti** — kullanıcı/çekirdek geçişi neden ucuz değil.
- **Concurrency vs parallelism** — "aynı anda ilgilenmek" vs "aynı anda yapmak".
  Tek çekirdekte concurrency olur, parallelism olmaz.
- **Race condition** — sonucun zamanlamaya bağlı olması. `read-modify-write`'ın
  atomik olmadığı gerçeği.
- **Mutex / semaphore** — karşılıklı dışlama vs sayılı kaynak. Kilit tutma süresinin
  throughput'a etkisi.
- **Atomic operations** — kilit almadan güvenli değişim; ne zaman yeter, ne zaman yetmez.
- **Deadlock** — dört Coffman koşulu; en pratik çare: **tutarlı kilit sıralaması**.
- **Livelock ve starvation** — deadlock değil ama yine ilerleme yok.
- **Async I/O modeli** — bloklamayan I/O + event bildirimi; thread başına bağlantı
  modeliyle karşılaştırma (C10K problemi).

Deney dili seçimi: JS'te gerçek paylaşılan bellek için `SharedArrayBuffer` +
`Atomics` kullanılabilir (worker_threads ile). Daha net görmek istersen aynı
deneyleri Go veya Java ile yapmak öğretici olur — ama şart değil.

## Görevler

- [ ] Process vs thread, context switching, virtual memory, stack/heap, CPU cache, system call kavramlarını çalış.
- [ ] 1 / 10 / 100 / 1000 thread ile aynı işi çalıştır; CPU ve bellek davranışını karşılaştır.
- [ ] Bilerek bir race condition üret, sonra mutex ile çöz.
- [ ] Bilerek bir deadlock üret, teşhis et ve kilit sıralamasıyla çöz.
- [ ] Atomic operation ile kilidin farkını ölç.
- [ ] Concurrency ve parallelism farkını kendi deneyinle örnekle.
- [ ] CPU-bound ve I/O-bound iş için hangisinin doğru olduğuna dair karar tablosu yaz.

## Deneyler

<!-- Doldurulacak. Çekirdek fikirler: -->

1. **Thread ölçeklenme eğrisi** — aynı toplam işi 1/10/100/1000 worker'a böl.
   Her seviyede: toplam süre, RSS, context switch sayısı (`/usr/bin/time -v` →
   `Voluntary/Involuntary context switches`). Eğri nerede tepe yapıp düşüyor?
   Beklenen bulgu: optimum ≈ çekirdek sayısı; ötesinde switch maliyeti kazancı yiyor.
2. **Race condition** — `SharedArrayBuffer` üzerinde N worker, her biri aynı sayacı
   1 milyon kez artırsın. Beklenen sonuç N milyon; gerçek sonuç? Farkı kaydet.
3. **Aynı sayaç, `Atomics.add` ile** — sonuç doğru mu? Süre ne kadar arttı?
   Kilitsiz atomik işlemin bedeli budur.
4. **Mutex ile** — `Atomics.wait`/`notify` ile basit bir kilit yaz. Süreyi atomic
   versiyonla karşılaştır. Kilit her zaman daha pahalıdır; ne kadar?
5. **Deadlock** — iki kilit, iki worker, ters sırada alma. Sistem kilitlensin.
   Sonra ikisini de aynı sırada alarak çöz. Teşhis: hangi worker hangi kilitte bekliyor?
6. **Concurrency ≠ parallelism** — 4 I/O-bound görevi async olarak çalıştır
   (tek thread, süre ≈ en uzun görev). Sonra 4 CPU-bound görevi aynı şekilde
   çalıştır (süre ≈ toplam). Bu iki ölçüm, farkın en net ispatıdır.
7. **Kilit tutma süresi** — kritik bölgeyi bilerek uzat (kilidin içinde I/O yap).
   Throughput'a etkisi? Kural: kilidin içinde asla I/O yapma — bunu ölçerek öğren.

## Kanıt dosyası

`evidence/CONCURRENCY.md` — içinde:

- Thread sayısı → süre / RSS / context switch tablosu ve eğrinin yorumu.
- Race condition'ın **minimal tekrar üretilebilir** kodu ve yanlış çıkan sayı.
- Aynı problemin atomic ve mutex çözümleri, üç sürenin karşılaştırması.
- Deadlock'un minimal kodu, nasıl teşhis ettiğin, kilit sıralamasıyla çözümü.
- Concurrency vs parallelism deneyinin iki süresi.
- **Karar tablosu**: iş tipi → doğru mekanizma → gerekçe.

## Kapıyı geçme ölçütü

"Bu iş yükü için async I/O mu, thread mi, process mi?" sorusunu gerekçelendirerek
cevaplıyorsun.

## Kaynaklar

- [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/) — ücretsiz, bu kapının kitabı. *Concurrency* bölümü tek başına yeter.
- [The Little Book of Semaphores](https://greenteapress.com/wp/semaphores/) — race/deadlock problemleri alıştırma olarak.
- [C10K problem](http://www.kegel.com/c10k.html) — async I/O'nun neden doğduğunun tarihi.
- [MDN — `Atomics`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics), [`SharedArrayBuffer`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer)
- [Rob Pike — Concurrency is not Parallelism](https://www.youtube.com/watch?v=oV9rvDllKEg)
- [Herb Sutter — The Free Lunch Is Over](http://www.gotw.ca/publications/concurrency-ddj.htm)
