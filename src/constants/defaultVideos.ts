import type { VideoItem } from '../types'

const t = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`
const v = (id: string, title: string): VideoItem => ({ id, title, thumbnail: t(id) })

export const LEGACY_DEFAULT_IDS = ['58rrs0TGNlA', 'yCjJyiqpAuU', '_6HzoUcx3eo', 'e_04ZrNroTo']

export const BROKEN_DEFAULT_IDS = [
  'QKSe1yQkt3s',
  '2kR4tf9Ho5A',
  '0Al-ec1ktsM',
  'zGDdVV9JPaI',
  '0VTawvXiqXc',
  'SXyoCF8HxwE',
  'adkeGXTtnUQ',
]

export const REMOVED_DEFAULT_IDS_V2 = ['rGGZnh8W7Oo', 'esfzW2cAEfY', 'iD9YrRwJom0']

export const NILOYA_ADDITIONS_V3: VideoItem[] = [
  v('YQpYbjX5-SA', 'Niloya Şarkılar - 30 Dakika Niloya Şarkıları'),
  v('ME9lOuHuRUU', 'Niloya Şarkılar - Sobada Kestane'),
  v('mmaXM1IhJ5s', 'Niloya Şarkılar - Tatlı Tay'),
  v('-DaTfth9f3s', 'Niloya Şarkılar - Niloya Gemisi'),
  v('ux7DQ_uIGho', 'Niloya Şarkılar - Fındık Zamanı'),
  v('aDIcD1kjLLU', 'Niloya Şarkılar - Arşimet Amca Bu Ne'),
  v('4AdSVKeBIN8', 'Niloya Şarkılar - Eğlenceli Panayır'),
  v('sP5zpnawPxY', 'Niloya Şarkılar - Bir Küçük Tay'),
]

export const DEFAULT_VIDEOS: VideoItem[] = [
  ...NILOYA_ADDITIONS_V3,
  v('ENhlUwt3tyc', 'Niloya Şarkılar - Neşeli Günler'),
  v('mzieIMxgESY', 'Sevimli Dostlar - Kırmızı Balık'),
  v('-Hz8BJ7PjCA', 'Sevimli Dostlar - Ali Babanın Çiftliği'),
  v('e_fEGjhQEK0', 'Sevimli Dostlar - Otobüsün Tekerleği'),
  v('TAeaIMSaKuE', 'Sevimli Dostlar - Hayvanlar ve Yavruları'),
  v('roAaikCqUO4', 'Sevimli Dostlar - Giy Giy Giyinelim'),
  v('t8moJLzPhoU', 'Kukuli - Bakkal Amca'),
  v('09hhBTVj7RE', 'Kukuli - Dişlerimi Fırçalarım'),
  v('9YGvuQduko0', 'Kukuli - Pijama (Uyku Zamanı)'),
  v('jt9iQA_ItiU', 'Kukuli - Kış Gelmiş Hoş Gelmiş'),
  v('wifd71fK1K4', 'Canım Kardeşim - Aramıza Hoş Geldin'),
  v('CtqH1hg5hLY', "Canım Kardeşim - Mine'nin Evi"),
  v('s2YgmWQU3wc', 'Canım Kardeşim - Bu Nasıl Çalışıyor'),
  v('kDCyz4sqSLs', 'Kuzucuk - Gökkuşağı Macerası'),
  v('12F_y7BE1yw', 'Kuzucuk - Kahraman Kuzucuk'),
  v('L-TKoqZg-Rg', 'Pepee - 13 Şarkı Bir Arada'),
  v('w55Zr8nkBS8', 'Pepee - Büyümek Güzeldir'),
  v('3jRItyqvjso', "Elif'in Düşleri - Kutuptaki Patlıcan"),
  v('MOrsGzwOCJg', "Elif'in Düşleri - Karnabahar Neye Benzer"),
  v('_kBdTIedN3E', 'Pırdino - 1. Bölüm'),
]

export const STORAGE_KEYS = {
  videos: 'miniktube_videos_v1',
  history: 'miniktube_history_v1',
  timer: 'miniktube_timer_v1',
  settings: 'miniktube_settings_v1',
  videoErrors: 'miniktube_video_errors_v1',
  installDismissed: 'miniktube_install_dismissed_v1',
} as const
