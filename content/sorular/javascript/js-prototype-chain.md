---
id: js-prototype-chain
baslik: Prototype chain nasıl çalışır ve class onun üzerine ne ekler?
soru_en: Explain the prototype chain. What is the difference between prototype and __proto__, and what does class actually do?
konu: javascript
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["prototype","class","inheritance"]
kaynaklar: ["ios:js-prototype-chain","sbe:fe-js-prototype"]
ilgili: ["js-this-binding","fe-coding-array-object","js-mc-deep-clone"]
sahip: w2
---
## Soru

Bir nesnede olmayan `speak` metodu nasıl bulunur? `prototype` ile `__proto__` farkını söyle. Sonra `class` sözdiziminin arkada ne yaptığını anlat.

## İpuçları

1. `d.speak()` yazdın ama `d` nesnesinin kendi `speak` alanı yok. Engine nereye bakar?
2. Her nesnenin gizli bir bağlantısı vardır. Fonksiyonların ayrıca normal bir alanı vardır. Hangisi `__proto__`, hangisi `prototype`?
3. `new Dog()` yeni nesnenin gizli bağlantısını `Dog.prototype` nesnesine kurar. `extends` iki prototype nesnesini birbirine bağlar.
4. Zinciri çiz: `d`, `Dog.prototype`, `Animal.prototype`, `Object.prototype`, `null`.

## Kısa cevap

Her nesnenin başka bir nesneye gizli bir bağlantısı vardır. ==Aranan alan nesnede yoksa engine bu bağlantıyı izleyerek yukarı çıkar, `null` görünce durur.== `class` aynı mekanizmayı kurar: metotlar `prototype` nesnesine gider, `extends` zinciri bağlar.

## Cevap

### İki ayrı şey

- **`[[Prototype]]`:** her nesnenin gizli bağlantısı. `Object.getPrototypeOf(obj)` ile okunur. `obj.__proto__` eski erişim yoludur, yeni kodda kullanma.
- **`Fn.prototype`:** fonksiyonların normal bir alanı. `new Fn()` ile üretilen nesnelerin bağlanacağı nesnedir.

### Zinciri kodda gör

```js
class Animal {
  constructor(name) { this.name = name } // nesnenin kendi alanı
  speak() { return `${this.name} ses çıkarır` } // Animal.prototype üzerinde
}
class Dog extends Animal {
  speak() { return `${super.speak()}, hav` }
}
const d = new Dog('Rex')

Object.getPrototypeOf(d) === Dog.prototype // true
Object.getPrototypeOf(Dog.prototype) === Animal.prototype // true
Object.hasOwn(d, 'name') // true, kendi alanı
Object.hasOwn(d, 'speak') // false, zincirden gelir
d.speak() // 'Rex ses çıkarır, hav'
```

```text
d -> Dog.prototype -> Animal.prototype -> Object.prototype -> null
```

`d instanceof Animal` da aynı zincire bakar: `Animal.prototype` yolda mı?

### class ne ekler?

Kalıtım modeli aynıdır ama `class` yalnızca kısaltma değildir:

- Gövdesi her zaman strict mode’dadır ve `new` olmadan çağrılamaz.
- `super` ile üst sınıfın metoduna ulaşırsın.
- `#alan` gerçekten gizlidir, dışarıdan okunamaz.
- Tanım satırından önce kullanılırsa `ReferenceError` verir.

==Java’da sınıf bir şablondur, JavaScript’te nesne doğrudan başka bir nesneden miras alır.== Zincir çalışma anında bile değiştirilebilir.

### Günlük sonuçları

- Prototype metodu bütün instance’lar arasında paylaşılır. `handle = () => {}` ise her instance için ayrı fonksiyon üretir.
- Yazma işlemi normalde zinciri değiştirmez. `d.speak = ...` nesnenin kendisine yeni alan ekler ve üsttekini gölgeler.
- `Object.create(null)` prototype’sız nesne üretir. Sözlük için kullanışlıdır, `Map` çoğu zaman daha iyidir.

### Prototype pollution

Kullanıcıdan gelen nesneyi derin birleştiren kod, `__proto__` anahtarıyla `Object.prototype` nesnesini değiştirebilir. Korunmak için `__proto__`, `constructor` ve `prototype` anahtarlarını reddet ya da `Map` kullan.

## Aklında kalsın

- Okuma zinciri izler, yazma nesnenin kendisine yapılır.
- `prototype` fonksiyonun alanı, `[[Prototype]]` nesnenin bağlantısı.
- `class` metotları `prototype` üzerine koyar.
- Dış veriyi derin birleştirirken `__proto__` anahtarını engelle.

## Tuzaklar

- `prototype` ile `__proto__` terimlerini birbirinin yerine kullanmak.
- Dizi ya da nesneyi prototype üzerinde tutmak. Bütün instance’lar aynı diziyi paylaşır.

## Devamı sorulabilir

- `instanceof` başka bir iframe’den gelen dizide neden yanılır?
- Composition’ı kalıtıma ne zaman tercih edersin?
