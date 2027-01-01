---
id: be-test-git
baslik: Git’te merge mi rebase mi, takımda hangi branch stratejisi?
soru_en: What is the difference between merge and rebase, and which branching strategy and review practices would you use in a team?
konu: test
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["git","rebase","branching","code-review"]
kaynaklar: ["sbe:be-test-git"]
ilgili: ["test-code-review","ops-cicd-pipeline-design"]
sahip: w3
---
## Soru

Üç gündür çalıştığın dal `main`’in gerisinde kaldı. Merge mi, rebase mi? Hangi durumda rebase yapmazsın? Takımda nasıl bir branch stratejisi önerirsin? Ana dala giren hatalı commit’i nasıl geri alırsın?

## İpuçları

1. Biri geçmişi olduğu gibi tutar, öbürü commit’leri yeniden yazar. Hash’lere ne olur?
2. Yeniden yazdığın commit’leri başkası da çekmişse onun dalı ne olur?
3. Paylaşılan dalda geçmişi silmek yerine hatayı tersine çeviren yeni bir commit atabilir misin?

## Kısa cevap

Merge geçmişi korur ve birleştirme commit’i ekler, rebase commit’leri yeni tabana yeniden yazar. ==Yalnızca benim kullandığım dalda rebase yapar, paylaşılan dalın geçmişini asla yeniden yazmam.== Varsayılanım kısa ömürlü dallar, küçük PR ve yarım işi gizleyen feature flag.

## Cevap

### Farkı gör

```text
başlangıç        A---B---C  main
                  \
                   D---E    feature

merge            A---B---C---M
                  \         /
                   D---E---/

rebase           A---B---C---D'---E'
```

`D'` ile `D` aynı değişikliği taşır ama farklı commit’tir, hash’i değişmiştir.

| | Merge | Rebase |
|---|---|---|
| Geçmiş | Olduğu gibi | Doğrusal, yeniden yazılmış |
| Çakışma | Bir kez çözülür | Her commit’te çözülebilir |
| Paylaşılan dalda | Güvenli | Hayır |

### Günlük akış

```bash
git fetch origin
git rebase origin/main            # kendi dalında
# çakışma: dosyayı düzelt, git add, git rebase --continue
# vazgeçmek için: git rebase --abort
git push --force-with-lease       # yalnızca kendi dalına
```

`--force-with-lease`, uzaktaki dal senin son gördüğünden farklıysa push’u reddeder. `--force` başkasının commit’ini sessizce siler. Arka planda `git fetch` çalıştıran bir araç bu korumayı zayıflatır, `--force-if-includes` eklemek kapatır.

### Geri alma

```bash
git revert <sha>        # paylaşılan dal: tersini yapan yeni commit
git reset --hard <sha>  # yalnızca lokal: geçmişi ve kaydedilmemiş değişikliği siler
git reflog              # "commit'im kayboldu" anında eski hash'i bulur
```

==`main`’de `revert`, lokalde `reset`.==

### Strateji

- **Trunk-based:** Dallar bir iki gün yaşar, sık birleşir, yarım özellik flag arkasında durur. Güçlü CI ister.
- **GitHub Flow:** `main` her an yayınlanabilir, her iş bir dal ve PR. Çoğu web ekibine yeter.
- **Git Flow:** `develop`, `release` ve `hotfix` dalları. Aynı anda birden çok sürüm destekleyen üründe anlamlı, sürekli yayınlanan web uygulamasında ağır.

### PR alışkanlıkları

Küçük değişiklik, “ne ve neden” açıklaması, insan bakmadan önce yeşil CI. Squash merge, PR’ı `main`’de tek commit yapar ve geri almayı kolaylaştırır.

## Aklında kalsın

- Rebase = yeni hash.
- Paylaşılan geçmiş yeniden yazılmaz.
- `--force-with-lease`, `--force` değil.
- Kısa dal, az çakışma.

## Tuzaklar

- Başkasının da çalıştığı dalda rebase yapıp force push etmek.
- Haftalarca birleştirilmeyen dal tutmak.

## Devamı sorulabilir

- Hatayı getiren commit’i yüzlerce commit arasında nasıl bulursun?
- Bir merge commit’i revert ettikten sonra dalı yeniden birleştirmek neden sorun çıkarır?
