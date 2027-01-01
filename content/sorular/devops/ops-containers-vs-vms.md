---
id: ops-containers-vs-vms
baslik: Container nedir, sanal makineden ve image’dan farkı ne?
soru_en: What is a container, and how is it different from a virtual machine? What actually isolates a container on Linux?
konu: devops
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["docker","container","linux","namespace","cgroup"]
kaynaklar: ["ios:ops-containers-vs-vms","sbe:be-ops-docker"]
ilgili: ["ops-dockerfile-multistage","ops-docker-compose","container-oom-cpu-throttling","os-process-vs-thread"]
sahip: w6
---
## Soru

Üç şeyi sırayla anlat:

1. Image ile container arasındaki fark ne?
2. Container’ı Linux’ta ne izole eder, sanal makineden (VM) farkı ne?
3. Bu farkın güvenlik açısından sonucu ne?

## İpuçları

1. Container hangi çekirdeği (kernel) kullanır: kendisininkini mi, host’unkini mi?
2. Çekirdeğin iki özelliği işin çoğunu yapar. Biri sürecin neyi **gördüğünü**, diğeri ne kadar kaynak **kullandığını** sınırlar.
3. Image bir şablon, container onun çalışan hali. Çalışırken yazılan dosya nereye gider?
4. Çekirdek ortaksa, çekirdekteki bir açık ne anlama gelir?

## Kısa cevap

==Container, host çekirdeğini paylaşan izole bir Linux sürecidir.== VM ise hypervisor üstünde kendi çekirdeğiyle tam bir işletim sistemi çalıştırır. Bu yüzden container hafif ve hızlı başlar, VM’in izolasyonu daha güçlüdür.

## Cevap

### Image ve container

Image, uygulamayı ve bağımlılıklarını taşıyan salt okunur bir katman (layer) yığınıdır. Container bu yığının üstüne ince bir yazılabilir katman ekleyip süreci başlatır. Sınıf ile nesne ilişkisi gibi düşün: aynı image’dan on container açabilirsin.

```text
container A        container B
[yazılabilir]      [yazılabilir]     container silinince gider
--------- ortak image katmanları ---------
[uygulama kodu]
[npm paketleri]                      salt okunur
[node + debian slim]
```

Bunun iki sonucu var:

- Container silinince yazılabilir katman da silinir. Kalıcı veri **volume**’da durur.
- Bir container bir ana süreç çalıştırır. Log’lar dosyaya değil stdout ve stderr’e yazılır, toplama işini platform yapar.

### İzolasyonu çekirdek sağlar

- **Namespace** sürecin ne gördüğünü sınırlar: kendi PID ağacı, ağ arayüzü, mount tablosu, hostname’i, kullanıcıları.
- **cgroup** sürecin ne kullandığını sınırlar: CPU, bellek, disk I/O, süreç sayısı. Bellek sınırını aşan süreç OOM killer ile öldürülür.
- **Capability** düşürme, seccomp ve AppArmor/SELinux sürecin yapabileceği ayrıcalıklı işleri azaltır.

Bunu kendin görebilirsin. Container’daki süreç, Linux host’unda sıradan bir süreç olarak listelenir:

```bash
docker run -d --name web nginx
docker exec web cat /proc/1/comm     # container içinde PID 1: nginx
docker top web                       # aynı süreç, host'taki PID ile
```

### VM ile karşılaştırma

| | Container | VM |
|---|---|---|
| Çekirdek | Host ile ortak | Kendi çekirdeği |
| Başlama | Milisaniye ile saniye arası | Onlarca saniye ve üstü |
| Boyut | Genelde MB’lar | Genelde GB’lar |
| İzolasyon | Süreç düzeyinde, daha zayıf | Donanım sanallaştırma, daha güçlü |
| Uygun olduğu yer | Kendi servislerin | Farklı işletim sistemi, güvenilmeyen kod |

macOS ve Windows’ta Docker Desktop, container’ları küçük bir Linux VM’i içinde çalıştırır. Linux çekirdeği oradan gelir.

### Güvenlik sonucu

==Çekirdek paylaşıldığı için bir çekirdek açığı container’dan kaçış demektir.== Güvenmediğin kodu düz container’da çalıştırma, gVisor ya da Firecracker gibi ek bir sınır kullan. Kendi servislerinde:

- Root olmayan kullanıcıyla çalıştır, gereksiz capability’leri düşür.
- `--privileged` kullanma.
- Docker socket’ini (`/var/run/docker.sock`) uygulama container’ına bağlama. O socket’e erişen, host’ta root yetkisiyle container açabilir.

### Volume ve ağ

- **Named volume**: Docker yönetir, veritabanı verisi için uygundur.
- **Bind mount**: host’taki bir klasörü bağlar, geliştirmede hot reload için kullanılır.
- Ağ türleri: `bridge` (varsayılan), `host` (host’un ağını doğrudan kullanır), `none`. Kendi oluşturduğun bridge ağında container’lar birbirini adıyla bulur. Varsayılan `bridge` ağında bu isim çözümü yoktur.

## Aklında kalsın

- Container = izole süreç, VM = kendi çekirdeği olan makine.
- Namespace görünürlüğü, cgroup kaynağı sınırlar.
- Image salt okunur, kalıcı veri volume’da.
- Docker socket’i vermek host’ta root vermektir.

## Tuzaklar

- “Container hafif bir VM’dir” deyip ortak çekirdeği söylememek.
- Veritabanı dosyasını container’ın yazılabilir katmanında tutmak.

## Devamı sorulabilir

- Container bellek sınırını aşınca ne olur, bunu nasıl anlarsın?
- Container içinde PID 1 olmak neden özeldir?
