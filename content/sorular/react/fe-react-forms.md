---
id: fe-react-forms
baslik: Controlled ve uncontrolled input arasında nasıl seçersin?
soru_en: What is the difference between controlled and uncontrolled components, and how do you manage large forms?
konu: react
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["react","form","react-hook-form","zod"]
kaynaklar: ["sbe:fe-react-forms"]
ilgili: ["react-server-action-form","fe-react-useref","fe-arch-error-validation"]
sahip: w1
---
## Soru

Controlled ve uncontrolled input’un farkı ne? 30 alanlı bir kayıt formunu hangi yaklaşımla yazarsın, doğrulamayı nereye koyarsın?

## İpuçları

1. Input’un değerini kim tutuyor: React state’i mi, DOM mu?
2. Her tuşta render olmak tek alanda sorun değil. 30 alanlı ağır bir formda?
3. Gönderim anında bütün değerleri tek seferde okuyan tarayıcı API’si: `FormData`.
4. Doğrulama şemasını bir kez yazıp iki yerde kullanabilir misin?

## Kısa cevap

Controlled input’ta değer React state’indedir, uncontrolled’da DOM’dadır. ==Değeri yazılırken kullanman gerekiyorsa controlled, yalnızca gönderirken gerekiyorsa uncontrolled seç.== Büyük formda React Hook Form ve Zod kullanırım, son sözü sunucudaki doğrulama söyler.

## Cevap

### Yan yana

```jsx
// Controlled: her tuşta state güncellenir
const [iban, setIban] = useState('')
<input value={iban} onChange={(e) => setIban(e.target.value.toUpperCase())} />
```

```jsx
// Uncontrolled: değer DOM’da, gönderince okunur
function LoginForm({ onLogin }) {
  function handleSubmit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    onLogin(data)
  }
  return (
    <form onSubmit={handleSubmit}>
      <input name="email" type="email" defaultValue="" required />
      <button>Giriş</button>
    </form>
  )
}
```

| | Controlled | Uncontrolled |
|---|---|---|
| Anında biçimlendirme | Kolay | Zor |
| Bir alana göre diğerini göstermek | Kolay | Ek iş |
| Yazarken render | Her tuşta | Yok |
| Dosya input’u | Olmaz | Tek seçenek |

### Büyük form

```tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  email: z.email('Geçerli bir e-posta yaz'),
  password: z.string().min(8, 'En az 8 karakter'),
})
type FormValues = z.infer<typeof schema>

export function SignUp({ onSubmit }: { onSubmit: (v: FormValues) => Promise<void> }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) })

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label htmlFor="email">E-posta</label>
      <input
        id="email"
        {...register('email')}
        aria-invalid={Boolean(errors.email)}
        aria-describedby={errors.email ? 'email-err' : undefined}
      />
      {errors.email && <p id="email-err" role="alert">{errors.email.message}</p>}

      <label htmlFor="password">Şifre</label>
      <input id="password" type="password" {...register('password')} />
      {errors.password && <p role="alert">{errors.password.message}</p>}

      <button disabled={isSubmitting}>Kaydol</button>
    </form>
  )
}
```

React Hook Form alanları uncontrolled tutar, yazarken formun tamamını render etmez. Zod 4’te e-posta için `z.email()` kullanılır, `z.string().email()` eski biçimdir.

### Doğrulama nerede?

==İstemci doğrulaması kullanıcıya hızlı geri bildirim verir, güvenliği sunucu sağlar.== Node backend’de aynı Zod şemasını paylaşabilirsin. Java backend’de kurallar Bean Validation ile tekrar yazılır. Sunucudan gelen alan hatalarını `setError` ile ilgili input’a bağla.

### React 19 seçeneği

Basit formda `<form action={fn}>` ve `useActionState` ek kütüphane olmadan yeter. Action hatasız bitince uncontrolled alanlar sıfırlanır, bunu hesaba kat.

## Aklında kalsın

- Controlled: state kaynaktır. Uncontrolled: DOM kaynaktır.
- Küçük formda ikisi de olur, büyük formda RHF ve şema.
- Sunucu doğrulaması vazgeçilmezdir.

## Tuzaklar

- `value` verip `onChange` vermemek. Input salt okunur kalır.
- Değeri `undefined` başlatıp sonra doldurmak. React “uncontrolled’dan controlled’a geçti” diye uyarır, `''` ile başla.

## Devamı sorulabilir

- Alan sayısı kullanıcıya göre değişen bir formu nasıl kurarsın?
