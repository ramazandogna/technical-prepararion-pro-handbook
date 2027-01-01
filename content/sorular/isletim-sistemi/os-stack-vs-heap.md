---
id: os-stack-vs-heap
baslik: Stack ile heap farkı nedir? Hangi ifadeler doğru?
soru_en: Which statements about the stack and the heap are true? Explain what happens in the recursive example.
konu: isletim-sistemi
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 4
etiketler: ["stack","heap","javascript","recursion"]
kaynaklar: ["ios:os-stack-vs-heap"]
ilgili: ["be-jvm-memory","lang-gc-generational","os-process-vs-thread"]
sahip: w4
---
## Soru

Doğru olanları seç:

- a) Her thread’in kendi stack’i vardır, heap’i process’in tüm thread’leri paylaşır
- b) Stack’te yer ayırmak bir pointer’ı ilerletmektir, bu yüzden hızlıdır
- c) Heap’te bol yer varken bile derin recursion stack’i taşırabilir
- d) JavaScript’te local değişkenin gösterdiği nesne stack’te durur ve fonksiyon bitince silinir

Sonra şu fonksiyonu çok derin bir ağaçta çalışacak hale getir:

```js
function depthSum(node) {
  if (!node) return 0
  return node.value + depthSum(node.next)
}
```

## İpuçları

1. Fonksiyon bitince ne kendiliğinden silinir?
2. Fonksiyondan döndürdüğün nesne nasıl yaşamaya devam ediyor?
3. Recursion’ı döngüye çevirmek için ne tutman gerekir?

## Kısa cevap

a, b ve c doğru. ==Stack çağrıları tutar, sınırlıdır ve çağrı bitince silinir; heap ömrü belli olmayan nesneleri tutar ve GC ile temizlenir.== JavaScript’te nesneler heap’tedir, local değişken yalnız referanstır.

## Cevap

### Fark

| | Stack | Heap |
|---|---|---|
| Ne tutar | Çağrı frame’leri, local değişkenler, dönüş adresi | Nesne, dizi, closure |
| Kime ait | Tek thread | Process |
| Ömür | Çağrı bitene kadar | Ulaşılabildikçe |
| Boyut | Sınırlı, Linux ana thread’inde genelde 8 MB | Çok daha büyük |
| Dolunca | Stack overflow | Out of memory |

Node’un JavaScript stack sınırını V8 ayrıca belirler, işletim sistemininkinden küçüktür.

### d neden yanlış?

```js
function make() {
  const user = { name: 'Ada' }
  return () => user.name
}
const read = make()
read() // 'Ada'
```

`make` bitti, ama `user` yaşıyor. Nesne heap’tedir ve closure ona ulaşır. Silinmesi fonksiyonun bitmesine değil, ulaşılamaz hale gelmesine bağlıdır.

### Recursion’ı döngüye çevirme

```js
function depthSum(node) {
  let sum = 0
  for (let n = node; n; n = n.next) sum += n.value
  return sum
}

// Ağaçta kendi stack’ini heap’te tut
function treeSum(root) {
  const stack = [root]
  let sum = 0
  while (stack.length) {
    const n = stack.pop()
    if (!n) continue
    sum += n.value
    stack.push(n.left, n.right)
  }
  return sum
}
```

İlk sürüm uzun listede `RangeError: Maximum call stack size exceeded` verir. ==Derinliği kullanıcı verisi belirliyorsa recursion’a güvenme.== Dengeli ağaçta derinlik log n olduğu için recursion sorunsuzdur.

## Aklında kalsın

- Stack thread’e, heap process’e ait.
- Nesneler heap’te, referanslar stack’te.
- Derinlik sınırsızsa döngü kullan.

## Tuzaklar

- `--max-old-space-size` artırarak stack overflow çözmeye çalışmak. O ayar heap içindir.
- “Primitive’ler hep stack’tedir” demek. Nesnenin alanı nesneyle birlikte heap’tedir.

## Devamı sorulabilir

- Java’da StackOverflowError ile OutOfMemoryError farkı nedir?
- Tail call optimization’a Node’da güvenebilir misin? (Hayır, V8 uygulamıyor.)
