/** Görünüm seçenekleri: kurulum ve Ayarlar aynı listeyi kullanır, kayıt okunurken de buna göre denetlenir. */
export const PALET = {
  rei: 'Rei',
  nord: 'Nord',
  dracula: 'Dracula',
  catppuccin: 'Catppuccin',
  solarized: 'Solarized',
  gruvbox: 'Gruvbox',
  'tokyo-night': 'Tokyo Night',
  'rose-pine': 'Rosé Pine',
  sakura: 'Sakura',
  matcha: 'Matcha',
}
export const YUZEY = { cam: 'Cam', sade: 'Sade', yumusak: 'Yumuşak', sert: 'Sert' }
export const GORUNUM = { sistem: 'Cihaza göre', acik: 'Açık', koyu: 'Koyu' }
export const VAKIT = { oto: 'Saate göre', sabah: 'Sabah', ogle: 'Gündüz', aksam: 'Akşam', gece: 'Gece' }
export const DUVAR = { dag: 'Dağlar', deniz: 'Deniz', sehir: 'Şehir', dalga: 'Dalgalar', sade: 'Sade' }
export const DOCK = { buyutec: 'Büyüteç', dalga: 'Dalga', yay: 'Yay', egil: 'Eğilme', isik: 'Işık', sakin: 'Sakin' }
export const DOCK_NOT: Record<keyof typeof DOCK, string> = {
  buyutec: 'Yaklaştıkça büyür, komşular yer açar',
  dalga: 'Simgeler sırayla yükselir',
  yay: 'Üstüne gelince yerinden zıplar',
  egil: 'Simge sana doğru döner',
  isik: 'Işık seninle gezer, gerisi kararır',
  sakin: 'Kımıldamaz, yalnızca zemini parlar',
}
export const YAZI = { sistem: 'Cihazın yazısı', inter: 'Inter', okunakli: 'Atkinson', kitap: 'Source Serif' }
export const YAZI_NOT: Record<keyof typeof YAZI, string> = {
  sistem: 'Mac’te San Francisco, en tanıdık olanı',
  inter: 'Ekran için çizilmiş, düz ve net',
  okunakli: 'Harfleri karışmaz, göz yormaz',
  kitap: 'Kitap gibi, uzun okumaya uygun',
}
export const BOY = { kucuk: 'Küçük', normal: 'Normal', buyuk: 'Büyük', cokbuyuk: 'Çok büyük' }

export const ciftler = <K extends string>(o: Record<K, string>) => Object.entries(o) as [K, string][]
