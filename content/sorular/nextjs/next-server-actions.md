---
id: next-server-actions
baslik: Server Action nasıl çalışır, hangi güvenlik hataları yapılır?
soru_en: What is a Server Action? How does a form submit reach your server code, and what security mistakes do people make?
konu: nextjs
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["nextjs","server-actions","guvenlik","zod"]
kaynaklar: ["ios:next-server-actions"]
ilgili: ["next-auth-data-access-layer","next-route-handlers-vs-actions","react-server-action-form"]
sahip: w1
---
## Soru

Server Action nedir? Form gönderilince kodun sunucuda nasıl çalışır? Aşağıdaki action’daki güvenlik sorunlarını bul.

```ts
'use server'
export async function updatePost(formData: FormData) {
  return db.post.update({
    where: { id: String(formData.get('id')) },
    data: { title: String(formData.get('title')) },
  })
}
```

## İpuçları

1. Fonksiyonun gövdesi tarayıcıya gitmez. Tarayıcı onun yerine ne alır?
2. Çağrı sunucuna giden bir POST isteğidir. Bu isteği formun dışında kim gönderebilir?
3. Her action’ın başında üç soru: Kim? Ne gönderdi? Bu kayda yetkisi var mı?
4. `return db.post.update(...)` bütün satırı döndürür. O değer nereye gider?

## Kısa cevap

Server Action, istemcinin bir kimlikle POST göndererek çağırdığı sunucu fonksiyonudur. ==Formu gizlemek onu korumaz, action’ı herkese açık bir endpoint gibi ele alırım.== İçinde oturumu doğrular, girdiyi şemayla denetler, kaydı kullanıcıya göre filtreler ve yalnızca gereken alanı döndürürüm.

## Cevap

### Nasıl çalışır?

1. Build sırasında derleyici, istemci kodundaki fonksiyonun yerine bir **action kimliği** koyar.
2. Form gönderilince tarayıcı o kimliği ve verileri içeren bir **POST** atar.
3. Sunucu fonksiyonu çalıştırır.
4. Action cache’i hemen geçersiz kılarsa (`updateTag`, `revalidatePath`) yanıt hem dönüş değerini hem de sayfanın yeni halini taşır. İkinci istek gerekmez.

Action doğrudan `<form action>` içine verilirse JavaScript yüklenmeden de çalışır (progressive enhancement).

### Sorudaki dört sorun

1. **Kimlik yok.** Giriş yapmamış biri de çağırabilir.
2. **Yetki yok.** `id` istemciden geliyor, başkasının yazısı değiştirilebilir. Buna IDOR denir.
3. **Doğrulama yok.** `title` boş ya da çok uzun olabilir.
4. **Veri sızıyor.** Dönen satırın bütün alanları tarayıcıya gider.

### Düzeltilmiş hali

```ts
'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

const Schema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(200),
})

export async function updatePost(_prev: unknown, formData: FormData) {
  const session = await auth()
  if (!session) return { error: 'Giriş yapmalısın' }

  const parsed = Schema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: 'Başlık geçersiz' }

  const { id, title } = parsed.data
  const result = await db.post.updateMany({
    where: { id, authorId: session.userId },
    data: { title },
  })
  if (result.count === 0) return { error: 'Yazı bulunamadı' }

  revalidatePath('/posts')
  return { ok: true }
}
```

==Yetki kontrolü sorgunun içindedir: başkasının kaydı hiç eşleşmez.== Şema yalnızca biçimi denetler. Düzgün biçimli bir `id` yine de başkasına ait olabilir.

### Next.js neyi senin yerine yapar?

- `Origin` ile `Host` başlığını karşılaştırır (CSRF’e karşı).
- Gövdeyi varsayılan olarak 1 MB ile sınırlar.
- Inline action’ın closure değişkenlerini şifreler.
- Kullanılmayan action’ları istemci paketinden çıkarır.

Bunlar ek korumadır. Hız sınırı, kimlik ve yetki senin işindir.

### Bilmen gereken sınırlar

- İstemci action’ları **sırayla** gönderir. `Promise.all` ile paralel çalıştıramazsın.
- `'use server'` dosyası yalnızca async fonksiyon export edebilir. Sabitleri ve yardımcıları ayrı dosyaya koy.
- `redirect()` bir istisna fırlatır. Ondan sonraki kod çalışmaz, `revalidatePath` önce gelmeli.

## Aklında kalsın

- Server Action herkese açık bir POST’tur.
- Kimlik, doğrulama ve yetki action’ın içindedir.
- Dönüş değeri tarayıcıya gider.
- Dış sistemler için route handler kullan.

## Tuzaklar

- “Sayfa giriş istiyor, action da güvende” demek. İstek sayfaya uğramadan gönderilebilir.
- Gizli input’taki ya da `bind` ile verilen id’ye güvenmek.
- Yetkiyi yalnızca proxy katmanında yapmak.

## Devamı sorulabilir

- Ne zaman Server Action yerine route handler yazarsın?
- Aynı kontrolü her action’da tekrarlamamak için kodu nasıl düzenlersin?
