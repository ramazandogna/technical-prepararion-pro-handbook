---
id: react-server-action-form
baslik: Server Action ile iyimser güncellemeli yorum formu nasıl yazılır?
soru_en: Build an "add comment" form with a Server Action, useActionState and useOptimistic: server validation, field errors, pending state and an optimistic insert.
konu: react
zorluk: zor
onem: sart
tur: kod
dakika: 15
etiketler: ["react","nextjs","server-actions","form","useactionstate","useoptimistic"]
kaynaklar: ["ios:react-server-action-form"]
ilgili: ["next-server-actions","fe-react-forms","react-19-yenilikleri"]
sahip: w1
---
## Soru

React 19 ve Next.js App Router ile bir **yorum ekleme formu** yaz:

- Server Action’a gönderilsin, doğrulama sunucuda yapılsın.
- Alan hatası input’un altında görünsün, yazılan metin kaybolmasın.
- Gönderim sürerken buton kapansın.
- Yorum, sunucu onaylamadan listede görünsün (iyimser güncelleme).
- JavaScript yüklenmeden de çalışması için ne gerektiğini anlat.

## İpuçları

1. Sunucudan başla: `FormData` alan, doğrulayan, yazan ve sonuç dönen bir `'use server'` fonksiyonu. Doğrulama hatasında ne dönmeli?
2. `useActionState(action, ilkState)` üç değer verir: `[state, formAction, isPending]`. Action’ın imzası `(oncekiState, formData)` olur.
3. `useOptimistic` listesi yalnızca action sürerken yaşar. Eklemeyi sunucuyu beklemeden önce yap.
4. Action hata **döndürünce** de React formu sıfırlar. Yazılan metni geri koymak için onu state ile geri gönder.

## Kısa cevap

Yazma işini Server Action’a koyar, formu `useActionState` ile bağlar, anında görünen yorumu `useOptimistic` ile eklerim. ==Action herkese açık bir POST endpoint’i olduğu için kimlik ve doğrulama onun içinde yapılır.== İşlem başarısız olursa iyimser yorum kendiliğinden kaybolur.

## Cevap

### 1. Server Action

```ts
// app/posts/[id]/actions.ts
'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/session'

const Schema = z.object({
  postId: z.string().min(1),
  body: z.string().trim().min(1, 'Yorum boş olamaz').max(500, 'En çok 500 karakter'),
})

export type CommentState = {
  ok: boolean
  body?: string
  errors?: { body?: string[] }
  message?: string
}

export async function addComment(_prev: CommentState, formData: FormData): Promise<CommentState> {
  const body = String(formData.get('body') ?? '')
  const user = await getSessionUser()
  if (!user) return { ok: false, body, message: 'Önce giriş yapmalısın.' }

  const parsed = Schema.safeParse({ postId: formData.get('postId'), body })
  if (!parsed.success) {
    return { ok: false, body, errors: z.flattenError(parsed.error).fieldErrors }
  }

  await db.comment.create({ data: { ...parsed.data, authorId: user.id } })
  revalidatePath(`/posts/${parsed.data.postId}`)
  return { ok: true }
}
```

Beklenen hataları veri olarak döndür. Beklenmeyen hatayı fırlat, onu error boundary yakalar. Gönderi herkese açık değilse kullanıcının bu `postId` için yetkisini de kontrol et.

### 2. Form

```tsx
// app/posts/[id]/comments.tsx
'use client'
import { useActionState, useOptimistic } from 'react'
import { addComment, type CommentState } from './actions'

type Comment = { id: string; body: string; pending?: boolean }

export function Comments({ postId, comments }: { postId: string; comments: Comment[] }) {
  const [optimistic, addOptimistic] = useOptimistic(
    comments,
    (list, c: Comment) => [...list, c],
  )
  const [state, formAction, isPending] = useActionState<CommentState, FormData>(
    async (prev, fd) => {
      addOptimistic({ id: crypto.randomUUID(), body: String(fd.get('body')), pending: true })
      return addComment(prev, fd)
    },
    { ok: false },
  )
  const error = state.errors?.body?.[0]

  return (
    <>
      <ul>
        {optimistic.map((c) => (
          <li key={c.id} style={{ opacity: c.pending ? 0.5 : 1 }}>{c.body}</li>
        ))}
      </ul>
      <form action={formAction}>
        <input type="hidden" name="postId" value={postId} />
        <label htmlFor="body">Yorum</label>
        <textarea
          id="body"
          name="body"
          defaultValue={state.body}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'body-err' : undefined}
        />
        {error && <p id="body-err" role="alert">{error}</p>}
        {state.message && <p role="alert">{state.message}</p>}
        <button disabled={isPending}>{isPending ? 'Gönderiliyor…' : 'Gönder'}</button>
      </form>
    </>
  )
}
```

### 3. Her parça ne iş yapıyor?

- **`useActionState`** action’ın son dönüş değerini ve bekleme durumunu tutar.
- **`useOptimistic`** geçici bir katmandır. ==Action bitince React gerçek `comments` prop’una döner.== `revalidatePath` sayesinde o prop artık yeni yorumu içerir.
- **`defaultValue={state.body}`** metni korur. React, hata fırlatmayan her action’dan sonra kontrolsüz alanları sıfırlar. Doğrulama hatası döndürmek de buna dahildir.
- **`useFormStatus`** ortak bir `<SubmitButton>` yazıyorsan işe yarar. Üstündeki formun durumunu okur, bu yüzden formun **içinde** render edilen ayrı bir bileşende çağrılır.

### 4. JavaScript yokken

`action` alanına doğrudan Server Action’ın kendisi verilirse form hydration’dan önce de gönderilir. Yukarıdaki gibi istemci fonksiyonuna sarınca bu özellik kaybolur. Tam destek istiyorsan `useActionState(addComment, ...)` kullan ve iyimser katmandan vazgeç.

### 5. Çift gönderim

`disabled={isPending}` çift tıklamayı azaltır ama garanti vermez. Kaydın tekrarlanması sorunsa forma bir idempotency anahtarı ekle ve veritabanında benzersiz yap.

## Aklında kalsın

- Action imzası: `(oncekiState, formData) => yeniState`.
- İyimser state geçicidir, kalıcı veri sunucudan gelir.
- Doğrulama hatası dönünce form sıfırlanır, metni `defaultValue` ile koru.
- İstemci doğrulaması konfor, sunucu doğrulaması güvenliktir.

## Tuzaklar

- `name` özelliğini unutmak. Alan `FormData` içinde hiç görünmez.
- İyimser yorumu `useState` içinde tutup sunucu verisiyle eşitlememek. Aynı yorum iki kez görünür.
- `onSubmit` ve `preventDefault` ile `fetch` yazıp JavaScript’siz çalışmayı kaybetmek.

## Devamı sorulabilir

- `useFormStatus` ile `isPending` arasındaki fark nedir?
- Bir Server Action’ı nasıl test edersin?
