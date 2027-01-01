---
id: net-osi-tcpip
baslik: OSI ve TCP/IP katmanları pratikte ne işe yarar? Hangi ifadeler doğru?
soru_en: Which statements about network layers are correct, and how do the OSI and TCP/IP models help in practice?
konu: ag
zorluk: kolay
onem: iyi
tur: kavram
dakika: 3
etiketler: ["osi","tcp-ip","katmanlar"]
kaynaklar: ["ios:net-osi-tcpip"]
ilgili: ["net-tcp-vs-udp","net-proxies-load-balancers"]
sahip: w5
---
## Soru

Doğru olanları seç ve nedenini söyle.

- **a)** TCP ve UDP taşıma katmanı (L4) protokolleridir.
- **b)** IP bir veri bağlantı katmanı (L2) protokolüdür.
- **c)** L7 load balancer URL yoluna ya da header’a göre yönlendirebilir, L4 yalnızca IP ve portu görür.
- **d)** TLS tam olarak tek bir OSI katmanına oturur.

## İpuçları

1. Port numaraları bir katmanda, IP adresleri başka bir katmandadır.
2. MAC adresi hangi katmanda, IP adresi hangisinde?
3. TLS, TCP’nin üstünde ve HTTP’nin altında. Modelde tam karşılığı var mı?

## Kısa cevap

Doğru olanlar **a** ve **c**. IP ağ katmanındadır (L3), TLS ise taşıma ile uygulama arasında durur ve tek katmana oturmaz. ==Katmanlar ezber için değil, “sorun DNS’te mi, TCP’de mi, HTTP’de mi” diye daraltmak için işe yarar.==

## Cevap

### İki model

| TCP/IP | OSI karşılığı | Örnek | Adres |
|---|---|---|---|
| Uygulama | 5, 6, 7 | HTTP, DNS, SSH | URL, alan adı |
| Taşıma | 4 | TCP, UDP | Port |
| İnternet | 3 | IP, ICMP | IP adresi |
| Bağlantı | 1, 2 | Ethernet, Wi-Fi | MAC adresi |

İnternet TCP/IP modelini izler. OSI’nin numaraları ise ortak dil olarak kaldı: “L4”, “L7”.

### Şıklar

- **a doğru:** Port ile doğru sürece teslim ederler.
- **b yanlış:** IP, L3’tür. L2’de Ethernet ve Wi-Fi vardır.
- **c doğru:** L7 HTTP’yi okur, L4 yalnızca bağlantıyı iletir.
- **d yanlış:** TLS için L6 ya da “L4 ile L7 arası” denir. QUIC de UDP üstünde taşıma işi yapar. Model yaklaşıktır.

### İç içe zarflar

```text
[ Ethernet [ IP [ TCP [ TLS [ HTTP isteği ] ] ] ] ]
```

Her katman kendi header’ını ekler. Router IP zarfına bakar, içini bilmez. L7 proxy ise TLS’i açıp HTTP’yi okumak zorundadır.

### Hata ararken

| Soru | Katman | Araç |
|---|---|---|
| Alan adı çözülüyor mu? | Uygulama (DNS) | `dig` |
| Makineye ulaşılıyor mu? | L3 | `ping`, `traceroute` |
| Port açık mı? | L4 | `nc -vz host 443` |
| Sertifika geçerli mi? | TLS | `openssl s_client` |
| Yanıt doğru mu? | L7 | `curl -v` |

Güvenlikte de aynıdır: güvenlik grubu L3 ve L4 kuralı yazar, WAF L7’de isteğin içeriğine bakar.

## Aklında kalsın

- L3 IP, L4 port, L7 HTTP.
- L4 bağlantıyı, L7 isteği yönlendirir.
- TLS ve QUIC modele tam oturmaz.
- Hata ararken alttan ya da üstten katman katman ilerle.

## Tuzaklar

- Yedi katmanı sayıp hiçbirini gerçek bir soruna bağlayamamak.

## Devamı sorulabilir

- `ping` çalışıyor ama site açılmıyor. Hangi katmanlara bakarsın?
