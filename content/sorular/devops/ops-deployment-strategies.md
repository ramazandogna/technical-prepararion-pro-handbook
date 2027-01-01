---
id: ops-deployment-strategies
baslik: Rolling, blue-green ve canary: hangisini seçer, nasıl geri dönersin?
soru_en: Compare rolling, blue-green and canary deployments. How do you roll back with each, and how do database migrations fit in?
konu: devops
zorluk: zor
onem: sart
tur: karsilastirma
dakika: 8
etiketler: ["deployment","rollback","blue-green","canary","migration","feature-flag"]
kaynaklar: ["ios:ops-deployment-strategies","sbe:be-ops-deployment"]
ilgili: ["ops-health-checks","db-zero-downtime-migration","be-ops-k8s","ops-cicd-pipeline-design"]
sahip: w6
---
## Soru

Üç dağıtım stratejisini karşılaştır. Her birinde nasıl geri dönersin? Veritabanı migration’ını, geri dönüşü bozmayacak şekilde bu sürece nasıl oturtursun?

## İpuçları

1. Dağıtım sürerken eski ve yeni sürüm aynı anda çalışıyor olabilir.
2. Kodu geri almak kolay. Silinmiş bir kolonu geri almak kolay mı?
3. Kodun sunucuda olması ile kullanıcının özelliği görmesi aynı an olmak zorunda mı?
4. Canary’de “iyi gidiyor” kararını neye bakarak verirsin?

## Kısa cevap

Rolling instance’ları sırayla yeniler, blue-green trafiği tek hamlede yeni ortama çevirir, canary küçük bir trafik payıyla başlar. Geri dönüş blue-green’de anlık, rolling’de yeni bir dağıtım, canary’de payı sıfıra çekmektir. ==Kod geri döner, veri kolay dönmez; bu yüzden her migration önceki kodla da çalışmalıdır.==

## Cevap

### Üç strateji

```text
rolling      v1 v1 v1 v1  ->  v2 v1 v1 v1  ->  v2 v2 v1 v1  ->  v2 v2 v2 v2
blue-green   blue(v1) %100 | green(v2) %0   ->  tek anahtar  ->  blue %0 | green %100
canary       v1 %99 | v2 %1  ->  %10  ->  %50  ->  %100   her adımda metrik kontrolü
```

| | Artısı | Eksisi | Geri dönüş |
|---|---|---|---|
| Rolling | Az ek kapasite, Kubernetes varsayılanı | İki sürüm birlikte trafik alır | Yeniden dağıtım, dakikalar |
| Blue-green | Geçişten önce tam test, anlık dönüş | Geçiş süresince iki kat kapasite, veritabanı ortak | Trafiği geri çevir |
| Canary | En küçük etki alanı, gerçek trafikle sınama | Trafik bölme ve iyi metrik ister, yavaştır | Payı sıfıra çek |

Blue-green’de geçiş DNS ile yapılırsa TTL nedeniyle dönüş anlık olmaz. Load balancer’da çevirmek daha hızlıdır. Geçişte açık bağlantıların bitmesini de beklemek gerekir (connection draining).

Canary’de yeni sürümün hata oranını, gecikmesini ve iş metriğini aynı andaki eski sürümle karşılaştır. Trafiği çok az olan serviste yüzde 1’lik pay anlamlı sinyal üretmez.

### Feature flag: dağıtımı yayından ayır

Deploy, kodun sunucuya gitmesidir. Release, kullanıcının özelliği görmesidir. Flag ile kodu kapalı gönderir, sonra müşteri ya da yüzde bazında açarsın. Sorun çıkarsa flag’i kapatmak her rollback’ten hızlıdır.

### Migration: genişlet, taşı, daralt

`name` kolonunu `full_name` yapmak istiyorsun. Tek adımda `RENAME` eski sürümü anında bozar. Bunun yerine:

```sql
-- 1. Genişlet: eski kod bunu görmezden gelir
ALTER TABLE users ADD COLUMN full_name text;

-- 2. Yeni kod iki kolona da yazar. Eski satırları parça parça doldur:
UPDATE users SET full_name = name
WHERE full_name IS NULL AND id BETWEEN 1 AND 10000;

-- 3. Kod artık full_name okur.

-- 4. Daralt: eski kolonu hiçbir sürüm kullanmıyorken, SONRAKİ bir dağıtımda
ALTER TABLE users DROP COLUMN name;
```

Index eklerken PostgreSQL’de `CREATE INDEX CONCURRENTLY` kullan, yazmaları kilitlemez. Bu komut transaction bloğu içinde çalışmaz.

### Geri dönüş listesi

- Sürümlenmiş, değişmez image: önceki SHA’yı yeniden dağıt.
- Acil durumda down migration gerektirmeyen şema.
- Health check ya da hata oranı bozulunca otomatik dönüş.
- Yeni sürüm yeni biçimde veri yazdıysa geri dönmek yerine düzeltip ilerlemek (roll forward) daha güvenli olabilir.

## Aklında kalsın

- Rolling kademeli, blue-green anlık geçiş, canary ölçümlü geçiş.
- Blue-green veritabanını ikiye katlamaz.
- Flag, deploy ile release’i ayırır.
- Silme işlemi, onu kullanan kodla aynı sürümde yapılmaz.

## Tuzaklar

- Kolonu silen migration ile yeni kodu aynı dağıtıma koymak.
- Karşılaştıracak metriği olmayan canary. O yalnızca yavaş bir rolling’dir.

## Devamı sorulabilir

- 100 milyon satırlık tabloya `NOT NULL` kolonu nasıl eklersin?
- Ne zaman geri dönmek yerine ileri düzeltirsin?
