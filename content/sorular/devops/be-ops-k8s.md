---
id: be-ops-k8s
baslik: Compose’tan Kubernetes’e: Pod, Deployment, Service, Gateway, HPA ne yapar?
soru_en: What are the core Kubernetes objects, and how do they map to a Docker Compose setup?
konu: devops
zorluk: orta
onem: ek
tur: kavram
dakika: 8
etiketler: ["kubernetes","deployment","service","hpa","gateway-api","yaml"]
kaynaklar: ["sbe:be-ops-k8s"]
ilgili: ["ops-health-checks","container-oom-cpu-throttling","ops-deployment-strategies","ops-docker-compose"]
sahip: w6
---
## Soru

Docker Compose ve Nginx ile çalışan bir API’n var. Bunu Kubernetes’e taşırsan hangi parçanın karşılığı ne olur? Pod, Deployment, Service, Ingress/Gateway, ConfigMap/Secret ve HPA’yı bu eşleme üzerinden anlat.

## İpuçları

1. Compose’ta container çökünce `restart` var. Makine çökünce ne olur?
2. Pod’ların IP’si sürekli değişiyorsa diğer servisler onları nasıl bulur?
3. CPU arttığında instance sayısını kim artırır, neye göre?

## Kısa cevap

Pod çalışan birimdir, Deployment istenen sayıyı ve sürüm geçişini korur, Service değişen pod’ların önünde sabit ad ve yük dağıtımı sağlar. Gateway dış trafiği içeri alır, HPA metriğe göre kopya sayısını değiştirir. ==Kubernetes’e “şunu yap” değil “durum şöyle olsun” dersin, controller’lar farkı kapatır.==

## Cevap

### Eşleme

| Compose + Nginx | Kubernetes |
|---|---|
| container | Pod (bir ya da birkaç container, ortak IP) |
| `services.api`, `--scale` | Deployment → ReplicaSet → Pod |
| servis adı ile DNS | Service |
| Nginx `server` bloğu | Gateway + HTTPRoute ya da Ingress |
| `environment`, `env_file` | ConfigMap, Secret |
| named volume | PersistentVolumeClaim |
| `healthcheck` | liveness, readiness, startup probe |
| elle ölçekleme | HorizontalPodAutoscaler |

```text
internet -> Gateway -> HTTPRoute -> Service api -> pod 1, pod 2, pod 3
                                                   ^ Deployment 3 kopyayı korur
```

### Örnek

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: api }
spec:
  replicas: 3
  selector: { matchLabels: { app: api } }
  strategy:
    rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }
  template:
    metadata: { labels: { app: api } }
    spec:
      containers:
        - name: api
          image: ghcr.io/acme/api:3f9a1c2
          ports: [{ containerPort: 3000 }]
          envFrom:
            - configMapRef: { name: api-config }
            - secretRef: { name: api-secrets }
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits: { memory: 512Mi }
          readinessProbe:
            httpGet: { path: /readyz, port: 3000 }
---
apiVersion: v1
kind: Service
metadata: { name: api }
spec:
  selector: { app: api }
  ports: [{ port: 80, targetPort: 3000 }]
```

`maxUnavailable: 0` ile yeni pod hazır olmadan eskisi kapanmaz. Hazır olmayı readiness belirler, yani probe yoksa kesintisiz geçiş de yoktur.

### requests ve limits

- **request**: pod’un yerleştirileceği node’u seçmek için ayrılan pay.
- **limit**: üst sınır. CPU sınırında yavaşlatılır (throttling), bellek sınırında öldürülür (OOMKilled).

Request yazmazsan node aşırı dolabilir ve baskı anında ilk atılan pod’lardan olursun.

### HPA

```text
istenen kopya = yukarı yuvarla( mevcut kopya x mevcut metrik / hedef metrik )
4 pod, CPU %90, hedef %60  ->  4 x 90/60 = 6 pod
```

Yüzde, pod’un **request** değerine göredir. CPU request yoksa CPU hedefli HPA çalışmaz. Kuyruk worker’ı için CPU yerine kuyruk uzunluğunu kullan (KEDA).

### Ingress mi, Gateway API mi?

Kubernetes projesi yeni kurulumda Gateway API’yi öneriyor. Ingress API’si donduruldu, çalışmaya devam ediyor ama yeni özellik almıyor. Ingress NGINX controller’ının bakımı Mart 2026’da sona erdi, hâlâ kullanıyorsan taşımayı planla.

### Secret gerçekten gizli mi?

Kubernetes Secret varsayılan olarak base64’tür. Erişimi RBAC ile sınırla ve encryption at rest aç.

### Teşhis

```bash
kubectl get pods
kubectl describe pod <pod>             # olaylar: image çekilemedi, probe düştü, OOMKilled
kubectl logs <pod> --previous          # çöken önceki container'ın log'u
kubectl rollout undo deployment/api    # önceki sürüme dön
```

### Gerekir mi?

Tek sunucu, birkaç servis ve küçük ekip için Compose ya da yönetilen bir container platformu daha ucuzdur. ==Kubernetes bilgisini abartma: yaptığın Compose kurulumunu bu tabloyla eşleyip neyi bilmediğini söylemek daha güçlüdür.==

## Aklında kalsın

- Deployment sayıyı, Service adresi sabitler.
- Kesintisiz geçiş readiness’e bağlı.
- CPU sınırı yavaşlatır, bellek sınırı öldürür.
- HPA yüzdesi request’e göre.

## Tuzaklar

- `latest` etiketi kullanmak. Hangi sürümün çalıştığını bilemezsin.
- Veritabanını ilk iş olarak cluster’a taşımak.

## Devamı sorulabilir

- Pod `CrashLoopBackOff` durumunda. İlk üç komutun ne?
- StatefulSet ile Deployment farkı ne?
