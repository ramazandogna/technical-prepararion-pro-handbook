# İçerik sözleşmesi

Uygulama bir çalışma kılavuzudur: kişi soruyu açar, cevabını yazar, sonra cevaba bakar ve "Öğrendim" der. Cevap notlanmaz.

Her soru tek dosyadır: `content/sorular/<konu>/<id>.md`. Tam örnek: `content/sorular/react/react-state-snapshot-batching.md`.
Denetim: `node scripts/icerik-kontrol.mjs w1`

## Kaynak ve birleştirme

- `content/kaynak/` ham yedektir, değiştirilmez. Her sahibin soruları `content/kaynak/<sahip>.json` içindedir.
- **Hiçbir kaynak kaybolmaz.** Sahibin her `kaynak` değeri tam bir sorunun `kaynaklar` listesinde yer alır.
- Aynı şeyi soran iki kaynak tek soruda birleşir; ikisindeki doğru ve yararlı her bilgi (örnek kod, ipucu, senaryo, tuzak) korunur.
- Tek soru birden çok bağımsız konu soruyorsa bölünebilir; kaynak yalnız ana soruya yazılır.
- `ios:` kaynağı varsa yeni `id` odur: kullanıcı ilerlemesi bu anahtarla tutulur. Yalnız `sbe:` varsa onun id'si kullanılır.
- Depo belgelerinden gelen sorunun kaynağı `repo:<yol>` biçimindedir.
- Yalnızca kendi kaynaklarından dosya üret. Başka sahibin dosyasına dokunma; çakışan konu görürsen raporuna yaz.

## Alanlar

| Alan | Değer |
|---|---|
| `baslik` | Gerçek bir soru, en çok 90 karakter |
| `soru_en` | Mülakatçının soracağı İngilizce tek cümle ya da iki cümle |
| `konu` | Klasör adı: react, nextjs, vue, javascript, typescript, algoritma, tarayici, frontend, test, guvenlik, java, spring, eszamanlilik, tasarim-kaliplari, isletim-sistemi, bilgisayar-mimarisi, derleyiciler, backend, veritabani, ag, sistem-tasarimi, devops, yapay-zeka, davranis, mulakat-sureci, japonya |
| `zorluk` | kolay, orta, zor |
| `onem` | sart (mülakatta çok sorulur), iyi, ek |
| `tur` | kavram, kod, cikti, hata-bul, karsilastirma, tasarim, davranis, proje |
| `dakika` | Sesli cevap ya da çözüm için gerçekçi süre |
| `etiketler` | JSON listesi; teknoloji adları küçük harfle: react, mongodb, postgresql, spring... |
| `ilgili` | JSON listesi, 0-4 soru id'si |
| `sahip` | w1 … w7 |

## Bölümler (bu sırayla)

`## Soru`, `## İpuçları` (3-5 madde, her biri bir öncekinden daha yakın), `## Kısa cevap` (en çok 3 cümle, 30 saniyede söylenir),
`## Cevap` (`###` başlıklarıyla adım adım), `## Aklında kalsın` (3-5 madde). İsteğe bağlı: `## Tuzaklar`, `## Devamı sorulabilir`.

- `==metin==` en önemli cümleyi vurgular; dosyada 1-6 tane, her biri en çok bir cümle.
- Anlatımı güçlendiren her yerde kısa, çalışan kod ver. Kodda dil belirt: jsx, tsx, ts, js, vue, java, sql, html, css, bash, json, yaml, text.
- Görsel: `![açıklama](img/<dosya>)`.

## Dil

- Türkçe anlatım, yerleşik İngilizce terimler çevrilmez: state, render, closure, index, thread, bean, cache. Kod içindeki adlar İngilizce.
- Kısa, düz cümle. Her cümle bilgi taşır. "Önemli bir kavramdır", "günümüzde" gibi dolgu yok. Uzun tire (—) kullanma.
- Terimi ilk geçtiği yerde birkaç kelimeyle açıkla. Okuyan kişi 2-3 yıl deneyimli bir full stack geliştirici.

## Doğruluk

- Kaynağa körü körüne güvenme. Sürüme bağlı her bilgiyi (React, Next, Vue, Node, Java, Spring Boot, PostgreSQL, MongoDB, TypeScript, model ve araç adları) resmi belgeden denetle. Bugün Ocak 2027.
- Doğrulayamadığın iddiayı yazma. Sayı, istatistik, kişi ya da deneyim uydurma.
