---
id: be-lang-serialization
baslik: Serializable, transient ve serialVersionUID nedir? Neden önerilmez?
soru_en: What are Serializable, transient and serialVersionUID? Why is Java native serialization discouraged?
konu: java
zorluk: orta
onem: ek
tur: kavram
dakika: 4
etiketler: ["java","serialization","redis","guvenlik","json"]
kaynaklar: ["sbe:be-lang-serialization"]
ilgili: ["be-arch-rest-grpc","be-api-redis"]
sahip: w4
---
## Soru

Java’nın kendi serialization’ı nasıl çalışır? `password` alanı neden `transient` yapılır? Redis’e nesne yazarken neden JSON seçersin?

## İpuçları

1. `Serializable` içinde hiç metot yok. O halde ne işe yarar?
2. Sınıfa alan eklersen, dün yazılmış veri bugün okunur mu?
3. Byte dizisini nesneye çevirirken hangi sınıfların kodu çalışabilir? Veriyi saldırgan gönderirse?

## Kısa cevap

`Serializable`, nesnenin byte dizisine çevrilebileceğini işaretler, `transient` alanı dışarıda bırakır, `serialVersionUID` sınıfın sürümünü tutar. ==Güvenilmeyen veriyi native serialization ile okumak uzaktan kod çalıştırmaya yol açabilir.== Bu yüzden JSON ya da Protobuf tercih edilir.

## Cevap

### Nasıl çalışır?

```java
class Session implements Serializable {
  private static final long serialVersionUID = 1L;
  private String userId;
  private transient String password;     // yazılmaz, okununca null
}

try (var out = new ObjectOutputStream(new FileOutputStream("s.bin"))) {
  out.writeObject(session);
}
```

- **Marker interface:** metodu olmayan, yalnız işaret koyan interface.
- **`serialVersionUID`:** yazılan ile okunan sınıfın sürümü farklıysa `InvalidClassException`. Yazmazsan derleyiciye göre hesaplanır ve küçük bir değişiklikte bile bozulabilir.

### Neden önerilmez?

1. **Güvenlik:** okuma sırasında veride adı geçen sınıflar oluşturulur ve bazı metotları çalışır. Classpath’teki zararsız sınıflar zincirlenip saldırıya dönüşebilir, buna gadget chain denir. Kaçınılmazsa `ObjectInputFilter` ile izinli sınıfları sınırla.
2. **Kırılganlık:** biçim sınıfın iç yapısına bağlıdır.
3. **Kapalı biçim:** yalnız Java okur, insan okuyamaz.

### Redis örneği

Spring Data Redis’te `RedisTemplate` varsayılan olarak JDK serialization kullanır, resmi belge JSON gibi bir biçim önerir:

```java
@Bean
RedisTemplate<String, OrderDto> orderTemplate(RedisConnectionFactory cf) {
  var template = new RedisTemplate<String, OrderDto>();
  template.setConnectionFactory(cf);
  template.setKeySerializer(RedisSerializer.string());
  template.setValueSerializer(new JacksonJsonRedisSerializer<>(OrderDto.class));
  return template;
}
```

`JacksonJsonRedisSerializer`, Jackson 3 kullanan Spring Data Redis 4’ün adıdır. Boot 3 projelerinde karşılığı `Jackson2JsonRedisSerializer`’dır.

## Aklında kalsın

- `transient` alan yazılmaz.
- Dışarıdan gelen veriyi native olarak deserialize etme.
- Servisler arası JSON ya da Protobuf.

## Tuzaklar

- `transient`’ı şifreleme sanmak. Yalnızca alanı atlar.
- JPA’daki `@Transient` ile karıştırmak. O, alanın sütuna yazılmamasını sağlar.

## Devamı sorulabilir

- Record nasıl deserialize edilir? (Constructor’ı çağrılır, doğrulama çalışır.)
- JSON’da alan eklerken eski istemciyi nasıl kırmazsın?
