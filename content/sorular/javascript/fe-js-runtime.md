---
id: fe-js-runtime
baslik: JavaScript motoru kodu nasıl çalıştırır, call stack neden taşar?
soru_en: How does a JavaScript engine run code? Explain the call stack, the heap, and why the stack overflows.
konu: javascript
zorluk: kolay
onem: iyi
tur: kavram
dakika: 6
etiketler: ["v8","call-stack","heap","execution-context"]
kaynaklar: ["sbe:fe-js-runtime","sbe:fe-js-execution-context"]
ilgili: ["js-event-loop-order","js-closures-scope-hoisting","js-memory-gc-weak-collections"]
sahip: w2
---
## Soru

V8 gibi bir engine kodu nasıl çalıştırır? Call stack, heap ve execution context ne işe yarar? “Maximum call stack size exceeded” hatası neden çıkar ve tek thread’li olmak ne demektir?

## İpuçları

1. Kod doğrudan makine koduna mı çevrilir, yoksa arada bir adım var mı?
2. Bir fonksiyon çağrılınca engine onun değişkenlerini ve `this` değerini nerede tutar?
3. `setTimeout` dilin parçası mı, tarayıcının mı? Engine beklerken ne yapar?
4. Kendini durma koşulu olmadan çağıran bir fonksiyon stack’e ne yapar?

## Kısa cevap

Engine kodu ayrıştırır, bytecode’a çevirir ve sık çalışan kısımları makine koduna derler. Her çağrı call stack’e bir execution context ekler, nesneler heap’te durur. ==JavaScript kodu tek call stack üzerinde çalışır, beklemeyi tarayıcı ya da Node üstlenir.==

## Cevap

### Koddan çalışmaya

1. **Ayrıştırma:** kaynak kod bir sözdizimi ağacına çevrilir.
2. **Bytecode:** yorumlayıcı bunu hemen çalıştırır, açılış hızlı olur.
3. **JIT:** sık çalışan fonksiyonlar çalışma anında makine koduna derlenir. Varsayım bozulursa, örneğin hep sayı gelen parametreye string gelirse, engine daha yavaş koda geri döner.

Java biliyorsan benzetme hazır: JVM de sık çalışan kodu JIT ile derler.

### Execution context ve call stack

Program başında global context, her fonksiyon çağrısında yeni bir context oluşur. İçinde o çağrının değişkenleri, dış kapsama bağlantısı ve `this` değeri vardır. Çağrı başlayınca stack’e eklenir, bitince çıkar.

```js
function a() { b() }
function b() { c() }
function c() { console.log(new Error().stack) } // c, b, a sırasını gösterir
a()
```

Hata mesajındaki stack trace, o anda stack’te duran çağrıların listesidir.

### Stack neden taşar?

Stack’in boyutu sınırlıdır. Durma koşulu olmayan ya da çok derin recursion onu doldurur:

```js
const sumTo = (n) => (n === 0 ? 0 : n + sumTo(n - 1))

try {
  sumTo(1_000_000)
} catch (err) {
  console.log(err.name, err.message) // RangeError Maximum call stack size exceeded
}
```

Java’daki karşılığı `StackOverflowError`. Derin veride recursion yerine döngü ya da kendi dizini stack olarak kullan:

```js
function sumToLoop(n) {
  let total = 0
  for (let i = 1; i <= n; i++) total += i
  return total
}
```

### Tek thread ne demek?

==Aynı anda tek bir JavaScript fonksiyonu çalışır, o bitmeden diğeri başlamaz.== Zamanlayıcı, ağ ve dosya işlerini host ortam yapar: tarayıcıda Web API’leri, Node’da libuv ve işletim sistemi. İş bitince callback kuyruğa girer, event loop stack boşalınca onu çalıştırır.

Bu yüzden uzun süren senkron kod bütün sayfayı dondurur. Ağır hesap için Web Worker ya da Node’da worker thread kullanılır. Her worker’ın kendi stack’i, heap’i ve event loop’u vardır.

## Aklında kalsın

- Ayrıştır, bytecode, sık çalışanı derle.
- Çağrı stack’e, nesne heap’e.
- Derin recursion `RangeError` verir.
- Bekleyen işleri engine değil host yürütür.

## Tuzaklar

- "`setTimeout` JavaScript’in parçasıdır" demek. Host ortamın API’sidir.
- “Tek thread, o hâlde paralel iş yapılamaz” demek. Ağ istekleri aynı anda sürer.

## Devamı sorulabilir

- V8 bir fonksiyonu optimize ettikten sonra neden geri alabilir?
- Node’da dosya okuma hangi thread’de yapılır?
