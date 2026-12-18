// core/progress.mjs —— 站内学习进度轻量存储（无账号、纯本地）。
// 每个站点在自己的 localStorage 保存收藏/最近浏览/复习队列/游戏战绩；
// 跨站仅通过 .diuci.com 的轻量 cookie 共享“上次学到哪”与各站计数。
// 完整档案用带前缀的导出码在主站 /me/ 汇总。

export const PROGRESS_KEY = 'diuci.progress.v1'
export const ARCHIVE_KEY = 'diuci.archive.v1'
export const LEARN_COOKIE = 'dc-learn'
const EXPORT_PREFIX = 'DCP1-'
const EXPORT2_PREFIX = 'DCP2-'
const REVIEW_DAYS = [1, 3, 7]
const DAY = 86400000

function clampInt(n, min, max) {
  return Math.max(min, Math.min(max, Math.round(Number(n) || 0)))
}

function itemKey(type, id) {
  return `${type || 'item'}:${id}`
}

function cleanItem(item = {}) {
  const type = String(item.type || 'item').slice(0, 24)
  const id = String(item.id || '').slice(0, 120)
  return {
    type,
    id,
    title: String(item.title || '').slice(0, 160),
    url: String(item.url || '').slice(0, 600),
    sub: String(item.sub || '').slice(0, 80)
  }
}

export function emptyProgress(site = 'home') {
  return { v: 1, site, updatedAt: 0, favorites: {}, reviews: {}, recent: [], games: {}, daily: {}, settings: {} }
}

function normalizeSite(site) {
  return String(site || 'home').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'home'
}

function normalizeState(raw, site) {
  const base = emptyProgress(site)
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return base
  const out = { ...base, updatedAt: Number(raw.updatedAt) || 0 }
  if (raw.favorites && typeof raw.favorites === 'object') {
    for (const [key, value] of Object.entries(raw.favorites)) {
      if (!value || typeof value !== 'object') continue
      const item = cleanItem(value)
      if (!item.id) continue
      out.favorites[key] = { ...item, addedAt: Number(value.addedAt) || 0 }
    }
  }
  if (raw.reviews && typeof raw.reviews === 'object') {
    for (const [key, value] of Object.entries(raw.reviews)) {
      if (!value || typeof value !== 'object') continue
      out.reviews[key] = {
        box: clampInt(value.box, 0, REVIEW_DAYS.length - 1),
        due: Number(value.due) || 0,
        last: Number(value.last) || 0,
        lapses: clampInt(value.lapses, 0, 9999)
      }
    }
  }
  if (Array.isArray(raw.recent)) {
    const seen = new Set()
    for (const value of raw.recent) {
      if (!value || typeof value !== 'object') continue
      const item = cleanItem(value)
      const key = itemKey(item.type, item.id)
      if (!item.id || seen.has(key)) continue
      seen.add(key)
      out.recent.push({ ...item, visitedAt: Number(value.visitedAt) || 0 })
      if (out.recent.length >= 30) break
    }
  }
  if (raw.games && typeof raw.games === 'object') out.games = raw.games
  if (raw.daily && typeof raw.daily === 'object') out.daily = raw.daily
  if (raw.settings && typeof raw.settings === 'object') out.settings = raw.settings
  return out
}

function readStorage(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (e) {
    return false
  }
}

export function loadProgress(site = 'home', now = Date.now()) {
  const domain = normalizeSite(site)
  const state = normalizeState(readStorage(PROGRESS_KEY), domain)
  state.site = domain
  // 轻量合并最近浏览记录：同一浏览器内站点间只保留本站命名空间，避免误串。
  return state
}

export function saveProgress(site, state) {
  const domain = normalizeSite(site)
  const next = normalizeState(state, domain)
  next.site = domain
  next.updatedAt = Date.now()
  writeStorage(PROGRESS_KEY, next)
  try {
    window.dispatchEvent(new CustomEvent('dc:progress', { detail: { site: domain } }))
  } catch (e) {}
  return next
}

function canShareCookie() {
  if (typeof location === 'undefined') return false
  return /(^|\.)diuci\.com$/i.test(location.hostname)
}

export function readLearnCookie() {
  if (typeof document === 'undefined' || !canShareCookie()) return {}
  try {
    const hit = document.cookie.split(/;\s*/).find(c => c.startsWith(LEARN_COOKIE + '='))
    if (!hit) return {}
    const data = JSON.parse(decodeURIComponent(hit.slice(LEARN_COOKIE.length + 1)))
    return data && typeof data === 'object' ? data : {}
  } catch (e) {
    return {}
  }
}

export function writeLearnCookie(data) {
  if (typeof document === 'undefined' || !canShareCookie()) return
  try {
    const compact = JSON.stringify(data).slice(0, 1400)
    document.cookie = `${LEARN_COOKIE}=${encodeURIComponent(compact)};domain=.diuci.com;path=/;max-age=15552000;SameSite=Lax;secure`
  } catch (e) {}
}

function syncCookie(site, state) {
  const domain = normalizeSite(site)
  const cookie = readLearnCookie()
  const counts = cookie.counts && typeof cookie.counts === 'object' ? cookie.counts : {}
  counts[domain] = Object.keys(state.favorites || {}).length
  const last = state.recent?.[0]
  const payload = { counts, last: last ? { s: domain, t: last.type, i: last.id, title: last.title, u: last.url, ts: last.visitedAt } : cookie.last || null }
  writeLearnCookie(payload)
}

export function recordRecent(site, item) {
  const state = loadProgress(site)
  const clean = cleanItem(item)
  if (!clean.id) return state
  const key = itemKey(clean.type, clean.id)
  state.recent = [{ ...clean, visitedAt: Date.now() }, ...state.recent.filter(x => itemKey(x.type, x.id) !== key)].slice(0, 30)
  const saved = saveProgress(site, state)
  syncCookie(site, saved)
  return saved
}

export function isFavorite(site, type, id) {
  return Boolean(loadProgress(site).favorites[itemKey(type, id)])
}

export function toggleFavorite(site, item, force) {
  const state = loadProgress(site)
  const clean = cleanItem(item)
  if (!clean.id) return { added: false, state }
  const key = itemKey(clean.type, clean.id)
  const exists = Boolean(state.favorites[key])
  const add = typeof force === 'boolean' ? force : !exists
  if (add) {
    state.favorites[key] = { ...clean, addedAt: state.favorites[key]?.addedAt || Date.now() }
    if (!state.reviews[key]) {
      state.reviews[key] = { box: 0, due: Date.now() + REVIEW_DAYS[0] * DAY, last: 0, lapses: 0 }
    }
  } else {
    delete state.favorites[key]
    delete state.reviews[key]
  }
  const saved = saveProgress(site, state)
  syncCookie(site, saved)
  return { added: add, state: saved }
}

export function toggleReview(site, item, force) {
  const state = loadProgress(site)
  const clean = cleanItem(item)
  if (!clean.id) return { enabled: false, state }
  const key = itemKey(clean.type, clean.id)
  if (!state.favorites[key]) state.favorites[key] = { ...clean, addedAt: Date.now() }
  const exists = Boolean(state.reviews[key])
  const enable = typeof force === 'boolean' ? force : !exists
  if (enable) state.reviews[key] = { box: 0, due: Date.now() + REVIEW_DAYS[0] * DAY, last: 0, lapses: 0 }
  else delete state.reviews[key]
  const saved = saveProgress(site, state)
  syncCookie(site, saved)
  return { enabled: enable, state: saved }
}

export function recordReview(site, item, remembered = true, now = Date.now()) {
  const state = loadProgress(site)
  const clean = cleanItem(item)
  const key = itemKey(clean.type, clean.id)
  if (!state.favorites[key]) state.favorites[key] = { ...clean, addedAt: now }
  const current = state.reviews[key] || { box: 0, due: now, last: 0, lapses: 0 }
  if (remembered) {
    const box = Math.min(current.box + 1, REVIEW_DAYS.length - 1)
    state.reviews[key] = { box, due: now + REVIEW_DAYS[box] * DAY, last: now, lapses: current.lapses }
  } else {
    state.reviews[key] = { box: 0, due: now + REVIEW_DAYS[0] * DAY, last: now, lapses: current.lapses + 1 }
  }
  return saveProgress(site, state)
}

export function dueReviews(site, now = Date.now()) {
  const state = loadProgress(site)
  return Object.entries(state.reviews)
    .filter(([key]) => state.favorites[key])
    .map(([key, review]) => ({ key, ...state.favorites[key], review }))
    .filter(item => item.review.due <= now)
    .sort((a, b) => a.review.due - b.review.due)
}

export function allReviews(site) {
  const state = loadProgress(site)
  return Object.entries(state.reviews)
    .filter(([key]) => state.favorites[key])
    .map(([key, review]) => ({ key, ...state.favorites[key], review }))
    .sort((a, b) => a.review.due - b.review.due)
}

export function setGameRecord(site, gameId, patch = {}) {
  const state = loadProgress(site)
  const id = String(gameId || 'game').slice(0, 40)
  const prev = state.games[id] && typeof state.games[id] === 'object' ? state.games[id] : {}
  state.games[id] = { ...prev, ...patch, updatedAt: Date.now() }
  return saveProgress(site, state)
}

export function getGameRecord(site, gameId) {
  return loadProgress(site).games[String(gameId || 'game')] || null
}

function isoDay(ts = Date.now()) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function touchDaily(site, activity = 'visit', now = Date.now()) {
  const state = loadProgress(site)
  const today = isoDay(now)
  const daily = state.daily && typeof state.daily === 'object' ? state.daily : {}
  const done = new Set(Array.isArray(daily.done?.[today]) ? daily.done[today] : [])
  done.add(activity)
  const last = daily.lastDate || ''
  let streak = Number(daily.streak) || 0
  if (last !== today) {
    const yesterday = isoDay(now - DAY)
    streak = last === yesterday ? streak + 1 : 1
  }
  state.daily = { ...daily, lastDate: today, streak, totalDays: (Number(daily.totalDays) || 0) + (last !== today ? 1 : 0), done: { ...(daily.done || {}), [today]: [...done] } }
  return saveProgress(site, state)
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeExport(site, state = loadProgress(site)) {
  const domain = normalizeSite(site)
  const payload = { app: 'diuci.progress', v: 1, site: domain, exportedAt: new Date().toISOString(), data: normalizeState(state, domain) }
  return EXPORT_PREFIX + toBase64Url(JSON.stringify(payload))
}

function cleanExtra(raw) {
  if (!raw || typeof raw !== 'object') return {}
  const out = {}
  if (Array.isArray(raw.stories)) out.stories = raw.stories.map(x => String(x).slice(0, 80)).filter(Boolean).slice(0, 300)
  if (raw.topics && typeof raw.topics === 'object') {
    const topics = {}
    for (const [slug, val] of Object.entries(raw.topics).slice(0, 40)) {
      if (!val || typeof val !== 'object') continue
      const cleanSlug = String(slug).replace(/[^a-z0-9_-]/gi, '').slice(0, 40)
      if (!cleanSlug) continue
      topics[cleanSlug] = {
        done: Array.isArray(val.done) ? val.done.map(x => String(x).slice(0, 40)).slice(0, 12) : [],
        updatedAt: Number(val.updatedAt) || 0,
        completedAt: Number(val.completedAt) || 0
      }
    }
    out.topics = topics
  }
  if (raw.note) out.note = String(raw.note).slice(0, 200)
  return out
}

export function encodeExport2(site, state = loadProgress(site), extra = {}) {
  const domain = normalizeSite(site)
  const payload = { app: 'diuci.progress', v: 2, site: domain, exportedAt: new Date().toISOString(), data: normalizeState(state, domain), extra: cleanExtra(extra) }
  return EXPORT2_PREFIX + toBase64Url(JSON.stringify(payload))
}

export function decodeExport(code) {
  const raw = String(code || '').trim()
  if (raw.startsWith(EXPORT_PREFIX) || raw.startsWith(EXPORT2_PREFIX)) {
    try {
      const isV2 = raw.startsWith(EXPORT2_PREFIX)
      const parsed = JSON.parse(fromBase64Url(raw.slice(isV2 ? EXPORT2_PREFIX.length : EXPORT_PREFIX.length)))
      if (parsed?.app !== 'diuci.progress' || (isV2 ? parsed?.v !== 2 : parsed?.v !== 1) || !parsed?.data) throw new Error('bad payload')
      return { v: isV2 ? 2 : 1, site: normalizeSite(parsed.site), data: normalizeState(parsed.data, parsed.site), extra: isV2 ? cleanExtra(parsed.extra) : {}, exportedAt: parsed.exportedAt || '' }
    } catch (e) {
      return null
    }
  }
  try {
    const parsed = JSON.parse(raw)
    if (parsed?.app === 'diuci.archive' && parsed?.archive?.sites) {
      // 完整 JSON 档案也可直接粘贴导入：逐站合并
      const sites = parsed.archive.sites
      let last = emptyArchive()
      for (const [site, st] of Object.entries(sites)) {
        last = mergeArchive(last, { site, data: normalizeState(st, site), extra: cleanExtra(st?.extra), exportedAt: parsed.exportedAt || '' })
      }
      return { v: 2, site: Object.keys(sites)[0] || 'home', data: normalizeState(Object.values(sites)[0], Object.keys(sites)[0] || 'home'), extra: {}, archive: last, exportedAt: parsed.exportedAt || '' }
    }
    if (parsed?.app === 'diuci.progress' && parsed?.data) return { v: 1, site: normalizeSite(parsed.site), data: normalizeState(parsed.data, parsed.site), extra: {}, exportedAt: parsed.exportedAt || '' }
  } catch (e) {}
  return null
}

export function emptyArchive() {
  return { v: 1, updatedAt: 0, sites: {} }
}

export function loadArchive() {
  const raw = readStorage(ARCHIVE_KEY)
  if (!raw || raw.v !== 1 || !raw.sites || typeof raw.sites !== 'object') return emptyArchive()
  return raw
}

export function saveArchive(archive) {
  const next = { v: 1, sites: archive.sites || {}, updatedAt: Date.now() }
  writeStorage(ARCHIVE_KEY, next)
  return next
}

export function mergeArchive(archive, decoded) {
  const next = archive && archive.v === 1 ? { ...archive, sites: { ...(archive.sites || {}) } } : emptyArchive()
  if (decoded?.archive?.sites) {
    for (const [site, st] of Object.entries(decoded.archive.sites)) next.sites[site] = st
    return saveArchive(next)
  }
  const site = normalizeSite(decoded?.site)
  const incoming = normalizeState(decoded?.data, site)
  const current = normalizeState(next.sites[site], site)
  const prevExtra = cleanExtra(next.sites[site]?.extra)
  const incomingExtra = cleanExtra(decoded?.extra)
  const extra = {
    stories: [...new Set([...(prevExtra.stories || []), ...(incomingExtra.stories || [])])].slice(-300),
    topics: { ...(prevExtra.topics || {}) }
  }
  for (const [slug, val] of Object.entries(incomingExtra.topics || {})) {
    const prev = extra.topics[slug]
    if (!prev || (val.updatedAt || 0) >= (prev.updatedAt || 0)) extra.topics[slug] = val
  }
  if (incomingExtra.note) extra.note = incomingExtra.note
  for (const [key, value] of Object.entries(incoming.favorites)) {
    const prev = merged.favorites[key]
    if (!prev || (value.addedAt || 0) >= (prev.addedAt || 0)) merged.favorites[key] = value
  }
  for (const [key, value] of Object.entries(incoming.reviews)) {
    const prev = merged.reviews[key]
    if (!prev || (value.last || 0) >= (prev.last || 0)) merged.reviews[key] = value
  }
  for (const [key, value] of Object.entries(incoming.games)) {
    const prev = merged.games[key]
    if (!prev || (value.updatedAt || 0) >= (prev.updatedAt || 0)) merged.games[key] = value
  }
  const byKey = new Map()
  for (const item of [...current.recent, ...incoming.recent]) {
    const k = itemKey(item.type, item.id)
    const prev = byKey.get(k)
    if (!prev || (item.visitedAt || 0) > (prev.visitedAt || 0)) byKey.set(k, item)
  }
  merged.recent = [...byKey.values()].sort((a, b) => (b.visitedAt || 0) - (a.visitedAt || 0)).slice(0, 30)
  merged.updatedAt = Math.max(current.updatedAt || 0, incoming.updatedAt || 0)
  merged.daily = (incoming.updatedAt || 0) >= (current.updatedAt || 0) ? incoming.daily : current.daily
  next.sites[site] = { ...merged, extra }
  return saveArchive(next)
}

export function clearProgress(site) {
  try { localStorage.removeItem(PROGRESS_KEY) } catch (e) {}
  return emptyProgress(normalizeSite(site))
}

function readButtonItem(button) {
  try {
    const parsed = JSON.parse(button.getAttribute('data-dc-fav') || '{}')
    return parsed && parsed.id ? cleanItem(parsed) : null
  } catch (e) {
    return null
  }
}

function syncFavoriteButton(button, added) {
  button.setAttribute('aria-pressed', added ? 'true' : 'false')
  button.classList.toggle('is-on', added)
  const label = button.querySelector('[data-dc-fav-label]')
  if (label) label.textContent = added ? '已收藏' : '收藏'
  else if (button.hasAttribute('data-dc-fav-text')) button.textContent = added ? '已收藏' : '收藏'
}

/** 为 [data-dc-fav] 按钮接入收藏，可在任意站点反复调用（幂等）。 */
function _legacyDirectFavorite(root = document, site = 'home') {
  if (!root || typeof root.querySelectorAll !== 'function') return () => {}
  const buttons = [...root.querySelectorAll('[data-dc-fav]')]
  if (!buttons.length) return () => {}
  if (!root.__dcFavBound) {
    root.__dcFavBound = new WeakSet()
  }
  const cleanups = []
  for (const button of buttons) {
    if (root.__dcFavBound.has(button)) {
      const item = readButtonItem(button)
      if (item) syncFavoriteButton(button, isFavorite(site, item.type, item.id))
      continue
    }
    root.__dcFavBound.add(button)
    const item = readButtonItem(button)
    if (!item) continue
    syncFavoriteButton(button, isFavorite(site, item.type, item.id))
    const onClick = event => {
      event.preventDefault()
      const res = toggleFavorite(site, item)
      syncFavoriteButton(button, res.added)
      if (res.added) recordRecent(site, item)
    }
    button.addEventListener('click', onClick)
    cleanups.push(() => button.removeEventListener('click', onClick))
  }
  return () => cleanups.forEach(fn => fn())
}
function parseItemAttr(el, attr) {
  try {
    const parsed = JSON.parse(el.getAttribute(attr) || '{}')
    return parsed && parsed.id ? cleanItem(parsed) : null
  } catch (e) {
    return null
  }
}

function syncStateButton(button, pressed, kind) {
  button.setAttribute('aria-pressed', pressed ? 'true' : 'false')
  button.classList.toggle('is-on', pressed)
  const label = button.querySelector(`[data-dc-${kind}-label]`)
  const onText = kind === 'fav' ? '已收藏' : '已标复习'
  const offText = kind === 'fav' ? '收藏' : '要复习'
  if (label) label.textContent = pressed ? onText : offText
  else if (button.hasAttribute(`data-dc-${kind}-text`)) button.textContent = pressed ? onText : offText
}

function readLearningItem(button, kind) {
  let item = parseItemAttr(button, `data-dc-${kind}`)
  if (item && item.id) return item
  const host = button.closest('[data-dc-fav], [data-dc-review], [data-dc-learning]')
  if (!host) return null
  for (const attr of ['data-dc-fav', 'data-dc-review', 'data-dc-learning']) {
    item = parseItemAttr(host, attr)
    if (item && item.id) return item
  }
  return null
}

/** 统一接入收藏 / 标记复习 / 最近浏览。对整页与后续动态插入的节点都生效（事件委托）。 */
export function bindLearning(root = document, site = 'home', { recordVisit = true } = {}) {
  if (!root || typeof root.querySelectorAll !== 'function') return () => {}
  const domain = normalizeSite(site)
  const sync = () => {
    const state = loadProgress(domain)
    root.querySelectorAll('[data-dc-fav]').forEach(button => {
      const item = readLearningItem(button, 'fav')
      if (!item) return
      syncStateButton(button, !!state.favorites[itemKey(item.type, item.id)], 'fav')
    })
    root.querySelectorAll('[data-dc-review]').forEach(button => {
      const item = readLearningItem(button, 'review')
      if (!item) return
      syncStateButton(button, !!state.reviews[itemKey(item.type, item.id)], 'review')
    })
  }
  const announce = button => {
    const text = button.getAttribute('aria-label') || button.textContent || ''
    try { window.dispatchEvent(new CustomEvent('dc:toast', { detail: { message: text } })) } catch (e) {}
  }
  const onClick = event => {
    const fav = event.target.closest?.('[data-dc-fav]')
    const review = event.target.closest?.('[data-dc-review]')
    if (fav && root.contains(fav)) {
      const item = readLearningItem(fav, 'fav')
      if (!item) return
      event.preventDefault()
      const res = toggleFavorite(domain, item)
      if (res.added) recordRecent(domain, item)
      sync()
      announce(fav)
    } else if (review && root.contains(review)) {
      const item = readLearningItem(review, 'review')
      if (!item) return
      event.preventDefault()
      const res = toggleReview(domain, item)
      if (res.added) recordRecent(domain, item)
      sync()
      announce(review)
    }
  }
  if (!root.__dcLearningBound) {
    root.__dcLearningBound = new WeakSet()
  }
  if (!root.__dcLearningBound.has(document)) {
    root.__dcLearningBound.add(document)
    document.addEventListener('click', onClick)
    window.addEventListener('dc:progress', sync)
    window.addEventListener('storage', sync)
  }
  // 记录页级最近浏览（由模板声明主条目，避免把列表页所有卡片都记进去）
  if (recordVisit && typeof document !== 'undefined') {
    const host = document.querySelector('[data-dc-learning]')
    const item = host ? parseItemAttr(host, 'data-dc-learning') : null
    if (item) recordRecent(domain, item)
  }
  sync()
  return sync
}

/** 兼容旧调用：纯收藏按钮绑定，内部复用统一委托逻辑。 */
export function bindFavoriteButtonsLegacy(root = document, site = 'home') {
  return bindLearning(root, site, { recordVisit: false })
}

export function bindFavoriteButtons(root = document, site = 'home') { return bindLearning(root, site, { recordVisit: false }) }
