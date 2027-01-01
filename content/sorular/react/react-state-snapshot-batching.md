---
id: react-state-snapshot-batching
baslik: setCount’tan hemen sonra yazılan log neden eski değeri gösterir?
soru_en: The button is clicked once. What is logged, what is displayed after the re-render, and why?
konu: react
zorluk: kolay
onem: sart
tur: cikti
dakika: 4
etiketler: ["state","batching","useState","render"]
kaynaklar: ["ios:react-state-snapshot-batching"]
ilgili: ["react-reconciliation-keys","react-useeffect-pitfalls"]
sahip: w1
---
## Soru

Butona **bir kez** basılıyor. Konsola ne yazılır, yeni render’dan sonra ekranda hangi sayı görünür? Nedenini anlat.

```jsx
function Counter() {
  const [count, setCount] = useState(0)

  function handleClick() {
    setCount(count + 1)
    setCount(count + 1)
    setCount((c) => c + 1)
    console.log(count)
  }

  return <button onClick={handleClick}>{count}</button>
}
```

## İpuçları

1. Bu render içinde `count` bir `const`. `handleClick` onu değiştirebilir mi?
2. `setCount` atama yapmaz. React’in sonraki render’da işleyeceği kuyruğa bir iş ekler.
3. Kuyruğu sırayla yürüt: “1 yap”, “1 yap”, “bekleyen değere 1 ekle”.
4. Log yeni render’dan önce çalışır, yani eski değeri görür.

## Kısa cevap

Konsola `0` yazılır, ekranda `2` görünür. ==State her render için sabit bir fotoğraftır.== `setCount` o fotoğrafı değiştirmez, yeni bir render ister.

## Cevap

### Log neden 0?

Her render kendi `count` sabitini alır. `handleClick` o render’ın değerini closure ile tutar. `setCount` çağrısı bu sabite dokunmadığı için log `0` yazar.

### Ekran neden 2?

React aynı olaydaki güncellemeleri toplar ve tek render’da sırayla işler:

```text
setCount(0 + 1)       1 yap               bekleyen: 1
setCount(0 + 1)       1 yap               bekleyen: 1
setCount(c => c + 1)  bekleyene 1 ekle    bekleyen: 2
```

Değer verirsen bekleyenin yerine geçer. ==Fonksiyon verirsen bekleyen değeri alır.==

### Günlük işte ne yaparsın?

- Yeni değer eskisine bağlıysa hep `setX((onceki) => ...)` yaz. Zamanlayıcı ve async kodda bu hatayı önler.
- React 18’den beri toplu işleme `setTimeout` ve promise içinde de geçerli. `flushSync` hemen render ettirir, nadiren gerekir.
- Vue’da `count.value++` değeri hemen değiştirir, yalnızca DOM güncellemesi sonraki tick’e kalır.

## Aklında kalsın

- State render başına sabittir.
- Aynı olaydaki güncellemeler tek render’da işlenir.
- Öncekine bağlı güncellemede fonksiyon biçimini kullan.

## Tuzaklar

- “setState asenkron, biraz beklersen değişir” demek. Ne kadar beklesen de bu render’ın `count` değeri değişmez.
- Üç çağrı olduğu için `3` demek.

## Devamı sorulabilir

- Üç satır da fonksiyon biçiminde olsaydı ekranda ne görünürdü?
- Log’da yeni değeri görmek istesen nereye yazardın?
