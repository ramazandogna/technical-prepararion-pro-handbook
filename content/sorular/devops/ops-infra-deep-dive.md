---
id: ops-infra-deep-dive
baslik: Kurduğun altyapıyı anlat: kod laptop’tan üretime nasıl ulaştı?
soru_en: Walk me through how code got from a developer’s laptop to production, how you knew it was healthy, and what you would change today.
konu: devops
zorluk: zor
onem: iyi
tur: proje
dakika: 8
etiketler: ["infrastructure","docker","ci-cd","ownership","incident"]
kaynaklar: ["ios:ops-infra-deep-dive"]
ilgili: ["ops-cicd-pipeline-design","ops-linux-incident-ssh","beh-dd-accessibility-platform","adr-mimari-karar"]
sahip: w6
---
## Soru

“Erişilebilirlik platformunun altyapısını sen kurmuşsun. Kodun geliştiricinin bilgisayarından üretime nasıl ulaştığını, sistemin sağlıklı olduğunu nereden bildiğini ve bugün neyi değiştireceğini anlat.”

## İpuçları

1. Yolu çiz: repo, CI, paket, sunucu, trafik.
2. Somut bir olay ya da geri dönüş hikâyen hazır olsun.
3. Neyi sen kurdun, neyi devraldın, ölçek gerçekten neydi?
4. Her araç için “neden bu?” sorusuna bir cümlelik cevabın var mı?

## Kısa cevap

Bağlamı ve gerçek ölçeği söyler, repo’dan trafiğe kadar yolu çizer, sağlığı nasıl izlediğimi ve bir olayı anlatırım. Sonra bilinçli ödünleşimleri ve bugün değiştireceklerimi sıralarım. ==Ölçeği büyütme, kararın nedenini anlat.==

## Cevap

### 6-8 dakikalık plan

| Süre | Bölüm | Söyleyeceğin |
|---|---|---|
| 30 sn | Bağlam | Ürün, ekip, rolün, gerçek ölçek |
| 2 dk | Üretime giden yol | Aşağıdaki şema |
| 1 dk | Sağlık | Neye bakarak “çalışıyor” dediğin |
| 2 dk | Bir olay | Belirti, inceleme, kök neden, önlem |
| 1 dk | Ödünleşim | Bilerek basit bıraktığın şey |
| 1 dk | Bugün | Değiştireceğin üç şey |

### Çizmen gereken yol

```text
branch -> PR + review -> CI: lint, test, image build -> registry
   -> sunucu: image çek, migration, container yenile
   -> Nginx + TLS -> API -> PostgreSQL, Redis -> worker'lar
```

Her okun altına **gerçekte** ne olduğunu yaz. Image CI’da mı üretiliyordu, sunucuda mı? Secret sunucuya nasıl geldi? Migration’ı kim çalıştırdı? Takip soruları buralardan gelir.

### Sağlık ve işletme

- Uptime kontrolü, health check, log, hata takibi, alarm.
- Geri dönüş: önceki sürüme nasıl, kaç dakikada?
- Yedek: hangi sıklıkta ve **geri yüklemeyi hiç denedin mi?** Denenmemiş yedek, yedek sayılmaz.

### Olay anlatımı

```text
belirti      ne zaman, kim fark etti?
inceleme     hangi komut ya da grafik, neyi eledin?
kök neden    bir cümle
düzeltme     o gün ne yaptın?
önlem        tekrarını ne engelliyor?
```

Elindeyse sayı ver: kesinti kaç dakika sürdü, kaç dakikada fark edildi. Hatırlamıyorsan uydurma.

### Ödünleşimi sahiplen

Örnek kalıp: “Kubernetes yerine tek sunucu ve Docker Compose seçtim, çünkü müşteri sayımız azdı ve altyapıya bakan tek kişiydim. Kesintisiz dağıtım ve otomatik ölçekleme zorunlu olsaydı taşınırdım.” Böylece hem seçimi hem de değişme koşulunu söylemiş olursun.

### Bugün neyi değiştirirdin?

SHA etiketli image ve registry, otomatik rollback, secret manager, Terraform ile kod olarak altyapı, merkezi log ve metrik, üretime benzeyen staging, yazılı runbook. Hepsini sayma; en büyük riski azaltan üçünü seç ve nedenini söyle.

### Bilmediğin sorulursa

“Kesintisiz dağıtımı nasıl yaptınız?” Yapmadıysan söyle, sonra nasıl yapacağını anlat. ==Açık bir “yapmadık, şöyle yapardım”, belirsiz bir iddiadan güçlüdür.==

## Aklında kalsın

- Bağlam, yol, sağlık, olay, ödünleşim, bugün.
- Her araç için bir neden.
- Ölçek ve sahiplik konusunda dürüstlük.
- Yedeği geri yükleyerek sına.

## Tuzaklar

- Araç listesi sayıp nedenlerini söylememek.
- İkinci soruda açığa çıkacak ölçek ya da sahiplik iddiası.

## Devamı sorulabilir

- En büyük işletme riski neydi, nasıl azalttın?
- Veritabanını nasıl yedekledin, geri yüklemeyi denedin mi?
