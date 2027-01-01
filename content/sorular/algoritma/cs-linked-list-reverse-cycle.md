---
id: cs-linked-list-reverse-cycle
baslik: Bağlı listeyi nasıl ters çevirir, döngüyü O(1) bellekle nasıl bulursun?
soru_en: Reverse a singly linked list in place, then detect a cycle using O(1) extra space.
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["linked-list","fast-slow-pointers"]
kaynaklar: ["ios:cs-linked-list-reverse-cycle"]
ilgili: ["be-dsa-list","js-mc-lru-cache"]
sahip: w2
---
## Soru

`type ListNode = { val: number; next: ListNode | null }` veriliyor.

1. Tek yönlü bağlı listeyi yerinde ters çevir.
2. Listede döngü olup olmadığını O(1) ek bellekle bul.

## İpuçları

1. `curr.next` üzerine yazdığın anda neyi kaybedersin?
2. Üç referans tut: `prev`, `curr` ve kaydedilmiş `next`.
3. Döngü için biri tek, diğeri iki adım giden iki işaretçi kullan. Döngü varsa hızlı olan yavaştan kaçabilir mi?

## Kısa cevap

Ters çevirirken sıradaki düğümü saklar, oku geriye çevirir ve ilerlerim, sonda `prev` yeni baştır. ==Döngüde hızlı işaretçi her turda farkı bir kapatır, bu yüzden yavaşla mutlaka buluşur.== İkisi de O(n) zaman, O(1) bellek kullanır.

## Cevap

### Ters çevirme

```ts
type ListNode = { val: number; next: ListNode | null }

function reverse(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null
  let curr = head
  while (curr) {
    const next: ListNode | null = curr.next // önce sakla
    curr.next = prev
    prev = curr
    curr = next
  }
  return prev
}
```

```text
null <- 1    2 -> 3     prev=1, curr=2
null <- 1 <- 2    3     prev=2, curr=3
null <- 1 <- 2 <- 3     prev=3, curr=null
```

Boş liste `null`, tek düğüm kendisi döner. Ek kontrol gerekmez.

### Döngü: Floyd algoritması

```ts
function hasCycle(head: ListNode | null): boolean {
  let slow = head
  let fast = head
  while (fast && fast.next) {
    slow = slow!.next
    fast = fast.next.next
    if (slow === fast) return true
  }
  return false
}
```

Döngü yoksa hızlı işaretçi sona varır. Ziyaret edilen düğümleri `Set`’e koymak da çalışır ama O(n) bellek ister.

### Döngünün başı

Buluşmadan sonra bir işaretçiyi başa al, ikisini de birer adım ilerlet. ==Yeniden buluştukları düğüm döngünün başlangıcıdır.==

### İlgili kalıplar

- **Orta düğüm:** hızlı sona varınca yavaş ortadadır.
- **Sondan n. düğüm:** aralarında n adım olan iki işaretçi.
- **Baş değişebiliyorsa:** sahte bir baş düğüm (dummy head) koy, özel durum kalkar.

Günlük JavaScript’te bağlı liste az yazılır. LRU cache, `Map` ile çift yönlü bağlı listeyi birleştirdiği için istisnadır.

## Aklında kalsın

- Üzerine yazmadan önce `next`’i sakla.
- `prev` yeni baştır.
- `fast && fast.next` kontrolü sırayla yapılır.
- Dummy head özel durumları kaldırır.

## Tuzaklar

- `head` döndürmek. O artık son düğümdür.
- Düğümleri `val` ile karşılaştırmak. Aynı değer iki düğümde olabilir.

## Devamı sorulabilir

- Ters çevirmeyi recursive yazarsan bellek ne olur?
- İki listenin kesiştiği düğümü nasıl bulursun?
