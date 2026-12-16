import { useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Clock, History, Loader2, Share2, Trash2, Video, Volume2, VolumeX, X } from 'lucide-react'
import type { TimerState, VideoErrorMap, VideoItem, WatchHistoryEntry } from '../types'
import { DEFAULT_VIDEOS } from '../constants/defaultVideos'
import { extractYouTubeId, fetchVideoMetadata, getThumbnailUrl, probeVideoEmbeddable } from '../utils/youtube'
import { buildShareUrl, copyTextToClipboard } from '../utils/share'

interface Props {
  isOpen: boolean
  onClose: () => void
  videos: VideoItem[]
  activeVideoId: string | null
  onAddVideo: (v: VideoItem) => void
  onRemoveVideo: (id: string) => void
  onMoveVideo: (id: string, dir: -1 | 1) => void
  onResetDefaults: () => void
  history: WatchHistoryEntry[]
  onClearHistory: () => void
  timerState: TimerState
  remainingSeconds: number
  onStartTimer: (minutes: number) => void
  onCancelTimer: () => void
  soundEnabled: boolean
  onToggleSound: () => void
  videoErrors: VideoErrorMap
}

type Tab = 'videos' | 'history' | 'timer'

const fmtDate = (ts: number) => {
  const d = new Date(ts)
  const time = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(d)
  if (d.toDateString() === new Date().toDateString()) return `Bugün ${time}`
  return `${new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(d)} ${time}`
}
const mmss = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function ParentPanelModal(p: Props) {
  const [tab, setTab] = useState<Tab>('videos')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [statusText, setStatusText] = useState<string | null>(null)
  const [pendingUnverified, setPendingUnverified] = useState<VideoItem | null>(null)

  if (!p.isOpen) return null

  const add = async () => {
    const id = extractYouTubeId(url)
    if (!id) return setMsg({ ok: false, text: 'Geçerli bir YouTube linki bulunamadı.' })
    if (p.videos.some((v) => v.id === id)) return setMsg({ ok: false, text: 'Bu video zaten listede.' })
    setBusy(true)
    setMsg(null)
    setPendingUnverified(null)
    setStatusText('Video bilgileri alınıyor...')
    try {
      const meta = await fetchVideoMetadata(id)
      if (meta.oembedStatus === 401 || meta.oembedStatus === 403) {
        setMsg({ ok: false, text: 'Bu video sahibi tarafından harici oynatmaya kapatılmış, MinikTube’da açılamaz.' })
        return
      }
      if (meta.oembedStatus === 404 || meta.oembedStatus === 400) {
        setMsg({ ok: false, text: 'Video bulunamadı veya gizli olarak işaretlenmiş.' })
        return
      }
      setStatusText('Oynatılabilirlik kontrol ediliyor...')
      const probe = await probeVideoEmbeddable(id)
      if (probe.status === 'playable') {
        p.onAddVideo({ id, title: meta.title, thumbnail: getThumbnailUrl(id), addedAt: Date.now() })
        setUrl('')
        setMsg({ ok: true, text: `Doğrulandı ve eklendi: ${meta.title}` })
      } else if (probe.status === 'blocked' || probe.status === 'unavailable') {
        setMsg({ ok: false, text: `${probe.reason} (Hata ${probe.errorCode})` })
      } else {
        setPendingUnverified({ id, title: meta.title, thumbnail: getThumbnailUrl(id), addedAt: Date.now() })
        setMsg({ ok: false, text: 'Oynatılabilirlik zaman aşımı nedeniyle doğrulanamadı.' })
      }
    } finally {
      setBusy(false)
      setStatusText(null)
    }
  }

  const share = async () => {
    const ok = await copyTextToClipboard(buildShareUrl(p.videos))
    setMsg({ ok, text: ok ? 'Paylaşım linki panoya kopyalandı!' : 'Panoya kopyalanamadı.' })
  }

  const tabBtn = (t: Tab, label: string, Icon: typeof Video) => (
    <button
      onClick={() => setTab(t)}
      className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-semibold border-b-2 ${
        tab === t ? 'border-[#FF8A5B] text-[#FF8A5B]' : 'border-transparent text-slate-500'
      }`}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  )

  const timerActive = p.timerState.endTime !== null

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center">
      <div className="parent-selectable bg-white w-full max-w-2xl h-[92dvh] sm:h-[85dvh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-4">
          <h2 className="text-xl font-bold text-slate-800">Ebeveyn Paneli</h2>
          <div className="flex items-center gap-2">
            <button
              role="switch"
              aria-checked={p.soundEnabled}
              aria-label="Dokunma Sesi"
              onClick={p.onToggleSound}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${
                p.soundEnabled ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {p.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              Dokunma Sesi: {p.soundEnabled ? 'Açık' : 'Kapalı'}
            </button>
            <button onClick={p.onClose} aria-label="Kapat" className="p-2 text-slate-500"><X /></button>
          </div>
        </div>
        <div className="flex border-b border-slate-200 mt-2">
          {tabBtn('videos', 'Videolar', Video)}
          {tabBtn('history', 'Geçmiş', History)}
          {tabBtn('timer', 'Zamanlayıcı', Clock)}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'videos' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setPendingUnverified(null) }}
                  onKeyDown={(e) => e.key === 'Enter' && !busy && add()}
                  placeholder="YouTube linki yapıştır (watch, youtu.be, shorts)..."
                  className="flex-1 min-w-0 border-2 border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#FF8A5B]"
                />
                <button onClick={add} disabled={busy || !url.trim()} className="px-4 rounded-xl bg-[#FF8A5B] text-white font-semibold disabled:opacity-50 flex items-center gap-2">
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />} Ekle
                </button>
              </div>
              {statusText && <p className="text-sm text-indigo-600 font-medium">{statusText}</p>}
              {msg && <p className={`text-sm ${msg.ok ? 'text-green-600' : 'text-red-500'}`}>{msg.text}</p>}
              {pendingUnverified && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                  <p className="text-xs font-medium text-amber-800">
                    Bağlantı yavaş olduğu için video doğrulanamadı. Yine de listeye eklemek ister misiniz?
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        p.onAddVideo(pendingUnverified)
                        setPendingUnverified(null)
                        setUrl('')
                        setMsg({ ok: true, text: `Eklendi (doğrulanmadı): ${pendingUnverified.title}` })
                      }}
                      className="flex-1 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold"
                    >
                      Yine de Ekle
                    </button>
                    <button
                      onClick={() => { setPendingUnverified(null); setMsg(null) }}
                      className="flex-1 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-semibold"
                    >
                      İptal
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">{p.videos.length} onaylı video</span>
                <button onClick={share} disabled={!p.videos.length} className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-xl bg-indigo-50 text-indigo-600 disabled:opacity-50">
                  <Share2 className="w-4 h-4" /> Listeyi Paylaş
                </button>
              </div>

              {p.videos.length === 0 && (
                <button onClick={p.onResetDefaults} className="w-full py-3 rounded-xl bg-slate-100 font-semibold text-slate-700">
                  Varsayılan Videoları Yükle
                </button>
              )}

              <ul className="space-y-2">
                {p.videos.map((v, i) => {
                  const err = p.videoErrors[v.id]
                  return (
                  <li key={v.id} className={`flex items-center gap-3 p-2 rounded-2xl border ${err ? 'border-red-200 bg-red-50/70' : v.id === p.activeVideoId ? 'border-[#FF8A5B] bg-orange-50' : 'border-slate-100'}`}>
                    <img src={v.thumbnail} alt="" className="w-24 aspect-video object-cover rounded-xl bg-slate-200" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 line-clamp-2">{v.title}</p>
                      {err ? (
                        <div className="mt-0.5 space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-semibold">
                            <AlertTriangle className="w-3 h-3" /> Açılmıyor (Hata {err.code})
                          </span>
                          <p className="text-[11px] text-red-600 line-clamp-1">{err.reason}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">{v.id}</p>
                      )}
                    </div>
                    <div className="flex flex-col">
                      <button disabled={i === 0} onClick={() => p.onMoveVideo(v.id, -1)} aria-label="Yukarı" className="p-1 text-slate-500 disabled:opacity-25"><ArrowUp className="w-4 h-4" /></button>
                      <button disabled={i === p.videos.length - 1} onClick={() => p.onMoveVideo(v.id, 1)} aria-label="Aşağı" className="p-1 text-slate-500 disabled:opacity-25"><ArrowDown className="w-4 h-4" /></button>
                    </div>
                    <button onClick={() => p.onRemoveVideo(v.id)} aria-label="Sil" className="p-2 text-red-500"><Trash2 className="w-5 h-5" /></button>
                  </li>
                )})}
              </ul>

              {p.videos.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  {confirmReset ? (
                    <div className="rounded-2xl bg-orange-50 border border-orange-200 p-3 space-y-2">
                      <p className="text-sm font-medium text-slate-700 text-center">
                        Mevcut liste {DEFAULT_VIDEOS.length} varsayılan video ile değiştirilsin mi?
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            p.onResetDefaults()
                            setConfirmReset(false)
                            setMsg({ ok: true, text: `${DEFAULT_VIDEOS.length} varsayılan Türkçe video yüklendi.` })
                          }}
                          className="flex-1 py-2 rounded-xl bg-[#FF8A5B] text-white text-sm font-semibold"
                        >
                          Evet, Yükle
                        </button>
                        <button
                          onClick={() => setConfirmReset(false)}
                          className="flex-1 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-semibold"
                        >
                          Vazgeç
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmReset(true)}
                      className="w-full py-2.5 rounded-xl bg-slate-100 text-sm font-semibold text-slate-600"
                    >
                      Varsayılan Türkçe Listeyi Yükle ({DEFAULT_VIDEOS.length} Video)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">{p.history.length} kayıt</span>
                <button onClick={p.onClearHistory} disabled={!p.history.length} className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-xl bg-red-50 text-red-600 disabled:opacity-50">
                  <Trash2 className="w-4 h-4" /> Geçmişi Temizle
                </button>
              </div>
              {p.history.length === 0 && <p className="text-center text-slate-400 py-8">Henüz izleme kaydı yok.</p>}
              <ul className="space-y-2">
                {p.history.map((h) => (
                  <li key={h.entryId} className="flex items-center gap-3 p-2 rounded-2xl border border-slate-100">
                    <img src={h.thumbnail} alt="" className="w-20 aspect-video object-cover rounded-xl bg-slate-200" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 line-clamp-2">{h.title}</p>
                      <p className="text-xs text-slate-500">{fmtDate(h.watchedAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'timer' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Süre dolduğunda video otomatik durur ve ebeveyn kilidi açılana kadar Mola Zamanı ekranı gösterilir.
              </p>
              {timerActive ? (
                <div className="rounded-3xl bg-indigo-50 p-6 text-center">
                  <p className="text-sm text-indigo-500">Kalan süre</p>
                  <p className="text-6xl font-extrabold text-indigo-700 tabular-nums my-2">{mmss(p.remainingSeconds)}</p>
                  <button onClick={p.onCancelTimer} className="mt-2 px-5 py-3 rounded-xl bg-white text-red-600 font-semibold border border-red-200">
                    Zamanlayıcıyı İptal Et
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {[15, 30, 45].map((m) => (
                    <button key={m} onClick={() => p.onStartTimer(m)} className="py-6 rounded-2xl bg-[#FF8A5B] text-white font-bold text-lg active:scale-95">
                      <span className="block text-3xl">{m}</span>Dakika
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
