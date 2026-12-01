import { openDB } from 'idb'

const DB = 'kisansetu-v1'

export async function getDb() {
  return openDB(DB, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv')
    },
  })
}

export async function idbSet(key, value) {
  try {
    const db = await getDb()
    await db.put('kv', { value, cachedAt: Date.now() }, key)
  } catch {
    localStorage.setItem(`ks:${key}`, JSON.stringify({ value, cachedAt: Date.now() }))
  }
}

export async function idbGet(key) {
  try {
    const db = await getDb()
    const row = await db.get('kv', key)
    if (row) return row
  } catch {
    /* fall through */
  }
  const raw = localStorage.getItem(`ks:${key}`)
  return raw ? JSON.parse(raw) : undefined
}
