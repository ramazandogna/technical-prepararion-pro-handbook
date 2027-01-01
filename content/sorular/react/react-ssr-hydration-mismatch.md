---
id: react-ssr-hydration-mismatch
baslik: Sunucu HTML’i ile istemci çıktısı neden uyuşmuyor, nasıl düzeltirsin?
soru_en: This component logs a hydration mismatch in production. Explain hydration, identify the causes, and fix them.
konu: react
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["react","ssr","hydration"]
kaynaklar: ["ios:react-ssr-hydration-mismatch"]
ilgili: ["next-hydration-mismatch","react-server-components","vue-ssr-hydration-debug"]
sahip: w1
---
## Soru

Bu bileşen “Hydration failed because the server rendered HTML didn't match the client” hatası veriyor. Hydration’ı açıkla, nedenleri bul ve düzelt.

```jsx
export function Greeting() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  return (
    <p>
      {isMobile ? 'Selam' : 'Merhaba'}, saat {new Date().toLocaleTimeString()}
    </p>
  )
}
```

## İpuçları

1. Bu bileşen bir sunucuda, bir de tarayıcıda çalışıyor. Hangi değerler iki yerde farklı çıkar?
2. Sunucuda `window` yok, yani `isMobile` orada hep `false`. Telefonda ilk render ne üretir?
3. Kural: tarayıcıdaki **ilk** render sunucunun HTML’i ile aynı olmalı.
4. Ekran genişliği farkını CSS’e, saati mount sonrasına taşı.

## Kısa cevap

Hydration, React’in sunucudan gelen HTML’e bağlanmasıdır ve ==ilk istemci render’ının sunucu çıktısıyla aynı olmasını bekler.== Burada `window` kontrolü ve saat iki tarafta farklı sonuç verir. Genişlik farkını CSS media query ile çözer, saati effect içinde doldururum.

## Cevap

### Hydration sırasında ne olur?

`hydrateRoot` aynı ağacı tarayıcıda bir kez daha render eder ama DOM’u yeniden kurmaz, var olana bağlanır. Çıktı uyuşmazsa React en yakın Suspense sınırına kadar olan HTML’i atıp istemcide yeniden çizer. Kullanıcı titreme görebilir, sayfa daha geç etkileşimli olur.

### İki neden

1. `typeof window !== 'undefined'`: sunucuda `false`, telefonda `true`. Metin “Merhaba” yerine “Selam” olur.
2. `new Date()`: iki render farklı anda çalışır. Saat dilimi ve dil ayarı da sunucuda farklı olabilir.

### Düzeltme

```jsx
export function Greeting() {
  const [now, setNow] = useState(null)
  useEffect(() => setNow(new Date()), [])

  return (
    <p>
      <span className="hidden md:inline">Merhaba</span>
      <span className="md:hidden">Selam</span>
      {now && <>, saat <time>{now.toLocaleTimeString()}</time></>}
    </p>
  )
}
```

- ==Ekran boyutuna bağlı farkı JavaScript değil CSS çözer.== İki metin de HTML’de bulunur, hangisinin görüneceğini media query seçer.
- Saat ilk render’da iki tarafta da yoktur. Effect yalnızca tarayıcıda çalışıp değeri ekler.

### Diğer araçlar

- **`useSyncExternalStore`**: `localStorage` gibi dış kaynağı okurken sunucu için ayrı değer (`getServerSnapshot`) verir.
- **`suppressHydrationWarning`**: saat gibi kaçınılmaz tek bir metin farkını susturur. Yalnızca bir seviye derine etki eder ve React metni düzeltmez.
- **`use(browser())`**: React 19.3 ile geldi. `<Suspense>` içinde bir alt ağacı “yalnızca tarayıcıda” diye işaretler, sunucu fallback’i gönderir.

### Başka nerelere bakarsın?

- Geçersiz iç içe HTML: `<p>` içinde `<div>`. Tarayıcı HTML’i React görmeden onarır.
- Rastgele id: `useId` kullan.
- DOM’u hydration’dan önce değiştiren eklentiler ve üçüncü taraf script’ler.
- Sunucu render’ından sonra değişen veri. Veriyi sayfayla birlikte gönder, istemcide yeniden çekme.

React 19 beklenen ve gelen çıktıyı tek bir fark olarak gösterir. Üretimde mesaj kısaltılır, ayrıntı için geliştirme build’inde yeniden üret.

## Aklında kalsın

- İlk istemci render’ı sunucu HTML’i ile aynı olmalı.
- Düzen farkı CSS’in işidir.
- Tarayıcıya özgü değer effect’te gelir.
- Geçersiz HTML de mismatch üretir.

## Tuzaklar

- `typeof window` kontrolünü çözüm sanmak. Bu örnekte sorunun kendisi odur.
- `suppressHydrationWarning` özelliğini bütün uygulamanın kökünde kullanmak.

## Devamı sorulabilir

- Mismatch’i yalnızca bazı kullanıcılar yaşıyorsa neyi araştırırsın?
