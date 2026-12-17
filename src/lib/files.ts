import { uid } from './db'
import type { FileMeta } from './types'

/**
 * Uploaded file contents live in IndexedDB (keyed by FileMeta.id) so large notes, slides
 * and PDFs stay openable without filling the localStorage account data.
 */
const DB = 'gradey-files'
const STORE = 'blobs'
/** Fallback inline copy when IndexedDB is unavailable (e.g. sandboxed preview frames). */
export const INLINE_LIMIT = 1.5 * 1024 * 1024
const TIMEOUT = 4000

type Stored = { buf: ArrayBuffer; type: string } | Blob

/** Rejects instead of hanging forever when the browser never answers. */
const withTimeout = <T,>(p: Promise<T>) => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('IndexedDB timeout')), TIMEOUT))])

let dbp: Promise<IDBDatabase> | null = null
function open() {
  dbp ??= withTimeout(
    new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open(DB, 1)
      r.onupgradeneeded = () => r.result.createObjectStore(STORE)
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
      r.onblocked = () => rej(new Error('IndexedDB blocked'))
    }),
  ).catch((e) => {
    dbp = null // allow a retry next time
    throw e
  })
  return dbp
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return withTimeout(
    new Promise<T>((res, rej) => {
      const t = db.transaction(STORE, mode)
      const req = fn(t.objectStore(STORE))
      t.oncomplete = () => res(req.result)
      t.onerror = () => rej(t.error ?? req.error)
      t.onabort = () => rej(t.error ?? new Error('IndexedDB aborted'))
    }),
  )
}
export async function getFileBlob(id: string): Promise<Blob | undefined> {
  const v = await tx<Stored | undefined>('readonly', (s) => s.get(id))
  if (!v) return undefined
  return v instanceof Blob ? v : new Blob([v.buf], { type: v.type })
}
export const deleteFileBlob = (id: string) => tx('readwrite', (s) => s.delete(id)).catch(() => undefined)

const readDataUrl = (f: File) =>
  new Promise<string | undefined>((res) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => res(undefined)
    r.readAsDataURL(f)
  })

export async function toFileMeta(f: File): Promise<FileMeta> {
  const base: FileMeta = { id: uid(), name: f.name, size: f.size, type: f.type || 'application/octet-stream', addedAt: new Date().toISOString() }
  try {
    const buf = await f.arrayBuffer()
    await tx('readwrite', (s) => s.put({ buf, type: base.type } satisfies Stored, base.id))
    return { ...base, stored: true }
  } catch (e) {
    console.warn('[gradey] file store unavailable, keeping an inline copy instead', e)
    if (f.size > INLINE_LIMIT) return base
    const dataUrl = await readDataUrl(f)
    return dataUrl ? { ...base, dataUrl } : base
  }
}

export const toFileMetas = (fs: File[]) => Promise.all(fs.map(toFileMeta))

/** Open an upload in a new tab (downloads it when the browser blocks the tab). */
export async function openFile(f: FileMeta) {
  let blob: Blob | undefined
  if (f.dataUrl) blob = await fetch(f.dataUrl).then((r) => r.blob()).catch(() => undefined)
  else if (f.stored) blob = await getFileBlob(f.id).catch(() => undefined)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  const w = window.open(url, '_blank')
  if (w) w.opener = null
  else {
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    a.click()
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}

export function formatSize(b: number) {
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  return `${(b / 1024 / 1024).toFixed(1)} MB`
}
