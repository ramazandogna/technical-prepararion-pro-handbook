---
id: be-int-multi-tenant-rls
baslik: Müşteri verilerini uygulamada mı, RLS ile mi, ayrı veritabanında mı ayırırsın?
soru_en: All customers share one Postgres database with a tenant_id column, and a bug leaked data between customers. App-level checks, row-level security or separate databases?
konu: veritabani
zorluk: zor
onem: iyi
tur: karsilastirma
dakika: 10
etiketler: ["multi-tenant","saas","row-level-security","postgresql","yetkilendirme"]
kaynaklar: ["ios:be-int-multi-tenant-rls"]
ilgili: ["db-connection-pooling","be-authn-authz-sessions-jwt","be-int-file-uploads-presigned"]
sahip: w5
---
## Soru

B2B SaaS ürününde bütün müşteriler tek PostgreSQL veritabanında, `tenant_id` kolonuyla duruyor. Geçen ay bir hata, bir müşteriye başka müşterinin projelerini gösterdi.

Ayrımı uygulamada mı, row-level security (RLS) ile mi, ayrı veritabanlarıyla mı sağlarsın?

## İpuçları

1. Sızıntı büyük olasılıkla bir sorguda `WHERE tenant_id = ...` unutulduğu için oldu. Hangi tasarım bunu zararsız hale getirir?
2. Havuzdan gelen bağlantıda PostgreSQL o anki müşteriyi nereden bilecek?
3. RLS açıkken bile kuralların uygulanmadığı roller var. Uygulaman hangi rolle bağlanıyor?

## Kısa cevap

İki katman kurarım: uygulama her sorguyu tenant’a göre filtreler, RLS de güvenlik ağı olur. ==Filtre unutulduğunda RLS başka müşterinin verisini değil, boş sonuç döner.== Ayrı şema ya da veritabanını yalnızca sert ayrım isteyen büyük müşteriler için kullanırım.

## Cevap

### 1. Uygulama katmanı

- Tenant id doğrulanmış oturumdan ya da token’dan gelir. İstek gövdesinden asla.
- Filtreyi tek yerde ekle: repository katmanı ya da Prisma client extension.
- Zayıf noktası ham SQL, rapor ve arka plan işleridir. Tek unutma sızıntıdır.

### 2. RLS

```sql
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;   -- tablo sahibine de uygula

CREATE POLICY tenant_isolation ON projects
  USING      (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
```

`USING` hangi satırların görüneceğini, `WITH CHECK` hangi satırların yazılabileceğini belirler.

```ts
await prisma.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`
  return tx.project.findMany()
})
```

Üçüncü parametre `true`, değeri yalnızca bu transaction için geçerli yapar. ==Oturum düzeyinde `SET` kullanırsan değer havuzdaki bağlantıda kalır ve sonraki müşterinin isteğine geçer.==

Değer hiç verilmediyse `current_setting(..., true)` NULL döner ve hiçbir satır eşleşmez. Aynı bağlantıda daha önce kullanıldıysa boş metin dönebilir, `nullif` bunu da NULL yapar.

### RLS’in atlandığı yerler

- Superuser ve `BYPASSRLS` rolü kuralları hiç görmez.
- Tablo sahibi de görmez, `FORCE` yoksa. Uygulama sahibi olmayan ayrı bir rolle bağlansın.
- View, varsayılan olarak sahibinin yetkisiyle çalışır. PostgreSQL 15 ve sonrasında `security_invoker = true` ver.
- Unique hatası, başka tenant’ta aynı değerin olduğunu belli edebilir. Unique kısıtına `tenant_id`’yi kat.

Performans için sık sorgularda index’i `tenant_id` ile başlat.

### 3. Ayırma seçenekleri

| Model | Ayrım | Bedeli |
|---|---|---|
| Ortak tablo ve RLS | İyi | Gürültülü müşteri herkesi etkileyebilir |
| Müşteri başına şema | Daha güçlü | Migration N kez çalışır |
| Müşteri başına veritabanı | En güçlü | Bağlantı, yedek ve izleme N kat |

Binlerce küçük müşteri için ortak tablo, birkaç büyük kurumsal müşteri için ayrı veritabanı uygundur. İkisi aynı üründe birlikte olabilir.

### Her durumda

- CI testi: A müşterisiyle giriş yap, B’nin kayıtlarını iste, 404 bekle.
- Cache anahtarına ve dosya yoluna tenant id ekle. Sızıntı veritabanı dışında da olur.
- Log ve trace’lere tenant id koy.
- Yönetici işleri için ayrı rol ve ayrı kayıt.

## Aklında kalsın

- Tenant id oturumdan gelir.
- RLS unutulan filtreyi zararsız yapar.
- Değer transaction’a bağlı olmalı.
- Uygulama superuser ya da sahip rolüyle bağlanmaz.

## Tuzaklar

- RLS’i açıp uygulamayı tablo sahibi rolüyle çalıştırmak.
- Cache anahtarında tenant id’yi unutmak.

## Devamı sorulabilir

- Canlı tabloya RLS’i kesinti olmadan nasıl eklersin?
- Bütün müşterileri kapsayan raporu nasıl güvenle çalıştırırsın?
