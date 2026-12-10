import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase, supabaseConfigError } from './lib/supabase'
import { getBrowserId, formatTime, normalizeMeetLink, isValidMeetLink, getTopicUrl, copyText } from './lib/utils'
import './App.css'

const BROWSER_ID = getBrowserId()
const ME_TOO_KEY = 'samjha-do-me-toos'

function loadLocalMeToos() {
  try {
    const raw = localStorage.getItem(ME_TOO_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr : [])
  } catch {
    return new Set()
  }
}

function saveLocalMeToos(set) {
  localStorage.setItem(ME_TOO_KEY, JSON.stringify([...set]))
}

function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const topicId = useMemo(() => {
    const m = hash.match(/^#\/topic\/(.+)$/)
    return m ? decodeURIComponent(m[1]) : null
  }, [hash])
  return { topicId, goHome: () => { window.location.hash = '' } }
}

function ConfigNotice() {
  return (
    <main className="page">
      <div className="shell">
        <Header />
        <div className="card notice error">
          <h2>Connect Supabase to get started</h2>
          <p>{supabaseConfigError}</p>
          <p className="muted small">After adding the keys, restart the dev server. The SQL script for the database is in <code>supabase-setup.sql</code>.</p>
        </div>
      </div>
    </main>
  )
}

function Header({ compact = false, onHome }) {
  return (
    <header className={`hero ${compact ? 'hero-compact' : ''}`}>
      <a className="brand" href="#" onClick={(e) => { if (onHome) { e.preventDefault(); onHome() } }}>
        <span className="brand-mark" aria-hidden="true">?</span>
        <span className="brand-name">Samjha Do</span>
      </a>
      {!compact && (
        <>
          <p className="hero-tag">Stuck on a topic? Ask. Someone will explain.</p>
          <p className="hero-sub">Post what you don't understand, tap "Me too" on topics you share, and help others by explaining what you know.</p>
        </>
      )}
    </header>
  )
}

function TopicForm({ onCreated }) {
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    const t = title.trim()
    if (!t) { setError('Please write the topic you want to understand.'); return }
    if (t.length > 140) { setError('Keep the topic under 140 characters. Add details below if needed.'); return }
    setBusy(true)
    setError('')
    const { data, error: err } = await supabase
      .from('topics')
      .insert({
        title: t,
        details: details.trim() || null,
        author_name: name.trim() || null,
      })
      .select('id')
      .single()
    setBusy(false)
    if (err) { setError(err.message); return }
    setTitle('')
    setDetails('')
    if (onCreated && data) onCreated(data.id)
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <div className="card-head">
        <h2>What do you want to understand?</h2>
        <p className="muted">No login needed. Just ask.</p>
      </div>
      <label className="field">
        <span>Topic <span className="req">*</span></span>
        <input
          type="text"
          placeholder="e.g. How does DNS actually work?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={140}
          required
        />
        <span className="field-hint">{title.trim().length}/140</span>
      </label>
      <label className="field">
        <span>A bit more detail <span className="opt">(optional)</span></span>
        <textarea
          placeholder="Where do you get stuck? What have you tried?"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          maxLength={1000}
        />
      </label>
      <label className="field">
        <span>Your name <span className="opt">(optional)</span></span>
        <input
          type="text"
          placeholder="So people know who asked"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
        />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn primary" disabled={busy}>
        {busy ? 'Posting…' : 'Post topic'}
      </button>
    </form>
  )
}

function ShareButton({ topicId, topicTitle }) {
  const [status, setStatus] = useState('idle') // idle | copied | failed
  const timer = useRef(null)

  useEffect(() => {
    return () => clearTimeout(timer.current)
  }, [])

  async function handleShare() {
    const didCopy = await copyText(getTopicUrl(topicId))
    setStatus(didCopy ? 'copied' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('idle'), 2000)
  }

  const label =
    status === 'copied' ? 'Link copied' : status === 'failed' ? 'Copy failed' : 'Share'

  return (
    <button
      type="button"
      className={`btn ghost share ${status}`}
      onClick={handleShare}
      aria-label={
        status === 'copied'
          ? 'Link copied'
          : status === 'failed'
            ? 'Could not copy link'
            : `Copy link to ${topicTitle}`
      }
      title={
        status === 'copied'
          ? 'Link copied'
          : status === 'failed'
            ? 'Could not copy automatically — copy the link from the address bar'
            : 'Copy link to this topic'
      }
    >
      {status === 'copied' ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      )}
      {label}
    </button>
  )
}

function TopicCard({ topic, meTooCount, hasMeToo, onMeToo, busy }) {
  return (
    <article className="card topic-card">
      <a className="topic-link" href={`#/topic/${encodeURIComponent(topic.id)}`}>
        <h3 className="topic-title">{topic.title}</h3>
        {topic.details && <p className="topic-details">{topic.details}</p>}
      </a>
      <div className="topic-meta">
        <span className="meta-pill">
          <span className="meta-dot" aria-hidden="true" />
          {topic.author_name ? `Asked by ${topic.author_name}` : 'Asked anonymously'}
        </span>
        <span className="meta-time">{formatTime(topic.created_at)}</span>
      </div>
      <div className="topic-actions">
        <button
          type="button"
          className={`btn me-too ${hasMeToo ? 'active' : ''}`}
          onClick={() => onMeToo(topic.id)}
          disabled={busy || hasMeToo}
          aria-pressed={hasMeToo}
          aria-label={hasMeToo ? `You and ${meTooCount - 1} others also want this explained` : `Me too, ${meTooCount} people want this explained`}
          title={hasMeToo ? "You've marked this as 'me too'" : "I don't understand this either"}
        >
          <span className="me-too-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V5a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 9.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>
          </span>
          <span className="me-too-label">{hasMeToo ? 'Me too!' : 'Me too'}</span>
          <span className="me-too-count">{meTooCount}</span>
        </button>
        <a className="btn ghost" href={`#/topic/${encodeURIComponent(topic.id)}`}>
          Explain it
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </a>
        <ShareButton topicId={topic.id} topicTitle={topic.title} />
      </div>
    </article>
  )
}

function Home() {
  const [topics, setTopics] = useState([])
  const [counts, setCounts] = useState({})
  const [localMeToos, setLocalMeToos] = useState(() => loadLocalMeToos())
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [pendingMeToo, setPendingMeToo] = useState(null)
  const [banner, setBanner] = useState('')
  const [answered, setAnswered] = useState(() => new Set())
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  async function loadTopics() {
    setLoadError('')
    const { data, error } = await supabase
      .from('topics')
      .select('id, title, details, author_name, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) {
      setLoadError(error.message)
      setLoading(false)
      return
    }
    setTopics(data || [])
    setLoading(false)
    const ids = (data || []).map((t) => t.id)
    if (ids.length === 0) {
      setCounts({})
      setAnswered(new Set())
      return
    }
    const [meTooRes, explanationRes] = await Promise.all([
      supabase.from('topic_me_toos').select('topic_id').in('topic_id', ids),
      supabase.from('explanations').select('topic_id').in('topic_id', ids),
    ])
    if (!meTooRes.error && meTooRes.data) {
      const map = {}
      for (const r of meTooRes.data) map[r.topic_id] = (map[r.topic_id] || 0) + 1
      setCounts(map)
    }
    if (!explanationRes.error && explanationRes.data) {
      setAnswered(new Set(explanationRes.data.map((r) => r.topic_id)))
    }
  }

  useEffect(() => {
    loadTopics()
  }, [])

  // Realtime: new topics, me-toos, and explanations (for the Needs help filter)
  useEffect(() => {
    const channel = supabase
      .channel('home-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'topics' }, (payload) => {
        const t = payload.new
        setTopics((prev) => (prev.some((x) => x.id === t.id) ? prev : [t, ...prev]))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'topic_me_toos' }, (payload) => {
        const topicId = payload.new.topic_id
        setCounts((prev) => ({ ...prev, [topicId]: (prev[topicId] || 0) + 1 }))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'explanations' }, (payload) => {
        const topicId = payload.new.topic_id
        setAnswered((prev) => {
          if (prev.has(topicId)) return prev
          const next = new Set(prev)
          next.add(topicId)
          return next
        })
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  async function handleMeToo(topicId) {
    if (localMeToos.has(topicId) || pendingMeToo === topicId) return
    setPendingMeToo(topicId)
    const { error } = await supabase
      .from('topic_me_toos')
      .insert({ topic_id: topicId, browser_id: BROWSER_ID })
    setPendingMeToo(null)
    if (error) {
      // unique violation means already counted (maybe from another tab) - treat as success locally
      const msg = (error.message || '').toLowerCase()
      if (error.code === '23505' || msg.includes('duplicate') || msg.includes('unique')) {
        const next = new Set(localMeToos)
        next.add(topicId)
        setLocalMeToos(next)
        saveLocalMeToos(next)
        return
      }
      setBanner(`Couldn't add your "Me too": ${error.message}`)
      setTimeout(() => setBanner(''), 4000)
      return
    }
    const next = new Set(localMeToos)
    next.add(topicId)
    setLocalMeToos(next)
    saveLocalMeToos(next)
  }

  const sorted = useMemo(() => {
    return [...topics].sort((a, b) => {
      const ca = counts[a.id] || 0
      const cb = counts[b.id] || 0
      if (cb !== ca) return cb - ca
      return new Date(b.created_at) - new Date(a.created_at)
    })
  }, [topics, counts])

  const visibleTopics = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sorted.filter((t) => {
      if (filter === 'needs-help' && answered.has(t.id)) return false
      if (!q) return true
      return [t.title, t.details, t.author_name].some((value) =>
        (value || '').toLowerCase().includes(q)
      )
    })
  }, [sorted, query, filter, answered])

  const needsHelpCount = useMemo(
    () => sorted.reduce((n, t) => (answered.has(t.id) ? n : n + 1), 0),
    [sorted, answered]
  )

  return (
    <main className="page">
      <div className="shell">
        <Header />
        {banner && <div className="banner info" role="status">{banner}</div>}

        <TopicForm onCreated={() => {
          setBanner('Topic posted! It is now in the list below.')
          setTimeout(() => setBanner(''), 3500)
        }} />

        <section className="feed" aria-labelledby="feed-heading">
          <div className="section-head">
            <div>
              <p className="eyebrow">The feed</p>
              <h2 id="feed-heading">Topics people want explained</h2>
            </div>
            <p className="muted small">
              {visibleTopics.length === topics.length
                ? `${topics.length} topic${topics.length === 1 ? '' : 's'}`
                : `${visibleTopics.length} of ${topics.length} topics`}
            </p>
          </div>

          <div className="feed-tools">
            <div className="search-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input
                type="search"
                placeholder="Search topics..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search topics"
                autoComplete="off"
                enterKeyHint="search"
              />
            </div>
            <div className="filter-tabs" role="group" aria-label="Filter topics">
              <button
                type="button"
                className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
                aria-pressed={filter === 'all'}
              >
                All
              </button>
              <button
                type="button"
                className={`filter-tab ${filter === 'needs-help' ? 'active' : ''}`}
                onClick={() => setFilter('needs-help')}
                aria-pressed={filter === 'needs-help'}
              >
                Needs help
                <span className="filter-count" aria-hidden="true">{needsHelpCount}</span>
              </button>
            </div>
          </div>

          {loading && <div className="card empty">Loading topics…</div>}
          {loadError && (
            <div className="card notice error">
              <p><strong>Couldn't load topics.</strong> {loadError}</p>
              <p className="muted small">Make sure you ran the SQL setup script in Supabase and that your .env.local keys are correct.</p>
            </div>
          )}
          {!loading && !loadError && sorted.length === 0 && (
            <div className="card empty">
              <p className="empty-title">No topics yet.</p>
              <p className="muted">Be the first to ask — someone out there knows the answer.</p>
            </div>
          )}
          {!loading && !loadError && sorted.length > 0 && visibleTopics.length === 0 && (
            <div className="card empty">
              <p className="empty-title">
                {filter === 'needs-help' && !query.trim()
                  ? 'No topics need help right now.'
                  : 'No topics match your search.'}
              </p>
              <p className="muted">Try a different search or switch back to All.</p>
              <button
                type="button"
                className="btn ghost empty-action"
                onClick={() => { setQuery(''); setFilter('all') }}
              >
                Clear filters
              </button>
            </div>
          )}

          <div className="topic-list">
            {visibleTopics.map((t) => (
              <TopicCard
                key={t.id}
                topic={t}
                meTooCount={counts[t.id] || 0}
                hasMeToo={localMeToos.has(t.id)}
                onMeToo={handleMeToo}
                busy={pendingMeToo === t.id}
              />
            ))}
          </div>
        </section>

        <footer className="footer">
          <p><span className="brand-inline">Samjha Do</span> — because everyone gets stuck sometimes.</p>
        </footer>
      </div>
    </main>
  )
}

function TopicPage({ topicId, onHome }) {
  const [topic, setTopic] = useState(null)
  const [explanations, setExplanations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [meTooCount, setMeTooCount] = useState(0)
  const [localMeToos, setLocalMeToos] = useState(() => loadLocalMeToos())
  const [pendingMeToo, setPendingMeToo] = useState(false)

  // form
  const [body, setBody] = useState('')
  const [name, setName] = useState('')
  const [meetLink, setMeetLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [formOk, setFormOk] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      const [tRes, eRes, cRes] = await Promise.all([
        supabase.from('topics').select('id, title, details, author_name, created_at').eq('id', topicId).single(),
        supabase.from('explanations').select('id, topic_id, body, author_name, meet_link, created_at').eq('topic_id', topicId).order('created_at', { ascending: true }),
        supabase.from('topic_me_toos').select('topic_id').eq('topic_id', topicId),
      ])
      if (cancelled) return
      if (tRes.error) {
        setError(tRes.error.code === 'PGRST116' ? 'This topic was not found.' : tRes.error.message)
        setLoading(false)
        return
      }
      setTopic(tRes.data)
      setExplanations(eRes.data || [])
      setMeTooCount((cRes.data || []).length)
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [topicId])

  // Realtime for explanations on this topic
  useEffect(() => {
    const channel = supabase
      .channel(`topic-${topicId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'explanations', filter: `topic_id=eq.${topicId}` }, (payload) => {
        const ex = payload.new
        setExplanations((prev) => (prev.some((x) => x.id === ex.id) ? prev : [...prev, ex]))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'topic_me_toos', filter: `topic_id=eq.${topicId}` }, () => {
        setMeTooCount((n) => n + 1)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [topicId])

  // Keep the browser tab title in sync with the open topic.
  useEffect(() => {
    const base = 'Samjha Do — Get help understanding any topic'
    document.title = topic ? `${topic.title} — Samjha Do` : base
    return () => { document.title = base }
  }, [topic])

  async function handleMeToo() {
    if (localMeToos.has(topicId) || pendingMeToo) return
    setPendingMeToo(true)
    const { error: err } = await supabase.from('topic_me_toos').insert({ topic_id: topicId, browser_id: BROWSER_ID })
    setPendingMeToo(false)
    if (err) {
      const msg = (err.message || '').toLowerCase()
      if (err.code === '23505' || msg.includes('duplicate') || msg.includes('unique')) {
        const next = new Set(localMeToos); next.add(topicId); setLocalMeToos(next); saveLocalMeToos(next)
        return
      }
      return
    }
    const next = new Set(localMeToos); next.add(topicId); setLocalMeToos(next); saveLocalMeToos(next)
  }

  async function submitExplanation(e) {
    e.preventDefault()
    const b = body.trim()
    if (!b) { setFormError('Please write an explanation.'); return }
    if (b.length < 10) { setFormError('Please write at least 10 characters so your explanation really helps.'); return }
    const link = meetLink.trim()
    if (link && !isValidMeetLink(link)) { setFormError('Please use a Google Meet link that starts with https://meet.google.com/ (for example, https://meet.google.com/abc-defg-hij).'); return }
    setBusy(true)
    setFormError('')
    setFormOk('')
    const { error: err } = await supabase.from('explanations').insert({
      topic_id: topicId,
      body: b,
      author_name: name.trim() || null,
      meet_link: link ? normalizeMeetLink(link) : null,
    })
    setBusy(false)
    if (err) { setFormError(err.message); return }
    setBody('')
    setMeetLink('')
    setFormOk('Thanks for explaining! Your answer is live.')
    setTimeout(() => setFormOk(''), 4000)
  }

  const hasMeToo = localMeToos.has(topicId)

  return (
    <main className="page">
      <div className="shell">
        <Header compact onHome={onHome} />

        <a className="back-link" href="#" onClick={(e) => { e.preventDefault(); onHome() }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
          Back to all topics
        </a>

        {loading && <div className="card empty">Loading topic…</div>}
        {error && (
          <div className="card notice error">
            <p><strong>{error}</strong></p>
            <p><a className="link" href="#" onClick={(e) => { e.preventDefault(); onHome() }}>Go back home</a></p>
          </div>
        )}

        {topic && (
          <>
            <article className="card topic-hero">
              <p className="eyebrow">Someone wants to understand</p>
              <h1 className="topic-hero-title">{topic.title}</h1>
              {topic.details && <p className="topic-hero-details">{topic.details}</p>}
              <div className="topic-meta">
                <span className="meta-pill">
                  <span className="meta-dot" aria-hidden="true" />
                  {topic.author_name ? `Asked by ${topic.author_name}` : 'Asked anonymously'}
                </span>
                <span className="meta-time">{formatTime(topic.created_at)}</span>
              </div>
              <div className="topic-actions">
                <button
                  type="button"
                  className={`btn me-too ${hasMeToo ? 'active' : ''}`}
                  onClick={handleMeToo}
                  disabled={pendingMeToo || hasMeToo}
                  aria-pressed={hasMeToo}
                >
                  <span className="me-too-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V5a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 9.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>
                  </span>
                  <span className="me-too-label">{hasMeToo ? 'Me too!' : 'Me too'}</span>
                  <span className="me-too-count">{meTooCount}</span>
                </button>
                <ShareButton topicId={topic.id} topicTitle={topic.title} />
                <span className="muted small">{meTooCount} {meTooCount === 1 ? 'person wants' : 'people want'} this explained</span>
              </div>
            </article>

            <section className="answers" aria-labelledby="answers-heading">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Explanations</p>
                  <h2 id="answers-heading">{explanations.length === 0 ? 'No explanations yet' : `${explanations.length} explanation${explanations.length === 1 ? '' : 's'}`}</h2>
                </div>
              </div>

              {explanations.length === 0 && (
                <div className="card empty soft">
                  <p className="empty-title">Nobody has explained this yet.</p>
                  <p className="muted">If you understand it, your explanation could be the one that makes it click.</p>
                </div>
              )}

              <div className="answer-list">
                {explanations.map((ex) => (
                  <article key={ex.id} className="card answer-card">
                    <div className="answer-top">
                      <div className="avatar" aria-hidden="true">{(ex.author_name || 'A').trim().charAt(0).toUpperCase()}</div>
                      <div>
                        <p className="answer-author">{ex.author_name || 'Anonymous helper'}</p>
                        <p className="answer-time">{formatTime(ex.created_at)}</p>
                      </div>
                    </div>
                    <p className="answer-body">{ex.body}</p>
                    {ex.meet_link && (
                      <a className="meet-link" href={ex.meet_link} target="_blank" rel="noopener noreferrer">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>
                        <span>Join Google Meet to talk it through</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="ext"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </section>

            <section className="card form-card" aria-labelledby="explain-heading">
              <div className="card-head">
                <p className="eyebrow">You can help</p>
                <h2 id="explain-heading">Explain this topic</h2>
                <p className="muted">Write it the way you wish someone had explained it to you.</p>
              </div>
              <form onSubmit={submitExplanation} className="form-inner">
                <label className="field">
                  <span>Your explanation <span className="req">*</span></span>
                  <textarea
                    placeholder="Break it down simply. An example helps a lot."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={6}
                    maxLength={5000}
                    required
                  />
                  <span className="field-hint">{body.trim().length}/5000</span>
                </label>
                <div className="field-row">
                  <label className="field">
                    <span>Your name <span className="opt">(optional)</span></span>
                    <input
                      type="text"
                      placeholder="How should we credit you?"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={40}
                    />
                  </label>
                  <label className="field">
                    <span>Google Meet link <span className="opt">(optional)</span></span>
                    <input
                      type="url"
                      placeholder="https://meet.google.com/..."
                      value={meetLink}
                      onChange={(e) => setMeetLink(e.target.value)}
                      maxLength={200}
                      inputMode="url"
                    />
                  </label>
                </div>
                <p className="field-note muted small">Add a Meet link if you're happy to walk someone through it live.</p>
                {formError && <p className="form-error" role="alert">{formError}</p>}
                {formOk && <p className="form-ok" role="status">{formOk}</p>}
                <button type="submit" className="btn primary" disabled={busy}>
                  {busy ? 'Posting…' : 'Post explanation'}
                </button>
              </form>
            </section>
          </>
        )}

        <footer className="footer">
          <p><span className="brand-inline">Samjha Do</span> — because everyone gets stuck sometimes.</p>
        </footer>
      </div>
    </main>
  )
}

export default function App() {
  const { topicId, goHome } = useHashRoute()

  if (!supabase) return <ConfigNotice />
  if (topicId) return <TopicPage topicId={topicId} onHome={goHome} />
  return <Home />
}
