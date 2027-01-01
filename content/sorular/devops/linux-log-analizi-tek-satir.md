---
id: linux-log-analizi-tek-satir
baslik: Nginx log’undan en yavaş 10 isteği tek satırda çıkar
soru_en: Write a one-liner that finds the 10 slowest requests in an access log. Then group errors by minute and find the slowest endpoint on average.
konu: devops
zorluk: orta
onem: iyi
tur: kod
dakika: 6
etiketler: ["linux","awk","grep","logs","nginx","bash"]
kaynaklar: ["repo:software-engineering-roadmap/gates/03-linux.md"]
ilgili: ["be-ops-linux","ops-linux-incident-ssh","ops-logs-metrics-traces"]
sahip: w6
---
## Soru

Access log’un son alanı isteğin saniye cinsinden süresi (`$request_time`). Yalnız `awk`, `sort` ve benzeri araçlarla:

1. En yavaş 10 isteği bul.
2. 5xx hatalarını dakikaya göre say.
3. Hangi **uç nokta** ortalamada en yavaş? `/orders/42` ile `/orders/43` aynı sayılmalı.

```text
203.0.113.7 - - [01/Jan/2027:10:00:01 +0000] "GET /api/orders/42 HTTP/1.1" 200 512 0.034
203.0.113.9 - - [01/Jan/2027:10:00:02 +0000] "GET /api/reports?year=2026 HTTP/1.1" 200 90211 4.812
203.0.113.7 - - [01/Jan/2027:10:00:02 +0000] "POST /api/orders HTTP/1.1" 502 157 30.001
```

## İpuçları

1. `awk` satırı boşluklardan böler. `$7` hangi alan, son alan nasıl yazılır?
2. Sayısal ve ters sıralama için `sort`’a hangi iki seçenek verilir?
3. “Say ve grupla” işinin klasik üçlüsü: `sort | uniq -c | sort -rn`.
4. Ortalama için `awk` dizisinde toplamı ve sayıyı biriktir, `END` içinde böl.

## Kısa cevap

`awk '{print $NF, $6, $7}' access.log | sort -rn | head -10` en yavaşları verir. Gruplama için anahtarı `awk` ile çıkarır, `sort | uniq -c` ile sayarım. ==Log analizi üç adımdır: alanı seç, grupla, sırala.==

## Cevap

### Alanlar

```text
$1 IP   $4 [tarih:saat   $6 "GET   $7 path   $9 status   $10 boyut   $NF süre
```

Nginx’in varsayılan `combined` biçiminde süre yoktur, eklemek gerekir:

```text
log_format timed '$remote_addr - $remote_user [$time_local] "$request" '
                 '$status $body_bytes_sent $request_time';
access_log /var/log/nginx/access.log timed;
```

### 1. En yavaş 10 istek

```bash
awk '{print $NF, $6, $7}' access.log | sort -rn | head -10
# 30.001 "POST /api/orders
# 4.812 "GET /api/reports?year=2026
```

`-n` sayısal, `-r` ters sıralar. `-n` olmazsa metin sıralaması `4.8`’i `30.0`’ın üstüne koyar.

### 2. Dakikaya göre 5xx

```bash
awk '$9 ~ /^5/ {split($4, t, ":"); print t[2] ":" t[3]}' access.log | sort | uniq -c
#    1 10:00
```

`uniq` yalnız **yan yana** tekrarları birleştirir, bu yüzden önce `sort` gerekir. Çıktı hatanın hangi dakikada başladığını gösterir, dağıtım saatiyle karşılaştır.

### 3. Uç nokta ortalaması

```bash
awk '{
  p = $7
  sub(/\?.*/, "", p)            # sorgu parametresini at
  gsub(/\/[0-9]+/, "/:id", p)   # sayısal id'leri birleştir
  n[p]++; t[p] += $NF
  if ($NF > m[p]) m[p] = $NF
} END {
  for (p in n) printf "%6d %8.3f %8.3f  %s\n", n[p], t[p] / n[p], m[p], p
}' access.log | sort -k2 -rn | head
#  adet      ort     maks  uç
```

Adet sütunu önemlidir: ==30 saniyelik tek istek, 2 saniyelik 10 bin istekten daha az can yakar.== Toplam süreye göre sıralamak (`t[p]`) sunucunun zamanını nereye harcadığını gösterir.

### p95

```bash
awk '{print $NF}' access.log | sort -n \
  | awk '{a[NR] = $1} END {i = int(NR * 0.95); if (i < NR * 0.95) i++; print a[i]}'
```

### Başka biçimler

```bash
zcat -f access.log* | awk ...                                 # sıkıştırılmış eski log'larla birlikte
sudo tail -F access.log | grep --line-buffered '" 50[0-9] '   # canlı izle
jq -r 'select(.ms > 1000) | [.ms, .route] | @tsv' app.log | sort -rn | head   # JSON log
```

JSON log’da alan ararken `grep` yerine `jq` kullan, alan sırası değişince bozulmaz.

### Ne zaman bırakırsın?

Birkaç sunucu ve birkaç GB’dan sonra merkezi log aracı gerekir. Bu komutlar yine değerlidir: araç kurulu olmayan ya da çökmüş bir sunucuda elinde olan budur.

## Aklında kalsın

- `$NF` son alan, `$9` status.
- `sort | uniq -c | sort -rn`.
- Id’leri ve sorguyu sadeleştirmeden gruplama.
- Ortalamanın yanına adet ve toplam koy.

## Tuzaklar

- `uniq -c` öncesinde `sort` unutmak.
- 20 GB log’u `cat` ile terminale dökmek. Önce `tail` ya da zaman aralığı ile daralt.

## Devamı sorulabilir

- Path’te UUID varsa düzenli ifadeyi nasıl değiştirirsin?
- `$request_time` ile `$upstream_response_time` farkı sana ne söyler?
