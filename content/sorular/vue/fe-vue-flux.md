---
id: fe-vue-flux
baslik: MVC, MVVM ve Flux arasındaki fark nedir?
soru_en: What is the difference between MVC, MVVM and Flux, and how do frontend frameworks map onto them?
konu: vue
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["mvc","mvvm","flux","mimari"]
kaynaklar: ["sbe:fe-vue-flux"]
ilgili: ["fe-react-state-props","fe-vue-state-management","react-usereducer-ne-zaman"]
sahip: w1
---
## Soru

Üç deseni veri akışı üzerinden karşılaştır. Spring MVC, Vue ve Redux hangisine oturur? `v-model` tek yönlü veri akışını bozar mı?

## İpuçları

1. Her desende sor: kullanıcı tıklayınca değişikliği kim yapar?
2. MVVM’de view ile state arasındaki eşitlemeyi sen mi yazarsın, framework mü?
3. `v-model` iki parçaya açılır: bir prop ve bir event.

## Kısa cevap

MVC’de controller isteği karşılayıp modeli günceller, MVVM’de ViewModel view’a data binding ile bağlanır. ==Flux’ta veri tek yönde döner: action, store, view.== Vue MVVM’e yakındır ama bileşenler arasında React gibi tek yönlü akış kullanır.

## Cevap

### Akışlar

```text
MVC    kullanıcı -> controller -> model -> view
MVVM   view <-> ViewModel -> model        (binding iki yönü eşitler)
Flux   view -> action -> store -> view    (tek yön)
```

### Kim nerede?

| Desen | Örnek | Eşleme |
|---|---|---|
| MVC | Spring MVC | `@Controller`, service ve entity, Thymeleaf ya da JSON |
| MVVM | Vue, Angular | Template, `setup` içindeki state, API katmanı |
| Flux | Redux, `useReducer` | `dispatch`, reducer, bileşen |

Bu eşlemeler yaklaşıktır. React tek başına bir desen dayatmaz, “UI state’in fonksiyonudur” der.

### Redux’ta bir tur

```js
function cartReducer(state = { items: [] }, action) {
  if (action.type === 'cart/added') {
    return { items: [...state.items, action.payload] }
  }
  return state
}

store.dispatch({ type: 'cart/added', payload: { id: 1 } })
// reducer yeni state üretir, abone bileşenler onu okur
```

Değişikliğin tek kapısı action olduğu için “bu değeri kim değiştirdi?” sorusunun cevabı listelenebilir. Bedeli daha çok koddur.

### `v-model` iki yönlü mü?

```vue
<PriceInput v-model="price" />
<!-- aynısı -->
<PriceInput :model-value="price" @update:model-value="price = $event" />
```

==Yazımı iki yönlüdür, akışı değildir: değer prop ile iner, istek event ile çıkar, parent kendi state’ini değiştirir.==

### Neden tek yön?

İki yönlü bağda A B’yi, B A’yı değiştirebilir ve hatanın kaynağı kaybolur. Tek yönde değişiklik hep aynı yoldan geçer. Backend’de controller, service, repository sırasını bozmamanın verdiği rahatlığa benzer.

## Aklında kalsın

- MVC: controller yönetir. MVVM: binding eşitler. Flux: tek yön.
- `v-model` bir prop ve event kısaltmasıdır.
- Tek yön, hata aramayı kolaylaştırır.

## Tuzaklar

- “React MVC’nin V’sidir” deyip bırakmak. State ve mantık da bileşende yaşar.

## Devamı sorulabilir

- REST API döndüren bir Spring uygulamasında “view” nedir?
