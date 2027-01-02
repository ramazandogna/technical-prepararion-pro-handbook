import { t } from '@/alan/dil'
/** Görünüm seçenekleri: kurulum ve Ayarlar aynı listeyi kullanır, kayıt okunurken de buna göre denetlenir. */
export const PALET = {
  rei: t('Rei'),
  nord: t('Nord'),
  dracula: t('Dracula'),
  catppuccin: t('Catppuccin'),
  solarized: t('Solarized'),
  gruvbox: t('Gruvbox'),
  'tokyo-night': t('Tokyo Night'),
  'rose-pine': 'Rosé Pine',
  sakura: t('Sakura'),
  matcha: t('Matcha'),
}
export const YUZEY = { cam: t('Cam'), sade: t('Sade'), yumusak: t('Yumuşak'), sert: t('Sert') }
export const GORUNUM = { sistem: t('Cihaza göre'), acik: t('Açık'), koyu: t('Koyu') }
export const VAKIT = { oto: t('Saate göre'), sabah: t('Sabah'), ogle: t('Gündüz'), aksam: t('Akşam'), gece: t('Gece') }
export const DUVAR = {
  dag: t('Kapadokya'),
  sehir: t('İstanbul'),
  ankara: t('Ankara'),
  deniz: t('İzmir'),
  kirsehir: t('Kırşehir'),
  dalga: t('Şanlıurfa'),
}
export const DOCK = { buyutec: t('Büyüteç'), dalga: t('Dalga'), yay: t('Yay'), egil: t('Eğilme'), isik: t('Işık'), sakin: t('Sakin') }
export const DOCK_NOT: Record<keyof typeof DOCK, string> = {
  buyutec: t('Yaklaştıkça büyür, komşular yer açar'),
  dalga: t('Simgeler sırayla yükselir'),
  yay: t('Üstüne gelince yerinden zıplar'),
  egil: t('Simge sana doğru döner'),
  isik: t('Işık seninle gezer, gerisi kararır'),
  sakin: t('Kımıldamaz, yalnızca zemini parlar'),
}
export const YAZI = { sistem: t('Cihazın yazısı'), inter: t('Inter'), okunakli: t('Atkinson'), kitap: t('Source Serif') }
export const YAZI_NOT: Record<keyof typeof YAZI, string> = {
  sistem: t('Mac’te San Francisco, en tanıdık olanı'),
  inter: t('Ekran için çizilmiş, düz ve net'),
  okunakli: t('Harfleri karışmaz, göz yormaz'),
  kitap: t('Kitap gibi, uzun okumaya uygun'),
}
export const BOY = { kucuk: t('Küçük'), normal: t('Normal'), buyuk: t('Büyük'), cokbuyuk: t('Çok büyük') }

export const ciftler = <K extends string>(o: Record<K, string>) => Object.entries(o) as [K, string][]
