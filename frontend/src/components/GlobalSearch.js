import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function GlobalSearch({ token }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const debounceRef = useRef(null)
  const wrapperRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleChange = (e) => {
    const val = e.target.value
    setQuery(val)

    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (val.trim().length < 2) {
      setResults(null)
      setShowDropdown(false)
      return
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await axios.get(`http://localhost:5000/api/admin/search?q=${val}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        setResults(res.data)
        setShowDropdown(true)
      } catch {
        setResults(null)
      }
      setLoading(false)
    }, 350)
  }

  const totalResults = results
    ? results.rooms.length + results.bookings.length + results.users.length
    : 0

  const statusColor = {
    upcoming: { bg: '#eff6ff', color: '#2563eb' },
    pending: { bg: '#fffbeb', color: '#d97706' },
    completed: { bg: '#f0fdf4', color: '#16a34a' },
    cancelled: { bg: '#fef2f2', color: '#ef4444' },
  }

  return (
    <div ref={wrapperRef} style={s.wrapper}>
      <div style={s.inputWrapper}>
        <span style={s.searchIcon}>🔍</span>
        <input
          style={s.input}
          placeholder="Search rooms, bookings, users..."
          value={query}
          onChange={handleChange}
          onFocus={() => results && setShowDropdown(true)}
        />
        {loading && <span style={s.spinner}>⏳</span>}
        {query && (
          <span style={s.clearBtn} onClick={() => {
            setQuery('')
            setResults(null)
            setShowDropdown(false)
          }}>✕</span>
        )}
      </div>

      {showDropdown && results && (
        <div style={s.dropdown}>
          {totalResults === 0 ? (
            <div style={s.noResults}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔍</div>
              No results found for "{query}"
            </div>
          ) : (
            <>
              {/* Rooms */}
              {results.rooms.length > 0 && (
                <div>
                  <div style={s.sectionLabel}>🏠 Rooms</div>
                  {results.rooms.map(r => (
                    <div
                      key={r.id}
                      style={s.resultItem}
                      onClick={() => {
                        navigate('/admin/rooms')
                        setShowDropdown(false)
                        setQuery('')
                      }}
                    >
                      <div style={s.resultIcon}>🏠</div>
                      <div style={s.resultInfo}>
                        <div style={s.resultTitle}>{r.name}</div>
                        <div style={s.resultSub}>{r.floor} · Up to {r.capacity} people</div>
                      </div>
                      <span style={{
                        ...s.resultBadge,
                        backgroundColor: r.status === 'available' ? '#dcfce7' : r.status === 'in-use' ? '#fce7f3' : '#fef9c3',
                        color: r.status === 'available' ? '#16a34a' : r.status === 'in-use' ? '#db2777' : '#b45309'
                      }}>
                        {r.status === 'available' ? 'Available' : r.status === 'in-use' ? 'In Use' : 'Maintenance'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Bookings */}
              {results.bookings.length > 0 && (
                <div>
                  <div style={s.sectionLabel}>📅 Bookings</div>
                  {results.bookings.map(b => (
                    <div
                      key={b.id}
                      style={s.resultItem}
                      onClick={() => {
                        navigate('/admin/bookings')
                        setShowDropdown(false)
                        setQuery('')
                      }}
                    >
                      <div style={s.resultIcon}>📅</div>
                      <div style={s.resultInfo}>
                        <div style={s.resultTitle}>{b.room?.name}</div>
                        <div style={s.resultSub}>
                          {b.user?.name} · {b.date} · {b.startTime}–{b.endTime}
                        </div>
                        <div style={s.resultRef}>🔖 {b.reference}</div>
                      </div>
                      <span style={{
                        ...s.resultBadge,
                        backgroundColor: statusColor[b.status]?.bg || '#f1f5f9',
                        color: statusColor[b.status]?.color || '#64748b'
                      }}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Users */}
              {results.users.length > 0 && (
                <div>
                  <div style={s.sectionLabel}>👤 Users</div>
                  {results.users.map(u => (
                    <div
                      key={u.id}
                      style={s.resultItem}
                      onClick={() => {
                        navigate('/admin/users')
                        setShowDropdown(false)
                        setQuery('')
                      }}
                    >
                      <div style={s.resultIcon}>👤</div>
                      <div style={s.resultInfo}>
                        <div style={s.resultTitle}>{u.name || 'No name'}</div>
                        <div style={s.resultSub}>{u.email} · {u.team || 'No team'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={s.resultFooter}>
                {totalResults} result{totalResults !== 1 ? 's' : ''} found
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

const s = {
  wrapper: { position: 'relative', width: '380px' },
  inputWrapper: { display: 'flex', alignItems: 'center', backgroundColor: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '0 14px', gap: '8px' },
  searchIcon: { fontSize: '16px', color: '#94a3b8', flexShrink: 0 },
  input: { flex: 1, padding: '11px 0', fontSize: '14px', border: 'none', outline: 'none', color: '#0f172a', backgroundColor: 'transparent' },
  spinner: { fontSize: '14px', flexShrink: 0 },
  clearBtn: { fontSize: '14px', color: '#94a3b8', cursor: 'pointer', flexShrink: 0, padding: '2px' },
  dropdown: { position: 'absolute', top: '52px', left: 0, right: 0, backgroundColor: '#fff', borderRadius: '14px', boxShadow: '0 10px 40px rgba(0,0,0,0.12)', border: '1px solid #f1f5f9', zIndex: 300, overflow: 'hidden', maxHeight: '480px', overflowY: 'auto' },
  noResults: { padding: '30px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' },
  sectionLabel: { fontSize: '11px', fontWeight: '700', color: '#94a3b8', letterSpacing: '0.5px', padding: '12px 16px 6px', backgroundColor: '#f8fafc', borderTop: '1px solid #f1f5f9' },
  resultItem: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid #f8fafc', transition: 'background 0.15s' },
  resultIcon: { fontSize: '22px', flexShrink: 0 },
  resultInfo: { flex: 1, overflow: 'hidden' },
  resultTitle: { fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  resultSub: { fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  resultRef: { fontSize: '11px', color: '#d97706', fontWeight: '600', marginTop: '2px' },
  resultBadge: { fontSize: '11px', fontWeight: '600', padding: '3px 8px', borderRadius: '20px', flexShrink: 0 },
  resultFooter: { padding: '10px 16px', textAlign: 'center', fontSize: '12px', color: '#94a3b8', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc' },
}

export default GlobalSearch