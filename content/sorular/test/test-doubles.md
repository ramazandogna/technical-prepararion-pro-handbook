---
id: test-doubles
baslik: Mock, stub, spy ve fake farkı nedir, mock ne zaman zarar verir?
soru_en: Explain the difference between a mock, a stub, a spy and a fake. When would you use each, and when is mocking a bad idea?
konu: test
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["mocks","stubs","vitest","jest"]
kaynaklar: ["ios:test-doubles"]
ilgili: ["be-test-junit-mockito","test-vi-mock-hoisting","test-msw-network-mocking"]
sahip: w3
---
## Soru

Dört test double türünü ayır, her birine bir örnek ver. Mock kullanmak ne zaman testi değersiz kılar?

## İpuçları

1. Bazıları cevap verir, bazıları çağrıyı kaydeder. Hangisi hangisi?
2. Fake gerçekten çalışır, yalnızca daha basittir. Repository için örneği ne olur?
3. ORM’i mock’ladın ve gerçek davranışı farklı çıktı. Testin ne söyler?

## Kısa cevap

Stub hazır cevap döner, spy çağrıları kaydeder, mock beklenen çağrıyı doğrular, fake basit ama çalışan bir uygulamadır. ==Önce sonuçtaki durumu denetlerim; çağrıyı yalnızca çağrının kendisi davranışsa doğrularım.== Sahibi olmadığım kütüphaneyi mock’lamam, sarar ve integration testle denerim.

## Cevap

### Türler

Hepsinin ortak adı **test double**: gerçek bağımlılığın yerine geçen nesne.

| Tür | Ne yapar? | Örnek |
|---|---|---|
| **Dummy** | Yer doldurur, kullanılmaz | Zorunlu ama ilgisiz parametre |
| **Stub** | Hazır cevap verir | “API bu kullanıcıyı döner” |
| **Spy** | Çağrıları kaydeder, çoğu zaman gerçeği sarar | Analytics event’i gitti mi? |
| **Mock** | Beklenen etkileşimi doğrular | Mailer bir kez, şu adresle çağrıldı |
| **Fake** | Basit ama gerçek çalışır | Bellekte duran repository |

Vitest’te `vi.fn()` hem stub hem spy’dır, `vi.spyOn(obj, 'method')` var olan metodu sarar. Jest’te karşılıkları `jest.fn` ve `jest.spyOn`. Günlük dilde hepsine “mock” denir, mülakatta ayrımı bildiğini göster.

### Örnek

```ts
class InMemoryUserRepo implements UserRepo { // fake
  private byEmail = new Map<string, User>()
  async save(u: User) { this.byEmail.set(u.email, u) }
  async findByEmail(email: string) { return this.byEmail.get(email) }
}

it('kayıttan sonra hoş geldin e-postası gönderir', async () => {
  const users = new InMemoryUserRepo()
  const mailer = { send: vi.fn().mockResolvedValue(undefined) } // stub + spy

  await registerUser({ email: 'a@example.com' }, { users, mailer })

  expect(await users.findByEmail('a@example.com')).toBeDefined() // durum
  expect(mailer.send).toHaveBeenCalledWith(
    expect.objectContaining({ to: 'a@example.com' }),            // etkileşim
  )
})
```

Kayıt için **durumu** denetledik: kullanıcı var mı? E-postada denetlenecek durum yok, davranışın kendisi çağrıdır.

### Mock ne zaman zarar verir?

- **Sahibi olmadığın şeyi mock’larsan:** Test, ORM’in gerçek davranışını değil senin onun hakkındaki varsayımını sınar. Kendi küçük arayüzünle sar, sarmalayıcıyı gerçeğiyle test et.
- **Her şeyi mock’larsan:** Kod satırları birbirine bağlanmadan testler geçer.
- **Mock içinde mock dönüyorsa:** `a.b().c()` zincirini taklit ediyorsan sınır yanlış yerdedir.
- **Her çağrıyı doğrularsan:** İç yapıyı değiştiren her refactor testi kırar.

==Fake çoğu zaman en iyi dengedir: hızlı, gerçekçi ve birçok testte yeniden kullanılır.==

## Aklında kalsın

- Stub cevap, spy kayıt, mock beklenti, fake çalışan kopya.
- Durum denetimi etkileşim denetiminden dayanıklıdır.
- Sahibi olmadığını sar, mock’lama.

## Tuzaklar

- Dördüne de “mock” deyip geçmek.
- `toHaveBeenCalledTimes` ile test doldurup sonucu hiç denetlememek.

## Devamı sorulabilir

- Redis kullanan kodu nasıl test edersin?
- Fake’in gerçeğinden sapmadığını nasıl garanti edersin?
