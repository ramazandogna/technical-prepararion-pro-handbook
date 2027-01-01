---
id: fe-react-prop-drilling
baslik: Prop drilling nedir, Context’ten önce ne denersin?
soru_en: What is prop drilling and how do you solve it without reaching for Context first?
konu: react
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["react","props","composition","context"]
kaynaklar: ["sbe:fe-react-prop-drilling"]
ilgili: ["react-context-performance","fe-react-components","fe-react-state-props"]
sahip: w1
---
## Soru

`user` dört seviye aşağıdaki `Avatar` için gerekiyor. Aradaki üç bileşen onu yalnızca aktarıyor. Bu sorun mu, nasıl çözersin?

```jsx
<Page user={user} />        // Page -> Layout -> Header -> Avatar
```

## İpuçları

1. Aradaki bileşenler `user`’ı kullanıyor mu, yoksa yalnızca taşıyor mu?
2. `Avatar`’ı en üstte oluşturup hazır halde aşağı gönderebilir misin?
3. Sıra: composition, state’i yaklaştırmak, context, store.

## Kısa cevap

Prop drilling, veriyi ona ihtiyacı olmayan ara bileşenlerden geçirmektir. ==İlk denediğim çözüm Context değil composition’dır: `Avatar`’ı yukarıda oluşturup hazır element olarak geçerim.== İki üç seviyelik aktarım çoğu zaman sorun değildir ve veriyi izlemeyi kolaylaştırır.

## Cevap

### Neden sorun olabilir?

`user` tipine bir alan eklediğinde ya da adını değiştirdiğinde dört dosyaya dokunursun. Ara bileşenler de ilgisiz bir veriye bağlanır, tek başına kullanılmaları zorlaşır.

### 1. Composition

```jsx
function Page({ user }) {
  return <Layout header={<Header avatar={<Avatar user={user} />} />} />
}

function Layout({ header, children }) {
  return <><div className="top">{header}</div><main>{children}</main></>
}

function Header({ avatar }) {
  return <header><Logo />{avatar}</header>
}
```

`Layout` ve `Header` artık `user`’ı bilmez. Yalnızca verilen elementi yerleştirirler.

### 2. State’i yaklaştır

Veriyi yalnızca `Avatar` kullanıyorsa belki de orada okunmalı. Sunucu verisinde TanStack Query ile `useUser()` çağırmak yeter, aynı anahtar tek istek atar.

### 3. Context

Veri **çok sayıda** uzak bileşene gidiyor ve seyrek değişiyorsa uygundur: oturum, tema, dil.

### 4. Store

Sık değişen ve uzak bileşenlerin paylaştığı istemci verisi için Zustand ya da Redux.

### Karar

| Durum | Çözüm |
|---|---|
| 2-3 seviye, tek tüketici | Olduğu gibi bırak |
| Ara bileşenler yalnızca yerleşim | Composition |
| Çok tüketici, seyrek değişim | Context |
| Çok tüketici, sık değişim | Store |
| Sunucu verisi | Query cache |

==Açık prop’lar verinin nereden geldiğini gösterir, context bunu gizler.== Seçerken bu bedeli de söyle.

## Aklında kalsın

- Sorun uzunluk değil, ilgisiz bileşenlerin bağımlı hale gelmesidir.
- Önce composition.
- Context seyrek değişen, yaygın veri içindir.

## Tuzaklar

- İki seviyelik aktarım için global store kurmak.

## Devamı sorulabilir

- Composition bazen render sayısını da azaltır. Nasıl?
