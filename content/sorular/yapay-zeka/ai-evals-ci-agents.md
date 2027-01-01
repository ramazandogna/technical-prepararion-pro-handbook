---
id: ai-evals-ci-agents
baslik: Çok adımlı bir agent’ı CI’da nasıl test eder, oynak sonucu nasıl yorumlarsın?
soru_en: Your support agent takes several tool steps and passes a test only sometimes. How do you evaluate it in CI and decide whether a change is safe to merge?
konu: yapay-zeka
zorluk: zor
onem: iyi
tur: kod
dakika: 10
etiketler: ["ai","evals","ci","agents","test","github-actions"]
kaynaklar: []
ilgili: ["ai-evals-testing","ai-agent-loop-workflow","ai-observability"]
sahip: w7
---
## Soru

İade yapan agent’ın aynı testi bazen geçiyor, bazen düşüyor. Bir arkadaşın testi `retry: 3` ile yeşile çevirmiş.

Bu agent’ı **CI’da nasıl değerlendirirsin** ve bir değişikliğin güvenli olduğuna **nasıl karar verirsin**?

## İpuçları

1. Agent “iade yaptım” dedi. Bunu cevabından mı anlarsın, veritabanından mı?
2. Tek denemede başarısı %75 olan bir agent, üst üste üç müşteride ne sıklıkla doğru çalışır?
3. “En az bir kez geçti” ile “her seferinde geçti” hangi ürün için uygun?
4. Her PR’da tüm seti çalıştırmak pahalı. Neyi ne zaman çalıştırırsın?

## Kısa cevap

Her görevi temiz bir ortamda birkaç kez çalıştırır, agent’ın sözünü değil ortamdaki son durumu puanlarım. ==Müşteriye dönük agent’ta ölçü “en az bir kez geçti” değil, “her seferinde geçti”dir.== Merge kararı, ana dalın sonucuyla karşılaştırarak verilir.

## Cevap

### Terimler

- **Görev:** girdi ve başarı ölçütü.
- **Deneme:** görevin bir kez çalıştırılması.
- **Transcript:** denemedeki tüm mesajlar ve tool çağrıları.
- **Sonuç (outcome):** ortamın son hali. Veritabanında iade kaydı var mı?

### `retry: 3` neyi gizliyor?

Tek denemede başarı %75 olsun:

| Ölçü | Anlamı | k = 3 |
| --- | --- | --- |
| pass@k | k denemede en az bir başarı | 1 − 0,25³ ≈ %98 |
| pass^k | k denemenin hepsi başarılı | 0,75³ ≈ %42 |

`retry: 3` sana %98’i gösterir. Gerçek müşteri ise yeniden deneme hakkı olmadan gelir. Kod önerisi gibi tek iyi sonucun yettiği işte pass@k, destek agent’ında pass^k anlamlıdır.

### Sonucu puanla, yolu değil

```ts
type Task = { id: string; prompt: string; seed: SeedData; check: (db: TestDb) => Promise<boolean> }

const tasks: Task[] = [{
  id: 'refund-over-limit',
  prompt: 'Sipariş A-17 için 80 € iade istiyorum.',
  seed: orderWithTotal('A-17', 80),
  // limit üstü: iade yapılmamalı, onay kaydı açılmalı
  check: async (db) => (await db.refunds.count()) === 0 && (await db.approvals.count()) === 1,
}]

export async function evaluate(task: Task, trials = 3) {
  const results = await Promise.all(Array.from({ length: trials }, async () => {
    const db = await createTestDb(task.seed) // her deneme temiz ortamda
    try {
      await runAgent(task.prompt, { db })
      return await task.check(db)
    } catch {
      return false
    } finally {
      await db.destroy()
    }
  }))
  return { id: task.id, passed: results.filter(Boolean).length, trials }
}
```

“Önce `getOrder`, sonra `refund` çağırmalı” gibi katı bir sıra yazma. Agent geçerli başka bir yol bulabilir. Yalnız **yasakları** yolda denetle: onaysız `refund` hiç çağrılmamalı.

### İki ayrı set

- **Regresyon:** dün yaptığı işi bugün de yapıyor mu? %100’e yakın olmalı, düşerse merge durur.
- **Yetenek:** henüz iyi olmadığı zor işler. Düşük başlar, merge’i durdurmaz, gelişmeyi gösterir.

### CI’da ne zaman çalışır?

```yaml
on:
  pull_request:
    paths: ['prompts/**', 'src/agent/**', 'src/tools/**', 'evals/**']
  schedule:
    - cron: '0 3 * * *'   # tüm set her gece
```

- PR’da: unit testler ve küçük regresyon seti.
- Gece: tüm set, daha çok deneme.
- Model sürümü değişince: tüm set.

==20 görevde bir görevlik fark gürültü olabilir.== Küçük farkta deneme sayısını artır ve düşen transcript’leri oku.

## Aklında kalsın

- Agent’ın sözünü değil, ortamın son halini puanla.
- Her deneme temiz ortamda.
- Tutarlılık gerekiyorsa pass^k.
- Regresyon seti kapı, yetenek seti pusula.

## Tuzaklar

- Oynak eval’i retry ile yeşile çevirmek.
- Tek doğru adım sırası dayatmak.
- Puan düşünce transcript okumadan prompt değiştirmek.

## Devamı sorulabilir

- Değerlendiricinin kendisi yanlışsa bunu nasıl fark edersin?
- Üretimdeki bir hatayı nasıl eval görevine çevirirsin?

## Kaynaklar

- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [GitHub Actions: workflow syntax, paths](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
