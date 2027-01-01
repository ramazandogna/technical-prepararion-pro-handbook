---
id: net-tls13-handshake
baslik: TLS 1.3 el sıkışması nasıl çalışır? Tarayıcı doğru siteyle konuştuğunu nasıl bilir?
soru_en: What does TLS guarantee, how does the TLS 1.3 handshake work, and how does the browser know it is really talking to bank.example?
konu: ag
zorluk: zor
onem: sart
tur: kavram
dakika: 7
etiketler: ["tls","https","sertifika","guvenlik","mtls"]
kaynaklar: ["ios:net-tls13-handshake"]
ilgili: ["net-http-versions","net-troubleshooting-tools","net-what-happens-url"]
sahip: w5
---
## Soru

TLS hangi garantileri verir? TLS 1.3 el sıkışması nasıl ilerler? Tarayıcı gerçekten `bank.example` ile konuştuğunu nereden bilir?

## İpuçları

1. Üç garanti: kimse okuyamasın, kimse değiştiremesin, karşıdaki gerçekten o olsun.
2. TLS 1.3’te istemci anahtar payını daha ilk mesajda gönderir.
3. Sertifika herkese açıktır, kopyalanabilir. Sunucu sertifikanın sahibi olduğunu nasıl kanıtlar?
4. Zincir güvenilen bir köke ulaşmalı ve alan adı sertifikadaki adla eşleşmeli.

## Kısa cevap

TLS gizlilik, bütünlük ve sunucu kimliği sağlar. TLS 1.3’te iki taraf ilk mesajlarda geçici anahtar paylarını değişir ve tek gidiş dönüşte ortak anahtar üretir. ==Sunucu, sertifikasını gösterir ve özel anahtarıyla el sıkışmayı imzalayarak sahibi olduğunu kanıtlar.==

## Cevap

### El sıkışma

```text
İstemci                                   Sunucu
ClientHello
  anahtar payı, şifre listesi,
  SNI (alan adı), ALPN (h2...)   ------>
                                          ServerHello + anahtar payı
                                          {Sertifika}
                                          {CertificateVerify: imza}
                                 <------  {Finished}
{Finished} + ilk HTTP isteği     ------>

{ } içindekiler şifrelidir
```

1. İki taraf geçici anahtar paylarından aynı oturum anahtarını hesaplar (ECDHE). Anahtarın kendisi ağdan geçmez.
2. ServerHello’dan sonrası şifrelidir, sertifika dahil.
3. `CertificateVerify`, o ana kadarki el sıkışmanın sertifikanın özel anahtarıyla imzasıdır.
4. Sonraki veri hızlı simetrik şifrelemeyle gider, AES-GCM ya da ChaCha20-Poly1305.

==Sunucunun sertifika anahtarı veriyi şifrelemez, yalnızca kimliği kanıtlar.==

### TLS 1.2’ye göre fark

- İki yerine bir RTT.
- RSA ile anahtar taşıma, CBC ve SHA-1 gibi eski seçenekler yok.
- **Forward secrecy** zorunlu: anahtarlar geçicidir. Sunucunun özel anahtarı sonradan çalınsa da kaydedilmiş eski trafik çözülemez.
- **0-RTT:** Daha önce bağlanan istemci ilk pakette veri yollayabilir. Bu veri kopyalanıp yeniden gönderilebilir. Yalnızca tekrarı zararsız isteklerde kullan.

Tarayıcılar artık anahtar değişiminde klasik ve kuantum sonrası yöntemi birlikte kullanan karma gruplara geçiyor (`X25519MLKEM768`). Amaç, bugün kaydedilen trafiğin ileride çözülmesini önlemek.

### Kimlik kontrolü

Tarayıcı sırayla bakar:

1. Zincir güvenilen bir kök sertifikaya çıkıyor mu?
2. Her imza geçerli mi, süresi dolmuş mu?
3. Alan adı sertifikanın **SAN** listesinde var mı?
4. `CertificateVerify` imzası tutuyor mu?

Certificate Transparency kayıtları, adına habersiz sertifika üretilirse fark edilmesini sağlar.

Kilit simgesi “bu site dürüst” demek değildir. Yalnızca adresteki alan adıyla şifreli konuştuğunu söyler. Sahte `bank-example.com` da geçerli sertifika alabilir.

### İşletirken

- Yenilemeyi ACME ile otomatik yap. Sertifika ömürleri kısalıyor: genel sertifikalarda sınır Mart 2027’de 100 güne iniyor, Let’s Encrypt Şubat 2027’de 64 güne geçiyor. Sabit “60 günde bir yenile” işi bozulur, ömrün üçte ikisi dolunca yenile.
- **Tam zinciri** gönder. Ara sertifika eksikse tarayıcı çalışır, `curl` ve mobil uygulama hata verebilir.
- HSTS ile tarayıcının bir daha HTTP denememesini sağla.
- TLS çoğu zaman load balancer’da sonlanır. İç ağa güvenmiyorsan arkaya da TLS kullan. Servislerin birbirini sertifikayla tanımasına mTLS denir.

## Aklında kalsın

- Gizlilik, bütünlük, kimlik.
- TLS 1.3 tek RTT, geçici anahtar, forward secrecy.
- İmza, özel anahtarın sahibi olduğunu kanıtlar.
- 0-RTT verisi tekrar oynatılabilir.

## Tuzaklar

- “Veri sertifikanın açık anahtarıyla şifrelenir” demek.
- Ara sertifikayı unutmak.

## Devamı sorulabilir

- mTLS’i servisler arasında ne zaman kullanırsın?
- SNI şifrelenmezse ağdaki biri ne öğrenir?
