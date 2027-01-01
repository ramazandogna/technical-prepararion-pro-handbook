---
id: lang-v8-pipeline
baslik: V8 bir fonksiyonu nasıl hızlandırır? JIT ve deoptimization nedir?
soru_en: What happens inside V8 between loading a JS file and running a hot function at near-native speed? What are JIT compilation and deoptimization?
konu: derleyiciler
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["v8","jit","node","performans"]
kaynaklar: ["ios:lang-v8-pipeline"]
ilgili: ["lang-hidden-classes-inline-caches","lang-compiler-vs-interpreter","be-jvm-jit-aot"]
sahip: w4
---
## Soru

V8’in bir JavaScript dosyasını yüklemesinden sık çalışan fonksiyonu makine koduna çevirmesine kadarki adımları anlat. Deoptimization ne zaman olur ve neden pahalıdır?

## İpuçları

1. Her şeyi baştan optimize etmek açılışı yavaşlatır. V8 bu yüzden kademeli çalışır.
2. Yorumlarken topladığı bilgi ne işe yarar? `add(a, b)` hep tam sayı aldıysa ne varsayar?
3. Varsayım bozulunca ne yapmak zorunda?

## Kısa cevap

V8 kodu bytecode’a çevirip yorumlar, bu sırada hangi tiplerin geldiğini kaydeder ve sık çalışan fonksiyonu bu bilgiyle derler. Çalışma anında derlemeye JIT denir. ==Deoptimization, tip varsayımı bozulunca optimize kodun atılıp bytecode’a dönülmesidir.==

## Cevap

### Kademeler

1. **Parse:** AST kurulur. Çağrılmayan fonksiyonlar yalnız hızlıca taranır, tam parse ilk çağrıda yapılır.
2. **Ignition:** bytecode üretir ve yorumlar. Açılış hızlıdır. Her işlemde gördüğü tipleri kaydeder.
3. **Sparkplug:** bytecode’u hızla, optimize etmeden makine koduna çevirir.
4. **Maglev:** kaydedilen tiplere bakarak orta düzeyde optimize eder, derlemesi hızlıdır.
5. **TurboFan:** en sıcak fonksiyonları ağır optimize eder: inlining, gereksiz kontrolleri ve nesne oluşturmayı kaldırma.

```text
soğuk kod ── Ignition ── Sparkplug ── Maglev ── TurboFan ── en sıcak kod
                ▲                                  │
                └────────── deoptimization ────────┘
```

### Varsayım ve deopt

```js
function add(a, b) { return a + b }

for (let i = 0; i < 1e6; i++) add(i, 1)  // hep küçük tam sayı, buna göre derlenir
add('5', 1)                              // varsayım bozuldu, deopt
```

Optimize kod `+` için düz tam sayı toplaması üretir ve başına ucuz bir kontrol koyar. String gelince kontrol tutmaz. V8 interpreter’ın durumunu yeniden kurar ve bytecode’dan devam eder. Fonksiyon sonra daha genel varsayımlarla yeniden derlenebilir. Sürekli derle ve geri al döngüsü gerçek bir maliyettir.

```bash
node --trace-opt --trace-deopt app.js
```

### Kod yazarken

- Sıcak fonksiyona hep aynı tipte argüman ver.
- Nesneleri aynı alanlarla, aynı sırada oluştur.
- Sıcak nesnede `delete` kullanma.

Önce profil çıkar. Çoğu web uygulamasında yavaşlık ağ, render ya da büyük listeden gelir, tip değişiminden değil.

### Benchmark tuzağı

İlk turlar interpreter’ı ölçer. ==Ölçmeden önce kodu ısıt, sonucu da kullan,== yoksa motor kullanılmayan hesabı tamamen silebilir.

## Aklında kalsın

- Önce yorumla, tipleri kaydet, sıcak kodu derle.
- Optimizasyon varsayıma dayanır, kontrol varsayımı korur.
- Varsayım bozulursa deopt olur.
- Isınmadan yapılan ölçüm yanıltır.

## Tuzaklar

- V8’in tüm dosyayı baştan makine koduna çevirdiğini söylemek.
- Sıcak olmayan kodu V8’e göre yazıp okunmaz hale getirmek.

## Devamı sorulabilir

- JVM’deki C1 ve C2, hangi V8 kademelerine benzer?
- Kısa ömürlü bir serverless fonksiyon JIT’ten ne kadar yararlanır?
