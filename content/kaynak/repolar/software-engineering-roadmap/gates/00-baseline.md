# Kapı 00 — Başlangıç ölçümü

> Durum: ☐ açık · Kanıt: [`evidence/BASELINE.md`](../evidence/BASELINE.md) · Faz: Kalibrasyon

## Amaç

Nereden başladığını yazıya dökmeden ilerleme ölçemezsin. Bu kapı bir hafta sonu işi.
Sonunda elinde bugünkü mimari şeman, ilk load test çıktın ve cevaplayamadığın
soruların listesi olacak. Üç ay sonra bu dosyaya geri dönüp farkı göreceksin.

## Neden bu kapı

Roadmap'lerin en yaygın ölüm sebebi ilerlemenin görünmez olmasıdır. İki ay çalışır,
"gerçekten bir şey değişti mi?" diye sorar, cevabı olmadığı için bırakırsın.
Sıfır noktası ölçülmüşse bu soru kendiliğinden cevaplanır.

İkinci sebep: yön. Cevaplayamadığın 10 soruyu yazmadan hangi kapıyı önce
açacağını bilemezsin. Bu liste roadmap'i senin roadmap'in yapan şey.

## Konu anlatımı

### Ana proje neden tek olmalı

Her kapı için ayrı oyuncak proje açarsan hiçbiri derinleşmez. Tek bir gerçek proje
seç ve tüm kapıları ona bağla: TypeScript kapısında onun tiplerini düzelt, Node
kapısında onun event loop'unu ölç, PostgreSQL kapısında onun query'lerini optimize et.

Böylece üç ay sonunda elinde 12 ayrı demo değil, gerçekten üretim seviyesine
çıkmış tek bir sistem olur. Mülakatta ekran paylaşıp üzerinde konuşacağın şey odur.

Aday: **Scrape & Compare**. Kriterler:
- Gerçek bir iş yapıyor olmalı (CRUD demo değil).
- Asenkron/arka plan işi içermeli — kuyruk ve worker konuları oraya bağlanacak.
- Veritabanında anlamlı miktarda veri olabilmeli.
- Senin ilgini çekmeli; üç ay boyunca ona bakacaksın.

### "Sıfır noktası" nedir

Üç şeyin bugünkü hâli:

1. **Mimari** — kutular ve oklar. Süslü olmasın; bir kağıda çizip fotoğraflaman yeter.
2. **Performans** — sistem bugün ne kadar yükü hangi latency ile taşıyor.
3. **Bilgi** — bugün cevaplayamadığın sorular.

Üçü de ölçülebilir. Üçü de üç ay sonra tekrar ölçülecek.

### Load test'in temel kavramları

Baseline ölçümünde karşılaşacağın terimler:

- **throughput** — saniyede tamamlanan istek (RPS). "Ne kadar iş yapıyor?"
- **latency** — tek bir isteğin süresi. Ortalama latency yalan söyler; yüzdelik dilim kullan.
- **p50 / p95 / p99** — isteklerin sırasıyla %50, %95, %99'unun altında kaldığı süre.
  p99 önemlidir çünkü sayfada 20 istek varsa kullanıcıların çoğu en az bir p99 görür.
- **VU / concurrency** — aynı anda kaç sanal kullanıcı yük bindiriyor.
- **error rate** — başarısız isteklerin oranı. Throughput yüksek ama error rate %30 ise ölçüm çöptür.

En basit başlangıç:

```bash
npx autocannon -c 50 -d 30 http://localhost:3000/api/<en-sık-çağrılan-endpoint>
```

`-c 50` = 50 eşzamanlı bağlantı, `-d 30` = 30 saniye. Çıktıdaki latency tablosunu
ve `Req/Sec` satırını olduğu gibi kanıt dosyasına yapıştır.

Daha sonra senaryo yazmak istersen k6:

```js
// baseline.js
import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 50, duration: '30s' };

export default function () {
  const res = http.get('http://localhost:3000/api/items');
  check(res, { 'status 200': (r) => r.status === 200 });
}
```

```bash
k6 run baseline.js
```

Ölçüm yaparken: uygulamayı **production modunda** çalıştır (`NODE_ENV=production`,
build alınmış hâli). Development modunda ölçüm anlamsızdır.

### Cevaplayamadığın soruları yazma sanatı

Kötü soru: "Kafka'yı öğrenmeliyim."
İyi soru: "Bu scrape job'ı iki kez tetiklenirse veritabanında ne oluyor? Bilmiyorum."

Soru, senin sisteminde somut bir belirsizliğe işaret etmeli. Şablon:

> Sistemimde X olursa ne olur? Bilmiyorum çünkü hiç denemedim / ölçmedim.

Örnekler:
- Bu query neden 2 saniye sürüyor? EXPLAIN çıktısını okumayı bilmiyorum.
- Worker process ortasında ölürse job kayboluyor mu?
- Redis düşerse API tamamen mi duruyor, yavaşlıyor mu?
- Aynı anda 1000 istek gelirse hangi katman önce çöker?
- Container'ım ne kadar bellek kullanıyor? Bilmiyorum, hiç bakmadım.

## Görevler

- [ ] Mevcut projelerinden birini ana proje seç (Scrape & Compare öneri). Tüm çalışma buna bağlanacak.
- [ ] Repoda `docs/` klasörü ve boş bir `DECISIONS.md` aç.
- [ ] Bugün cevaplayamadığın 10 soruyu yaz: "bu query neden yavaş", "bu servis çökerse ne olur" gibi.
- [ ] Projeyi bugünkü haliyle bir kez load test et (k6 veya autocannon), sonucu kaydet. Bu senin sıfır noktan.
- [ ] Reddedildiğin/zorlandığın son 3 mülakatta hangi soruda tıkandığını not et.

## Deneyler

### Deney 1 — Mimari şeman

Ana projeni kağıda veya bir diyagram aracına çiz. Zorunlu olarak göster:
her process, her veri deposu, her dış servis, aralarındaki oklar ve
okların üzerinde protokol (HTTP / TCP / Redis protokolü).

Sonra kendine sor: bu kutulardan biri düşerse ne olur? Cevabını bilmediğin
her kutu, cevaplayamadığın sorular listesine bir satır ekler.

### Deney 2 — İlk load test

1. Projeyi production modunda ayağa kaldır.
2. En sık çağrılan endpoint'i seç.
3. `autocannon -c 10 -d 30` çalıştır, sonucu kaydet.
4. `-c 50` ile tekrarla. `-c 200` ile tekrarla.
5. Üç ölçümü tek tabloya yaz: concurrency / RPS / p50 / p95 / p99 / error rate.

Aradığın şey: RPS'in artmayı bıraktığı nokta. Orası bugünkü tavanın.
Latency'nin patladığı yer de aynı noktadır — ikisi birlikte hareket eder.

### Deney 3 — Sistem kaynak fotoğrafı

Load test devam ederken ayrı bir terminalde:

```bash
docker stats            # container CPU ve bellek
```

Yük altında CPU mu doluyor, bellek mi, ikisi de değil mi? "İkisi de değil"
cevabı en ilginç olanıdır — o zaman darboğaz I/O beklemesindedir ve bunu
Kapı 02 ile Kapı 06'da çözeceksin.

## Kanıt dosyası

`evidence/BASELINE.md` — içinde:

- Seçilen ana proje ve neden o.
- Bugünkü mimari şeman (görsel veya ASCII).
- Load test tablosu: concurrency / RPS / p50 / p95 / p99 / error rate.
- Yük altındaki CPU ve bellek gözlemi.
- Cevaplayamadığın 10 soru — her biri hangi kapıya ait, yanına yaz.
- Son 3 mülakatta tıkandığın sorular.

Bu dosyanın sonuna bir not düş: *"Bu dosyayı Kapı 10 bittiğinde tekrar aç
ve aynı ölçümleri yap."*

## Kapıyı geçme ölçütü

Ana projen belli, sıfır noktası ölçülmüş ve yazılmış.

Somut kontrol: `evidence/BASELINE.md` commit'lenmiş ve içinde terminalden
kopyalanmış gerçek sayılar var.

## Kaynaklar

- [autocannon](https://github.com/mcollina/autocannon) — en hızlı başlangıç, tek komut.
- [k6 dokümantasyonu](https://grafana.com/docs/k6/latest/) — senaryo yazmak istediğinde.
- [Latency Numbers Every Programmer Should Know](https://gist.github.com/jboner/2841832) — büyüklük hissi kazandırır.
- [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/) — p99'un neden ortalamadan önemli olduğunun klasik makalesi.
- [Architecture Decision Records](https://adr.github.io/) — `DECISIONS.md` formatı için.
