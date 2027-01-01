---
id: lang-compiler-vs-interpreter
baslik: Compiler ile interpreter farkı nedir? JavaScript hangisi?
soru_en: What is the difference between a compiler and an interpreter? Is JavaScript compiled or interpreted, and what is a runtime?
konu: derleyiciler
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["compiler","interpreter","bytecode","v8","jvm"]
kaynaklar: ["ios:lang-compiler-vs-interpreter"]
ilgili: ["lang-v8-pipeline","be-jvm-jit-aot","lang-lexing-parsing-ast"]
sahip: w4
---
## Soru

Compiler ve interpreter farkını anlat. JavaScript derlenen bir dil mi, yorumlanan bir dil mi? Bytecode ile makine kodu arasındaki fark ne? “Runtime” derken neyi kastederiz?

## İpuçları

1. Biri çevirir, diğeri yürütür.
2. Bytecode’u CPU doğrudan çalıştırabilir mi?
3. “Derlenen dil” ifadesinde sorun var: aynı dilin birden çok motoru olabilir.
4. `setTimeout` ECMAScript standardında tanımlı mı?

## Kısa cevap

Compiler programı başka bir dile çevirir, interpreter programı doğrudan yürütür. ==Derlenmek ya da yorumlanmak dilin değil, motorun özelliğidir.== V8 JavaScript’i bytecode’a çevirir, yorumlar, sık çalışan kısmı da çalışma anında makine koduna derler.

## Cevap

### İki model

| | Önceden derlenen (C, Rust, Go) | Yorumlanan |
|---|---|---|
| Çalışmadan önce | Makine kodu üretilir | Gerekmez |
| Hız | Yüksek | İşlem başına yavaş |
| Taşınabilirlik | Her CPU ve işletim sistemi için ayrı çıktı | Interpreter olan her yerde |
| Hatalar | Çoğu derlemede | Çoğu çalışırken |

Çoğu modern dil ikisinin arasındadır. Java `javac` ile bytecode’a derlenir, JVM onu yorumlar ve sıcak kısmını makine koduna çevirir.

### Bytecode ve makine kodu

- **Makine kodu** CPU’nun kendi komutlarıdır: x86-64, ARM64. Donanım doğrudan yürütür.
- **Bytecode** sanal bir makinenin komutlarıdır: JVM, V8 Ignition, CPython. Taşınabilir ve küçüktür, bir motor ister.

### JavaScript’in yolu

```text
kaynak ─► AST ─► bytecode ─► interpreter ─► sıcak fonksiyon ─► makine kodu
TypeScript ─► (tip silme) ─► JavaScript ─► yukarıdaki yol
```

TypeScript derleyicisi kaynaktan kaynağa çevirir, buna transpiler denir. Çıktısı JavaScript’tir, makine kodu değil.

Bytecode’u kendin gör:

```bash
node --print-bytecode --print-bytecode-filter=add app.js
```

### Runtime

Programın çalışırken ihtiyaç duyduğu, senin yazmadığın her şey: motor, bellek yönetimi, standart kütüphane, dış dünyaya açılan API’ler.

- **Node.js** = V8 + libuv (event loop, I/O) + `fs`, `http` gibi modüller.
- **Tarayıcı** = motor + DOM, `fetch`, render döngüsü.

==`setTimeout` ve `fetch` JavaScript dilinin değil, runtime’ın parçasıdır.== Aynı dil bu yüzden iki ortamda farklı API’ler sunar.

## Aklında kalsın

- Compiler çevirir, interpreter yürütür.
- Bytecode sanal makine, makine kodu CPU içindir.
- V8 ikisini birden yapar: yorumlar ve JIT ile derler.
- Runtime = motor + GC + ortamın API’leri.

## Tuzaklar

- “JavaScript yorumlanır, o yüzden yavaştır” demek.
- TypeScript’in makine koduna derlendiğini söylemek.

## Devamı sorulabilir

- WebAssembly bu resmin neresinde durur?
- Java’nın `javac` adımı ile TypeScript’in `tsc` adımı arasındaki fark nedir?
