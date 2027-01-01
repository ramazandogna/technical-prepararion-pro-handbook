---
id: react-reconciliation-keys
baslik: İlk satırı silince taslak metin neden yanlış satırda kalıyor?
soru_en: After deleting the first todo, the second row shows the first row's draft text. Why, and how does reconciliation explain it?
konu: react
zorluk: orta
onem: sart
tur: hata-bul
dakika: 5
etiketler: ["react","key","reconciliation","state"]
kaynaklar: ["ios:react-reconciliation-keys","sbe:fe-react-keys"]
ilgili: ["fe-react-vdom-reconciliation","react-state-snapshot-batching","fe-react-state-props"]
sahip: w1
---
## Soru

Her `TodoRow` kendi taslak metnini state’te tutuyor. Kullanıcı ilk satırın metnini değiştiriyor, sonra **ilk satırı siliyor**. Kalan listenin ilk satırında silinen satırın taslağı görünüyor. Neden? Nasıl düzeltirsin?

```jsx
function TodoList({ todos, onDelete }) {
  return (
    <ul>
      {todos.map((todo, i) => (
        <TodoRow key={i} todo={todo} onDelete={() => onDelete(todo.id)} />
      ))}
    </ul>
  )
}

function TodoRow({ todo, onDelete }) {
  const [draft, setDraft] = useState(todo.title)
  return (
    <li>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} />
      <button onClick={onDelete}>Sil</button>
    </li>
  )
}
```

## İpuçları

1. React listedeki eski ve yeni elemanları içeriğe bakarak mı eşleştirir, `key` değerine bakarak mı?
2. Silmeden önce key’ler 0, 1, 2. Sildikten sonra hangileri kalır?
3. Key 0 hâlâ varsa React o bileşeni yeniden kullanır. Peki içindeki `draft` ne olur?
4. `useState(todo.title)` prop’u yalnızca ilk render’da okur. Key’i konuma değil veriye bağla.

## Kısa cevap

Index key, state’i elemana değil sıraya bağlar. İlk eleman silinince ikinci todo key 0’ı alır ve React eski ilk satırın bileşenini state’iyle birlikte yeniden kullanır. ==Çözüm, veriden gelen kararlı bir kimlik kullanmaktır: `key={todo.id}`.==

## Cevap

### Adım adım ne oluyor?

```text
Silmeden önce            Sildikten sonra
key 0  A  draft "A!"     key 0  B  draft "A!"   (bileşen 0 yeniden kullanıldı)
key 1  B  draft "B"      key 1  C  draft "B"    (bileşen 1 yeniden kullanıldı)
key 2  C  draft "C"      key 2 yok              (bileşen 2 kaldırıldı)
```

React’e göre silinen satır ilk satır değil, son satırdır. `todo` prop’u güncellenir ama `draft` state’i eski kalır, çünkü `useState` başlangıç değerini yalnızca ilk render’da kullanır.

### Reconciliation kuralı

Reconciliation, React’in yeni element ağacını öncekiyle karşılaştırmasıdır:

- ==Aynı tip ve aynı key: bileşen ve state’i korunur, prop’lar güncellenir.==
- Farklı tip ya da farklı key: eskisi kaldırılır, yenisi sıfırdan kurulur.

### Düzeltme

```jsx
{todos.map((todo) => (
  <TodoRow key={todo.id} todo={todo} onDelete={() => onDelete(todo.id)} />
))}
```

Key kararlı, kardeşler arasında benzersiz ve veriden gelmiş olmalı. Verinin id’si yoksa kaydı oluştururken `crypto.randomUUID()` ile bir tane ver. Render sırasında üretme.

### Index ne zaman kabul edilir?

Liste hiç sıralanmıyor, filtrelenmiyor, başına veya ortasına eleman eklenmiyor ve satırlar state tutmuyorsa index zararsızdır.

### Key’i bilerek değiştirmek

Key değişince bileşen sıfırlanır. Kullanıcı değiştiğinde formu temizlemek için effect yazmana gerek kalmaz:

```jsx
<ProfileForm key={userId} userId={userId} />
```

## Aklında kalsın

- Key, elemanın render’lar arasındaki kimliğidir.
- Index key state’i konuma bağlar.
- Aynı tip ve key korur, farklı olan sıfırlar.
- Key’i değiştirmek state sıfırlamanın temiz yoludur.

## Tuzaklar

- `key={Math.random()}` yazmak. Her render’da bütün satırlar yeniden kurulur, input odağı kaybolur.
- Key’i yalnızca konsol uyarısını susturan bir ayar sanmak.
- Bir bileşeni başka bir bileşenin içinde tanımlamak. Her render yeni bir tip üretir, alt bileşen her seferinde sıfırlanır.

## Devamı sorulabilir

- Bir bileşeni başka bir bileşenin içinde tanımlamak neden hatadır?
- Liste yalnızca sona eleman ekliyorsa index key sorun çıkarır mı?
