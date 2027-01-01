---
id: be-arch-api-gateway
baslik: API Gateway, service discovery ve BFF hangi sorunu çözer?
soru_en: What do an API gateway and service discovery do, and what is a Backend for Frontend?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["api-gateway","service-discovery","bff","kubernetes","spring-cloud","nextjs"]
kaynaklar: ["sbe:be-arch-api-gateway"]
ilgili: ["be-arch-resilience","be-arch-load-balancer","be-ops-k8s","sd-rate-limiting"]
sahip: w6
---
## Soru

On mikroservisin var, hem web hem mobil client’ın var. API Gateway, service discovery ve BFF (Backend for Frontend) bu resimde ne iş yapar? Kubernetes’te Eureka gerekir mi?

## İpuçları

1. Her client on servisin adresini bilmek zorunda mı? JWT doğrulamasını on kez mi yazacaksın?
2. Container her açıldığında IP’si değişiyor. Sipariş servisi stok servisini nasıl bulur?
3. Mobil ekran üç alan istiyor, web yirmi. Aynı cevap ikisine de uygun mu?

## Kısa cevap

Gateway dış trafiğin tek giriş kapısıdır: yönlendirme, kimlik doğrulama, hız sınırı ve TLS orada çözülür. Service discovery, adresi değişen instance’ların birbirini bulmasını sağlar; BFF ise her client türüne özel ince bir birleştirme katmanıdır. ==Kubernetes’te discovery’yi Service ve DNS verir, Eureka’ya çoğunlukla gerek kalmaz.==

## Cevap

### Resim

```text
web    -> web BFF    ┐
                     ├-> API gateway -> sipariş -> stok
mobil  -> mobil BFF  ┘        |              (discovery ile bulur)
                        TLS, JWT, hız sınırı, log
```

BFF gateway’in önünde ya da arkasında durabilir, ekibin trafiği nasıl yönettiğine bağlıdır.

### API Gateway

Her serviste tekrarlanacak ortak işleri toplar: yönlendirme, token doğrulama, hız sınırı, CORS, istek kimliği ve log. Bazıları birkaç servisin cevabını birleştirir.

```yaml
spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: orders
              uri: http://orders:8080
              predicates: [ "Path=/api/orders/**" ]
              filters: [ "StripPrefix=1" ]
```

Kurallar:

- **İş mantığı koyma.** İndirim kuralı gateway’deyse her ekip onun dağıtımını bekler.
- En az iki instance çalıştır, yoksa tek hata noktası olur.
- Servis yine de yetki kontrolü yapsın. Gateway “kim olduğunu”, servis “bu siparişi görebilir mi”yi doğrular. ==İçeriden gelen isteğe körü körüne güvenme.==

### Service discovery

| | Client-side | Server-side |
|---|---|---|
| Nasıl | Servis, kayıt defterinden listeyi alır ve kendisi seçer | Sabit ada gider, seçimi altyapı yapar |
| Örnek | Eureka + Spring Cloud LoadBalancer | Kubernetes Service + DNS |
| Bedel | Her dile kütüphane | Platforma bağlılık |

Kubernetes’te `http://stock:8080` yazarsın. Service, hazır olan pod’lardan birine yönlendirir. Dış giriş için Gateway API ya da Ingress kullanılır. Ingress API’si donduruldu, yeni özellik Gateway API’ye geliyor. Yaygın kullanılan Ingress NGINX controller’ının bakımı da Mart 2026’da bitti.

VM tabanlı ortamda Eureka ya da Consul hâlâ anlamlıdır. Eureka’nın self-preservation modu, çok sayıda heartbeat birden kesilince kayıtları silmez: sorun büyük olasılıkla ağdadır, instance’larda değil.

### BFF

```ts
// Next.js route handler: mobil ana ekran için tek çağrı
export async function GET() {
  const [orders, profile] = await Promise.all([
    fetch(`${API}/orders?limit=3`, { headers: await auth() }),
    fetch(`${API}/me`, { headers: await auth() }),
  ])
  if (!profile.ok) return Response.json({ error: 'profile' }, { status: 502 })
  const { name } = await profile.json()
  return Response.json({
    name,
    lastOrders: orders.ok ? await orders.json() : [], // kısmi cevap
  })
}
```

Kazanç: client başına tek istek, yalnız gereken alanlar, token’ın tarayıcı yerine sunucuda kalması. BFF’i client’ı yazan ekip sahiplenmeli. İki BFF’te aynı kural tekrar ediyorsa o kural aşağıdaki servise aittir.

### Gerekli mi?

Tek backend’in varsa Nginx ya da load balancer yeter. Gateway, servis sayısı ve ortak ihtiyaç artınca değer üretir.

## Aklında kalsın

- Gateway: ortak iş, tek kapı, sıfır iş kuralı.
- Discovery: Kubernetes’te DNS, VM’de Eureka ya da Consul.
- BFF: client’a özel, ince.
- Yetki kontrolü serviste de kalır.

## Tuzaklar

- Gateway’i bütün ekiplerin beklediği bir darboğaza çevirmek.
- Kubernetes içinde alışkanlıktan Eureka kurmak.

## Devamı sorulabilir

- Gateway ile service mesh arasındaki fark ne?
- Birleştirilen üç çağrıdan biri yavaşsa ne dönersin?
