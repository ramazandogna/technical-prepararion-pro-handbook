---
id: fe-cs-git
baslik: Merge mi rebase mi, main’deki hatalı commit’i nasıl geri alırsın?
soru_en: What is the difference between git merge and rebase? Which branching strategy do you use, and how do you undo a bad commit?
konu: devops
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["git","merge","rebase","branching","workflow"]
kaynaklar: ["sbe:fe-cs-git"]
ilgili: ["be-test-git","fe-cs-ci-cd","test-code-review"]
sahip: w6
---
## Soru

`merge` ile `rebase` farkını geçmiş üzerinde göster. Hangi dal stratejisini kullanırsın? Yanlış commit’i üç durumda nasıl geri alırsın: henüz push edilmemiş, `main`’e girmiş, kaybolmuş?

## İpuçları

1. Biri geçmişi korur, diğeri yeniden yazar. Commit hash’i hangisinde değişir?
2. Başkalarının da kullandığı dalda hash değişirse onlara ne olur?
3. Ortak dalda hatayı silmek yerine tersini uygulamak neden daha güvenli?
4. `reset --hard` ile giden commit gerçekten silindi mi?

## Kısa cevap

Merge iki dalı birleştirme commit’iyle bağlar ve geçmişi korur, rebase commit’lerini hedefin ucuna yeniden yazar. ==Başkalarının kullandığı dalda rebase yapılmaz.== `main`’deki hata `git revert` ile, yereldeki hata `git reset` ile geri alınır.

## Cevap

### Geçmiş nasıl görünür?

```text
başlangıç      A---B---C  main
                \
                 D---E    feature

merge          A---B---C---M          M iki ebeveynli, D ve E aynı kalır
                \         /
                 D-------E

rebase         A---B---C---D'---E'    D ve E yeniden yazıldı, hash'ler yeni
```

| | Merge | Rebase |
|---|---|---|
| Geçmiş | Gerçekte olduğu gibi | Doğrusal, okunaklı |
| Hash | Değişmez | Değişir |
| Çakışma | Bir kez çözülür | Her commit’te çözülebilir |
| Uygun yer | Ortak dal | Yalnız senin feature dalın |

### Günlük akış

```bash
git switch -c feature/search origin/main
# ... commit'ler
git fetch origin && git rebase origin/main   # kendi dalını güncelle
git rebase -i HEAD~3                         # PR'dan önce commit'leri toparla
git push --force-with-lease                  # rebase sonrası, yalnız kendi dalına
```

==`--force` yerine `--force-with-lease` kullan: uzak dal senin bildiğinden farklıysa push reddedilir.== Böylece başkasının commit’ini ezmezsin. Aynı dalda `fetch` yaptıysan koruma zayıflar, çünkü bildiğin son durum da güncellenmiş olur.

### Dal stratejisi

- **Trunk-based**: kısa ömürlü dal, küçük PR, bir iki günde `main`. Bitmemiş iş feature flag arkasında kalır. Sık dağıtan web ekipleri için uygundur.
- **GitFlow**: `develop`, `release`, `hotfix` dalları. Aynı anda birkaç sürümü destekleyen ürünlerde (kütüphane, mobil, kurulan yazılım) anlamlıdır.

Squash merge, PR’ı `main`’de tek commit yapar. Geri almak kolaylaşır, ara adımlar `main` geçmişinde görünmez.

### Geri alma

```bash
# 1. Push edilmedi
git reset --soft HEAD~1      # commit gider, değişiklikler staged kalır
git commit --amend           # yalnız son commit'i düzelt

# 2. main'e girdi: tersini uygulayan yeni commit
git revert <sha>
git revert -m 1 <merge-sha>  # merge commit'i ise ana hattı belirt

# 3. Kayboldu
git reflog                   # HEAD'in gezdiği yerler
git switch -c kurtarma <sha>
```

`reset --hard` commit’i hemen yok etmez, yalnız dalın ucunu taşır. Commit reflog’da haftalarca bulunur. **Commit edilmemiş** değişiklik ise geri gelmez.

### Secret push ettin

Revert yetmez, geçmişte durur. Önce anahtarı değiştir, sonra gerekirse geçmişi temizle.

## Aklında kalsın

- Merge korur, rebase yeniden yazar.
- Ortak dalda `revert`, kendi dalında `reset`.
- `--force-with-lease`.
- Kayıp commit için `reflog`.

## Tuzaklar

- Revert edilmiş bir merge’i yeniden merge etmeye çalışmak. Git o commit’leri zaten alınmış sayar, önce revert’i revert et.
- Uzun yaşayan dal. Çakışma ve risk her gün büyür.

## Devamı sorulabilir

- Hatanın hangi commit’te başladığını nasıl bulursun? (`git bisect`)
- Çakışmayı çözerken iki tarafın niyetini nasıl anlarsın?
