---
id: ops-dockerfile-multistage
baslik: Bu Dockerfile neden 1 GB’ı aşıyor, yavaş ve güvensiz? Nasıl düzeltirsin?
soru_en: This image is over 1 GB, every code change reinstalls all dependencies, and security flagged it. What is wrong, and how would you rewrite it?
konu: devops
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["docker","dockerfile","multi-stage","node","spring"]
kaynaklar: ["ios:ops-dockerfile-multistage","sbe:be-ops-dockerfile"]
ilgili: ["ops-containers-vs-vms","docker-stop-graceful-shutdown","ops-cicd-pipeline-design","ops-config-secrets"]
sahip: w6
---
## Soru

Bu image 1 GB’ın üstünde, her kod değişikliğinde bütün bağımlılıklar yeniden kuruluyor ve güvenlik ekibi uyarı verdi. Sorunları bul, dosyayı yeniden yaz. Aynı fikri bir Spring Boot servisine nasıl uygularsın?

```text
FROM node:26
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
ENV DATABASE_URL=postgres://admin:s3cret@db:5432/app
EXPOSE 3000
CMD npm start
```

## İpuçları

1. Docker katmanları sırayla cache’ler. Her commit’te değişen ilk satır hangisi?
2. Çalışan image’ın derleyiciye, dev bağımlılıklarına ve kaynak koda ihtiyacı var mı?
3. `ENV` ile yazılan parola image’ın içinde kalır mı?
4. Süreç hangi kullanıcıyla çalışıyor ve `docker stop` sinyali ona ulaşıyor mu?

## Kısa cevap

Bağımlılık dosyalarını koddan önce kopyala, derlemeyi ayrı bir aşamada yap ve son image’a yalnız çalışma zamanı dosyalarını al. ==Az değişen katman üstte, sık değişen altta durur.== Secret’ı image’dan çıkar, root olmayan kullanıcı ve exec biçimli `CMD` kullan.

## Cevap

### Altı sorun

1. **Cache bozuluyor.** `COPY . .` kurulumdan önce geliyor. Tek satır kod değişse bile sonraki tüm katmanlar yeniden çalışır.
2. **Şişkin image.** Tam `node` image’ı derleyici araçlarını taşır. Üstüne dev bağımlılıkları, testler ve kaynak kod ekleniyor.
3. **`npm install` tekrarlanabilir değil.** `npm ci` lockfile’daki sürümleri birebir kurar.
4. **Secret image’da.** `ENV` değeri `docker history` ve `docker inspect` ile okunur. Image’ı çekebilen herkes görür.
5. **Root kullanıcı.** Süreç ele geçirilirse saldırgan container içinde root olur.
6. **Shell biçimli `CMD npm start`.** Sinyal, shell ve npm gibi ara süreçlere gider. Node’un `SIGTERM` alıp düzgün kapanması garanti değildir.

### Düzeltilmiş hali (Node.js)

```text
# syntax=docker/dockerfile:1
FROM node:26-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
HEALTHCHECK CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
```

Yanına bir `.dockerignore` koy:

```text
node_modules
.git
.env*
dist
coverage
```

`.dockerignore` olmazsa host’taki `node_modules` ve `.env` dosyaları build’e girer.

### Neden daha iyi?

```text
kod değişti:
  eski:  COPY . .  ->  npm install  ->  build     hepsi baştan
  yeni:  package*.json  ->  npm ci                cache'ten gelir
                            COPY . .  ->  build   yalnız bunlar çalışır
```

- Son image’da yalnız production `node_modules` ve derlenmiş çıktı kalır.
- Secret çalışma anında verilir: ortam değişkeni ya da secret manager. Build sırasında gerekiyorsa `RUN --mount=type=secret` kullan. `ARG` da güvenli değildir, image geçmişinde görünür.
- Exec biçimi (`["node", ...]`) Node’u PID 1 yapar ve `SIGTERM` doğrudan ona gider. Zombie süreçleri toplamak için `docker run --init` ekleyebilirsin.
- Base image’ı belirli bir sürüme ya da digest’e sabitle, CI’da Trivy veya Docker Scout ile tara.

==Sonraki katmanda silinen dosya image’dan çıkmaz, yalnız görünmez olur.== Secret’ı `RUN rm` ile silmek bu yüzden işe yaramaz.

### Aynı fikir Spring Boot’ta

Spring Boot jar’ı katmanlara ayrılabilir. Bağımlılıklar ayrı katmana düşer, kod değişince yalnız küçük uygulama katmanı yeniden push edilir.

```text
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN ./mvnw -q dependency:go-offline
COPY src src
RUN ./mvnw -q package -DskipTests && cp target/*.jar application.jar
RUN java -Djarmode=tools -jar application.jar extract --layers --destination extracted

FROM eclipse-temurin:25-jre
RUN useradd -r app
WORKDIR /app
COPY --from=build /app/extracted/dependencies/ ./
COPY --from=build /app/extracted/spring-boot-loader/ ./
COPY --from=build /app/extracted/snapshot-dependencies/ ./
COPY --from=build /app/extracted/application/ ./
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "application.jar"]
```

- JDK yalnız build aşamasında, son image’da JRE var.
- `MaxRAMPercentage`, heap’i container’ın bellek sınırına göre ayarlar. Kalan pay thread stack’leri ve metaspace içindir.
- Dockerfile yazmak istemezsen `./mvnw spring-boot:build-image` (Buildpacks) ya da Jib kullan.

### Alpine kullanmalı mı?

Alpine glibc yerine musl kullanır. Native modüllerin (ör. `sharp`, `bcrypt`) musl derlemesi var mı, önce test et. Sorun çıkarsa `slim` ya da distroless seç.

## Aklında kalsın

- Önce lockfile, sonra kod.
- Multi-stage: derleme araçları son image’a girmez.
- Secret ne `ENV` ne `ARG` ile verilir.
- Root olmayan kullanıcı, exec biçimli `CMD`.
- Image’ı commit SHA ile etiketle, yalnız `latest` ile değil.

## Tuzaklar

- Sonraki katmanda dosya silince image küçülür sanmak.
- Test etmeden Alpine’a geçmek.

## Devamı sorulabilir

- CI’da her koşu temiz makinede başlıyorsa layer cache’i nasıl korursun?
- NestJS ya da Express’te `SIGTERM` gelince ne yaparsın?
