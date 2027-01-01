---
id: os-process-states-zombie
baslik: Zombie process nedir? kill -9 neden onu öldürmez?
soru_en: What is a zombie process, why can't kill -9 remove it, and why do containers often collect them?
konu: isletim-sistemi
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["linux","process","zombie","docker","pid1"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["os-process-vs-thread","os-linux-signals-permissions","os-load-average"]
sahip: w4
---
## Soru

`ps` çıktısında yüzlerce `<defunct>` process var, `kill -9` işe yaramıyor. Bunlar nedir, nereden gelir, nasıl temizlenir? R, S, D ve Z durumlarını da açıkla.

```text
  PID  PPID STAT CMD
    1     0 Ssl  node server.js
  214     1 Z    [chrome] <defunct>
  231     1 Z    [chrome] <defunct>
```

## İpuçları

1. Ölü bir process’i yeniden öldürebilir misin?
2. Process bitince çıkış kodunu kim okumalı?
3. Ebeveyni ölen process’i kim sahiplenir? Container’da o kim?

## Kısa cevap

Zombie, işi bitmiş ama ebeveyni çıkış kodunu okumamış process’tir. ==Zaten ölüdür, o yüzden sinyal işe yaramaz; çözüm ebeveynin `wait` çağırması ya da ebeveynin bitmesidir.== Container’da PID 1 bu işi yapmıyorsa zombie’ler birikir, `--init` bunu çözer.

## Cevap

### Doğum ve ölüm

1. `fork` process’in kopyasını oluşturur.
2. `exec` kopyada yeni programı başlatır.
3. Program biter, kernel çıkış kodunu saklar. Durum **Z**.
4. Ebeveyn `wait` ile kodu okur, kayıt silinir.

Dördüncü adım atlanırsa zombie kalır. Bellek ve CPU tüketmez ama bir PID tutar. PID’ler biterse yeni process açılamaz.

### Durumlar

| Harf | Anlamı |
|---|---|
| R | Çalışıyor ya da CPU sırası bekliyor |
| S | Bir olayı bekliyor, sinyal alabilir |
| D | Kesilemeyen bekleme, çoğunlukla disk ya da ağ dosya sistemi |
| T | Durdurulmuş |
| Z | Bitmiş, kaydı okunmamış |

**D** durumundaki process de `kill -9`’a hemen cevap vermez: sinyal, bekleme bitince işlenir. Uzun süre D’de kalan process depolama sorununa işaret eder.

### Orphan

Ebeveyni ölen process’e orphan denir. Onu normalde PID 1 (systemd) sahiplenir ve bitince kaydını okur, sorun çıkmaz.

### Container’da neden birikir?

Container’da PID 1 senin uygulamandır. Puppeteer Chrome’u başlatır, Chrome alt process’ler açar. Chrome aniden ölürse torunları Node’a devredilir. Node kendi başlattığı çocukları takip eder ama devraldıklarını okumaz.

```bash
docker run --init my-scraper        # PID 1 = tini, zombie’leri toplar
```

```yaml
services:
  scraper:
    image: my-scraper
    init: true
```

Kodda da tarayıcıyı her durumda kapat:

```js
const browser = await puppeteer.launch()
try { await run(browser) } finally { await browser.close() }
```

### Bulma

```bash
ps -eo pid,ppid,stat,cmd | awk '$3 ~ /^Z/'   # PPID sorumlu ebeveyndir
```

Var olan zombie’lerden kurtulmak için ebeveyni düzgünce yeniden başlat.

## Aklında kalsın

- Zombie ölüdür, yalnız kaydı durur.
- Sorumlu PPID’dir.
- Container’da `init: true`.
- D durumu I/O bekler.

## Tuzaklar

- Zombie ile orphan’ı karıştırmak. Orphan çalışıyordur, zombie bitmiştir.

## Devamı sorulabilir

- `fork` sonrasında bellek gerçekten kopyalanır mı?
- PID 1’in sinyal davranışı neden farklıdır?
