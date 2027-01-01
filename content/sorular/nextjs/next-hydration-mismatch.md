---
id: next-hydration-mismatch
baslik: 'use client' yazdın ama hydration hatası sürüyor: neden?
soru_en: This Client Component still throws a hydration mismatch. Why, and how do you fix it without a flash of the wrong theme?
konu: nextjs
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["nextjs","hydration","ssr","cookie"]
kaynaklar: ["ios:next-hydration-mismatch"]
ilgili: ["react-ssr-hydration-mismatch","next-server-vs-client-components","vue-ssr-hydration-debug"]
sahip: w1
---
## Soru

Ekip arkadaşın “`'use client'` yazdım, artık yalnızca tarayıcıda çalışır” diyor ama hydration hatası sürüyor. Üç nedeni bul. Ardından temanın bir an yanlış görünmesini de engelle.

```tsx
'use client'

export function Greeting() {
  const hour = new Date().getHours()
  const theme = typeof window !== 'undefined' ? localStorage.getItem('theme') : 'light'
  return (
    <p className={theme ?? 'light'}>
      {hour < 12 ? 'Günaydın' : 'İyi günler'} {Math.random().toFixed(2)}
    </p>
  )
}
```

## İpuçları

1. `'use client'` olan bileşen ilk HTML için nerede çalışır?
2. Sunucu çoğunlukla UTC’dedir ve kullanıcının `localStorage` verisini göremez. Hangi değerler değişir?
3. `typeof window` kontrolü farkı önlemez, farkın kendisini üretir.
4. Sunucu temayı HTML’i üretirken bilmeli. Hangi depolama her istekle sunucuya gider?

## Kısa cevap

Client Component de sunucuda HTML’e çevrilir, bu yüzden ilk tarayıcı render’ı aynı çıktıyı vermelidir. Burada saat, `localStorage` ve `Math.random()` iki tarafta farklıdır. ==Temayı cookie’de tutarsam sunucu doğru HTML’i üretir, hem uyuşmazlık hem titreme biter.==

## Cevap

### Üç neden

1. `new Date().getHours()`: önce sunucunun, sonra kullanıcının saat diliminde çalışır.
2. `typeof window` dalı: sunucu `'light'` basar, tarayıcı `localStorage` değerini okur.
3. `Math.random()`: her çağrıda farklıdır.

### Adım 1: ilk render’ı aynı yap

```tsx
'use client'
import { useEffect, useState } from 'react'

export function Greeting() {
  const [greeting, setGreeting] = useState('Merhaba')

  useEffect(() => {
    setGreeting(new Date().getHours() < 12 ? 'Günaydın' : 'İyi günler')
  }, [])

  return <p>{greeting}</p>
}
```

İki taraf da önce “Merhaba” üretir. Saat mount’tan sonra gelir. Rastgele sayı gerekiyorsa o da effect’e taşınır, benzersiz id gerekiyorsa `useId` kullanılır.

### Adım 2: temayı cookie’ye taşı

Tema effect’te okunursa hata gider ama koyu tema seçen kullanıcı bir an açık tema görür. ==İlk boyamayı etkileyen tercih, sunucunun okuyabildiği bir yerde durmalıdır.==

```tsx
// app/theme-shell.tsx (Server Component)
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'

export async function ThemeShell({ children }: { children: ReactNode }) {
  const theme = (await cookies()).get('theme')?.value === 'dark' ? 'dark' : 'light'
  return <div className={theme}>{children}</div>
}
```

**Bedeli:** `cookies()` istek anında okunur, yani bu parça statik üretilemez. Cache Components açıksa `<Suspense>` içinde durmalıdır. Tamamen statik kalmak istiyorsan `<head>` içinde çalışan küçük bir script’le temayı boyamadan önce `<html>` etiketine yaz ve yalnızca o etikete `suppressHydrationWarning` ekle.

### Diğer seçenekler

- Yalnızca tarayıcıda çalışan widget: bir Client Component içinde `dynamic(() => import('./Map'), { ssr: false })`.
- Kaçınılmaz tek metin farkı: `suppressHydrationWarning`.

### Ayrıca kontrol et

Geçersiz iç içe HTML (`<p>` içinde `<div>`), tarayıcı eklentileri ve DOM’u erken değiştiren üçüncü taraf script’ler.

## Aklında kalsın

- `'use client'`, “sunucuda çalışmaz” demek değildir.
- Saat, saat dilimi, rastgele değer ve `localStorage` klasik nedenlerdir.
- İlk görüntüyü etkileyen tercih cookie’de durur.
- `typeof window` ile dallanmak çözüm değil nedendir.

## Tuzaklar

- Hatayı geniş bir `suppressHydrationWarning` ile susturmak.
- Bütün sayfayı `ssr: false` yapıp sunucu render’ından vazgeçmek.

## Devamı sorulabilir

- Tamamen statik bir sitede koyu tema titremesini nasıl önlersin?
