export function getBrowserId() {
  const key = 'samjha-do-browser-id'
  let id = localStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
    localStorage.setItem(key, id)
  }
  return id
}

export function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function shortDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function normalizeMeetLink(value) {
  const v = (value || '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  return `https://${v}`
}

export function isValidMeetLink(value) {
  if (!value) return true
  try {
    const url = new URL(normalizeMeetLink(value))
    return url.protocol === 'https:' && url.hostname === 'meet.google.com' && url.pathname !== '/'
  } catch {
    return false
  }
}
