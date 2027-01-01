---
id: be-arch-rest-grpc
baslik: Servisler arası iletişimde REST mi gRPC mi? Protobuf ne sağlar?
soru_en: Compare REST with gRPC and Protocol Buffers. Which would you pick for service-to-service communication?
konu: sistem-tasarimi
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 6
etiketler: ["grpc","rest","protobuf","http2","microservices"]
kaynaklar: ["sbe:be-arch-rest-grpc"]
ilgili: ["be-int-rest-graphql-trpc","net-http-versions","be-lang-serialization","be-arch-load-balancer"]
sahip: w6
---
## Soru

İki iç servis saniyede binlerce kez konuşuyor, ayrıca müşterilere açık bir API’n var. Hangisinde REST, hangisinde gRPC seçersin? Protobuf’ta bir alanı silerken neye dikkat edersin?

## İpuçları

1. API’yi tarayıcıdan ya da `curl` ile kim çağıracak?
2. JSON’da her kayıtta alan adları tekrar eder. Binary biçimde ad yerine ne gider?
3. Alan numarası 3’ü silip başka alana verirsen eski client ne okur?

## Kısa cevap

Dışa açık API’de REST ve JSON, yoğun iç trafikte gRPC seçerim. gRPC HTTP/2 üstünde binary Protobuf taşır, `.proto` dosyasından tipli client üretir ve streaming destekler. ==Protobuf’ta alan numarası sözleşmedir: değiştirilmez, silinen numara `reserved` yapılır.==

## Cevap

### Karşılaştırma

| | REST + JSON | gRPC + Protobuf |
|---|---|---|
| Biçim | Metin, okunur | Binary, küçük |
| Sözleşme | İsteğe bağlı (OpenAPI) | Zorunlu `.proto` |
| Client | Elle ya da üretilmiş | Birçok dile üretilir |
| Streaming | SSE, WebSocket ile | İstemci, sunucu ve iki yönlü |
| Tarayıcı | Doğrudan | gRPC-Web ve proxy gerekir |
| HTTP cache | Var | Pratikte yok |
| Hata ayıklama | `curl` | `grpcurl`, reflection |

### `.proto` sözleşmesi

```text
syntax = "proto3";
package stock.v1;

service StockService {
  rpc GetStock(GetStockRequest) returns (GetStockResponse);
  rpc WatchStock(GetStockRequest) returns (stream GetStockResponse);
}

message GetStockRequest {
  string sku = 1;
}

message GetStockResponse {
  reserved 3;               // eski "location" alanı
  reserved "location";
  string sku = 1;
  int32 available = 2;
  string warehouse_id = 4;  // yeni alan, yeni numara
}
```

Mesajda alan adı değil **numara** gider. Bu yüzden:

- Alan eklemek güvenlidir, eski client tanımadığını atlar.
- Adı değiştirmek binary biçimi bozmaz, ama üretilen kodu ve JSON eşlemesini bozar.
- Numarayı yeniden kullanmak eski client’a yanlış veriyi doğruymuş gibi okutur.
- proto3’te sayı alanı gelmediyse `0` okunur. “0 mı, yok mu?” ayrımı gerekiyorsa `optional` kullan.

### Üretimde iki ayrıntı

**Deadline.** Her çağrıya süre ver. gRPC kalan süreyi karşı tarafa iletir, sunucu kodu bunu alt çağrılara taşırsa zincirin sonundaki servis vazgeçilmiş bir iş için uğraşmaz.

**Yük dağıtımı.** ==gRPC tek HTTP/2 bağlantısını uzun süre kullanır, L4 load balancer bütün istekleri aynı pod’a yollar.== L7 proxy (Envoy), service mesh ya da client-side load balancing kullan. Yeni pod açtığın halde yük kaymıyorsa önce buna bak.

### Karar

- Dış API, webhook, basit CRUD: REST.
- Yoğun iç çağrı, çok dilli ekip, streaming: gRPC.
- Cevap beklemeyen iş: ikisi de değil, kuyruk ya da olay.

Kazancı ölçmeden varsayma. 5 KB’lık cevapta zamanın çoğu veritabanında geçiyorsa JSON’u değiştirmek kullanıcıya bir şey kazandırmaz.

## Aklında kalsın

- Dışarı REST, yoğun içeri gRPC.
- Numara sözleşmedir, `reserved` korur.
- Deadline her çağrıda.
- gRPC için L7 yük dağıtımı.

## Tuzaklar

- Tarayıcıdan gRPC’yi doğrudan çağırabileceğini sanmak.
- Küçük projede araç zinciri maliyetini hesaba katmamak.

## Devamı sorulabilir

- `.proto` dosyalarını servisler arasında nasıl paylaşır ve sürümlersin?
- Kırıcı değişikliği CI’da nasıl yakalarsın? (`buf breaking`)
