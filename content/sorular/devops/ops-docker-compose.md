---
id: ops-docker-compose
baslik: Compose’da API neden ECONNREFUSED alıyor, localhost neden çalışmıyor?
soru_en: In a Compose setup the API sometimes crashes with ECONNREFUSED to Postgres, and a teammate uses localhost:5432. Explain networking, volumes and startup order, and fix both problems.
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["docker-compose","postgresql","redis","healthcheck","volume"]
kaynaklar: ["ios:ops-docker-compose","sbe:be-ops-compose"]
ilgili: ["ops-containers-vs-vms","ops-health-checks","ops-config-secrets"]
sahip: w6
---
## Soru

`api`, `postgres` ve `redis` servislerinden oluşan bir Compose ortamında iki sorun var:

- API bazen açılışta PostgreSQL’e bağlanırken `ECONNREFUSED` alıp çöküyor.
- Bir ekip arkadaşının bağlantı adresi `localhost:5432` ve container içinde hiç çalışmıyor.

Compose’da ağ, volume ve başlangıç sırasının nasıl işlediğini anlat, ikisini de düzelt.

## İpuçları

1. Container’ın içinde `localhost` hangi makinedir?
2. `depends_on` container’ın başlamasını mı, veritabanının hazır olmasını mı bekler?
3. `docker compose down` dediğinde veritabanı dosyaları nerede kalır?
4. Üretimde Compose yoksa aynı sorunu uygulama nasıl karşılar?

## Kısa cevap

Container içinde `localhost` o container’ın kendisidir; diğer servislere adıyla, yani `postgres:5432` ile ulaşılır. ==`depends_on` tek başına hazır olmayı beklemez.== Veritabanına healthcheck, API’ye `condition: service_healthy` eklenir ve uygulama bağlantıyı yine de yeniden dener.

## Cevap

### Ağ

Compose proje için bir ağ kurar. Aynı ağdaki servisler birbirini **servis adıyla** bulur.

```text
host makine ── localhost:3000 ──> api ── postgres:5432 ──> postgres
                                   └──── redis:6379 ────> redis
```

`ports`, host’tan erişim içindir. Container’lar birbirine port açmadan ulaşır. Veritabanı portunu gereksiz yere açma. Gerekirse `127.0.0.1:5432:5432` yaz, çünkü Docker’ın açtığı port `ufw` gibi host güvenlik duvarı kurallarını atlayabilir.

### Düzeltilmiş dosya

```yaml
services:
  api:
    build: .
    env_file: .env
    environment:
      DATABASE_URL: postgres://app:app@postgres:5432/app
      REDIS_URL: redis://redis:6379
    depends_on:
      postgres: { condition: service_healthy }
      redis: { condition: service_started }
    ports: ["3000:3000"]

  postgres:
    image: postgres:18
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    volumes: ["pgdata:/var/lib/postgresql"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      retries: 10

  redis:
    image: redis:8

volumes:
  pgdata:
```

Spring Boot’ta adres `jdbc:postgresql://postgres:5432/app` olur. Spring Boot’un `spring-boot-docker-compose` modülü geliştirmede Compose dosyasını kendisi başlatıp bağlantıyı ayarlayabilir.

### PostgreSQL 18’de volume yolu değişti

Resmi image’da 17 ve öncesi için volume `/var/lib/postgresql/data` yoluna bağlanır. ==18’den itibaren doğru yol `/var/lib/postgresql`’dir.== Sürüm yükseltirken yalnız etiketi değiştirmek yetmez, veriyi `pg_upgrade` ya da dump ile taşımak gerekir.

### Uygulama da dayanıklı olmalı

Kubernetes’te ya da yönetilen veritabanında `depends_on` yoktur ve veritabanı uygulama çalışırken de yeniden başlayabilir. Açılışta bağlantıyı backoff ile dene:

```ts
async function connectWithRetry(tries = 8) {
  for (let i = 0; ; i++) {
    try {
      await pool.query('SELECT 1')
      return
    } catch (err) {
      if (i >= tries - 1) throw err
      await new Promise((r) => setTimeout(r, Math.min(5000, 200 * 2 ** i)))
    }
  }
}
```

### Volume türleri

| | Named volume | Bind mount |
|---|---|---|
| Yazım | `pgdata:/var/lib/postgresql` | `./src:/app/src` |
| Yöneten | Docker | Sen, host klasörü |
| Uygun iş | Veritabanı | Geliştirmede hot reload |

`docker compose down` named volume’u korur. ==`docker compose down -v` volume’u ve içindeki veriyi siler.==

### İşe yarayan diğerleri

- `compose.override.yaml`: yalnız geliştirmeye özel ayar.
- `profiles`: isteğe bağlı servis (ör. admin paneli).
- `restart: unless-stopped`: tek sunucuda çökünce yeniden başlatır.
- `docker compose config`: değişkenler yerleşmiş son hali gösterir.

## Aklında kalsın

- Servisler birbirini adıyla bulur.
- Hazır olmak için healthcheck ve `service_healthy`.
- Uygulama bağlantıyı yine de yeniden dener.
- `down -v` veriyi siler.

## Tuzaklar

- Her portu host’a açmak.
- PostgreSQL 17’de volume’u `/var/lib/postgresql` yoluna bağlamak. Veri isimsiz volume’a yazılır, container yenilenince kaybolmuş görünür.

## Devamı sorulabilir

- Compose üretim için ne zaman yeter, ne zaman yetmez?
