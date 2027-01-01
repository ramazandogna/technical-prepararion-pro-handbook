---
id: react-useeffect-pitfalls
baslik: Bu iki useEffect içindeki üç hatayı bulabilir misin?
soru_en: This component has at least three bugs. Find them and fix them.
konu: react
zorluk: orta
onem: sart
tur: hata-bul
dakika: 7
etiketler: ["react","useeffect","closure","race-condition"]
kaynaklar: ["ios:react-useeffect-pitfalls"]
ilgili: ["fe-react-useeffect","react-custom-hook-search","js-closures-scope-hoisting"]
sahip: w1
---
## Soru

Bu bileşende en az üç hata var. Bul, neden oluştuklarını anlat ve düzelt.

```jsx
function Dashboard({ userId }) {
  const [seconds, setSeconds] = useState(0)
  const [user, setUser] = useState(null)

  useEffect(() => {
    setInterval(() => setSeconds(seconds + 1), 1000)
  }, [])

  useEffect(() => {
    fetch(`/api/users/${userId}`)
      .then((r) => r.json())
      .then(setUser)
  }, [userId])

  return <p>{user?.name} {seconds} saniyedir burada</p>
}
```

## İpuçları

1. Her effect için üç soru sor: Ne okuyor? Ne başlatıyor? Başlattığını ne durduruyor?
2. İlk effect bir kez çalışıyor. İçindeki `seconds` hangi render’ın değeri?
3. `userId` 1’den 2’ye geçti ama 1’in cevabı daha geç geldi. Ekranda kim görünür?
4. Sayaç için `setSeconds((s) => s + 1)` ve `clearInterval`, istek için `AbortController` kullan.

## Kısa cevap

Sayaç ilk render’daki `seconds` değerine takılır, interval hiç temizlenmez ve geç gelen eski istek yeni kullanıcının üstüne yazabilir. Çözüm fonksiyonla güncelleme, cleanup içinde `clearInterval` ve `AbortController`. ==Bir effect ne başlatıyorsa cleanup onu durdurmalıdır.==

## Cevap

### 1. Bayat closure

`[]` yüzünden effect bir kez çalışır. Interval içindeki fonksiyon ilk render’ın `seconds = 0` değerini closure ile tutar ve her saniye `setSeconds(0 + 1)` çağırır. Sayaç 1’de kalır.

`seconds` değerini dependency listesine eklemek sonucu düzeltir ama interval’ı her saniye silip yeniden kurar. Fonksiyon biçimi bu bağımlılığı tamamen kaldırır.

### 2. Cleanup yok

Bileşen ekrandan kalksa bile interval çalışmaya devam eder. React’in StrictMode’u geliştirme ortamında effect’i kurar, temizler, yeniden kurar. Cleanup olmadığı için iki interval birden çalışır ve hata görünür hale gelir.

### 3. Yarış durumu (race condition)

İsteklerin cevap sırası garanti değildir. `userId` 2 iken 1’in cevabı sonra gelirse yanlış kullanıcı gösterilir. Ayrıca `fetch` 404 ve 500’de hata fırlatmaz, bu yüzden `r.ok` kontrolü de eksik.

### Düzeltilmiş hali

```jsx
function Dashboard({ userId }) {
  const [seconds, setSeconds] = useState(0)
  const [user, setUser] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setError(null)
    fetch(`/api/users/${userId}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then(setUser)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err)
      })
    return () => controller.abort()
  }, [userId])

  if (error) return <p role="alert">Kullanıcı yüklenemedi.</p>
  return <p>{user?.name} {seconds} saniyedir burada</p>
}
```

İptal edilemeyen bir API kullanıyorsan cleanup içinde `ignore = true` yapıp cevabı yok sayabilirsin.

### Effect’i nasıl düşünmelisin?

==Effect, bileşeni dış bir sistemle eşitler.== Dependency listesi “ne zaman çalışsın” tercihi değildir, effect’in okuduğu reaktif değerlerin listesidir. `exhaustive-deps` uyarısını susturma, kodu yeniden düzenle.

Gerçek projede veri çekmeyi framework’e, Server Component’e ya da TanStack Query’ye bırakmak bu yarış, cache ve tekrar deneme işlerini hazır çözer.

## Aklında kalsın

- Zamanlayıcıda eski değere bağlı güncelleme fonksiyon biçimiyle yazılır.
- Her timer, abonelik ve istek cleanup ister.
- `fetch` HTTP hatasında reject etmez, `r.ok` kontrol edilir.
- StrictMode’un ikinci çalıştırması eksik cleanup’ı gösterir.

## Tuzaklar

- StrictMode’u kapatarak “iki kez çalışıyor” sorununu çözdüğünü sanmak.
- `exhaustive-deps` kuralını yorum satırıyla susturmak.

## Devamı sorulabilir

- `useEffectEvent` ne işe yarar? React 19.2 ile geldi: effect içinden en güncel prop ve state’i okur ama effect’i yeniden çalıştırmaz. Dependency saklamak için kullanılmaz.
- TanStack Query bu kodun hangi kısımlarını ortadan kaldırırdı?
