import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'

function AdminBookings() {
  const [bookings, setBookings] = useState([])
  const [allBookings, setAllBookings] = useState([])
  const [rooms, setRooms] = useState([])
  const [user, setUser] = useState(null)
  const [view, setView] = useState('list')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [bulkLoading, setBulkLoading] = useState(false)
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [calendarDayModal, setCalendarDayModal] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [showBookModal, setShowBookModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [bookForm, setBookForm] = useState({ roomId: '', date: '', startTime: '', endTime: '', purpose: '', attendees: 1 })
  const [editForm, setEditForm] = useState({ date: '', startTime: '', endTime: '', purpose: '', attendees: 1 })
  const [bookError, setBookError] = useState('')
  const [editError, setEditError] = useState('')
  const [bookLoading, setBookLoading] = useState(false)
  const [editLoading, setEditLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const navigate = useNavigate()
  const location = useLocation()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'admin' && u?.role !== 'superadmin') return navigate('/dashboard')
    setUser(u)
    fetchData(1)
    fetchAllBookings()
  }, [])

  // Auto-open edit modal if redirected from Records page with an editId
  useEffect(() => {
    const editId = location.state?.editId
    if (editId && allBookings.length > 0) {
      const target = allBookings.find(b => b.id === editId)
      if (target) openEdit(target)
      // Clear state so it doesn't re-trigger
      window.history.replaceState({}, '')
    }
  }, [allBookings, location.state])

  const fetchData = async (p = 1) => {
    const headers = { Authorization: `Bearer ${token}` }
    const [bookingsRes, roomsRes] = await Promise.all([
      axios.get(`http://localhost:5000/api/admin/bookings?page=${p}&limit=20`, { headers }),
      axios.get('http://localhost:5000/api/admin/rooms', { headers }),
    ])
    setBookings(bookingsRes.data.bookings)
    setTotalPages(bookingsRes.data.totalPages)
    setRooms(roomsRes.data)
  }

  const fetchAllBookings = async () => {
    const headers = { Authorization: `Bearer ${token}` }
    const res = await axios.get('http://localhost:5000/api/admin/bookings?page=1&limit=1000', { headers })
    setAllBookings(res.data.bookings)
  }

  const refreshAll = (p = page) => {
    fetchData(p)
    fetchAllBookings()
  }

  const handleApprove = async (id) => {
    await axios.patch(`http://localhost:5000/api/admin/bookings/${id}/approve`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    })
    refreshAll()
    setSelectedBooking(null)
    if (calendarDayModal) {
      const updated = allBookings.map(b => b.id === id ? { ...b, status: 'upcoming' } : b)
      setCalendarDayModal({ ...calendarDayModal, bookings: updated.filter(b => b.date === calendarDayModal.date) })
    }
  }

  const handleReject = async (id) => {
    await axios.patch(`http://localhost:5000/api/admin/bookings/${id}/reject`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    })
    refreshAll()
    setSelectedBooking(null)
    if (calendarDayModal) {
      const updated = allBookings.map(b => b.id === id ? { ...b, status: 'cancelled' } : b)
      setCalendarDayModal({ ...calendarDayModal, bookings: updated.filter(b => b.date === calendarDayModal.date) })
    }
  }

  const handleCancel = async () => {
    await axios.patch(`http://localhost:5000/api/admin/bookings/${cancelTarget}/cancel`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    })
    setCancelTarget(null)
    refreshAll()
  }

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const toggleSelectAll = () => {
    const pendingIds = filtered.filter(b => b.status === 'pending').map(b => b.id)
    setSelected(selected.length === pendingIds.length ? [] : pendingIds)
  }

  const handleBulkApprove = async () => {
    if (selected.length === 0) return
    setBulkLoading(true)
    await Promise.all(selected.map(id =>
      axios.patch(`http://localhost:5000/api/admin/bookings/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
    ))
    setSelected([])
    setBulkLoading(false)
    refreshAll()
  }

  const handleBulkReject = async () => {
    if (selected.length === 0) return
    setBulkLoading(true)
    await Promise.all(selected.map(id =>
      axios.patch(`http://localhost:5000/api/admin/bookings/${id}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
    ))
    setSelected([])
    setBulkLoading(false)
    refreshAll()
  }

  const handleBook = async () => {
    setBookError('')
    if (!bookForm.roomId || !bookForm.date || !bookForm.startTime || !bookForm.endTime || !bookForm.purpose) {
      return setBookError('Please fill in all fields.')
    }
    setBookLoading(true)
    try {
      await axios.post('http://localhost:5000/api/bookings', bookForm, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setShowBookModal(false)
      setBookForm({ roomId: '', date: '', startTime: '', endTime: '', purpose: '', attendees: 1 })
      refreshAll()
    } catch (err) {
      setBookError(err.response?.data?.message || 'Booking failed.')
    }
    setBookLoading(false)
  }

  const openEdit = (b) => {
    setEditTarget(b)
    setEditForm({ date: b.date, startTime: b.startTime, endTime: b.endTime, purpose: b.purpose, attendees: b.attendees })
    setEditError('')
    setShowEditModal(true)
  }

  const handleEdit = async () => {
    setEditError('')
    if (!editForm.date || !editForm.startTime || !editForm.endTime || !editForm.purpose) {
      return setEditError('Please fill in all fields.')
    }
    setEditLoading(true)
    try {
      await axios.patch(`http://localhost:5000/api/admin/bookings/${editTarget.id}/edit`, editForm, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setShowEditModal(false)
      setCalendarDayModal(null)
      refreshAll()
    } catch (err) {
      setEditError(err.response?.data?.message || 'Edit failed.')
    }
    setEditLoading(false)
  }

  const openCalendarDay = (dateStr, dayBookings) => {
    if (dayBookings.length === 0) return
    setCalendarDayModal({ date: dateStr, bookings: dayBookings })
  }

  const getDuration = (start, end) => {
    const s = new Date(`2000-01-01T${start}`)
    const e = new Date(`2000-01-01T${end}`)
    const diff = (e - s) / 60000
    if (diff <= 0) return ''
    if (diff < 60) return `${diff} mins`
    const h = Math.floor(diff / 60)
    const m = diff % 60
    return m > 0 ? `${h}h ${m}m` : `${h} hour${h > 1 ? 's' : ''}`
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'long', day: 'numeric', year: 'numeric'
    })
  }

  const formatDateLong = (dateStr) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    })
  }

  const statusColor = {
    upcoming:  { bg: '#eff6ff', color: '#2563eb' },
    confirmed: { bg: '#eff6ff', color: '#2563eb' },
    pending:   { bg: '#fffbeb', color: '#d97706' },
    completed: { bg: '#f0fdf4', color: '#16a34a' },
    cancelled: { bg: '#fef2f2', color: '#ef4444' },
    rejected:  { bg: '#fef2f2', color: '#ef4444' },
  }

  const filters = ['all', 'pending', 'upcoming', 'completed', 'cancelled']

  const filtered = bookings.filter(b => {
    const matchFilter = filter === 'all' ? true : b.status === filter
    const matchSearch = search === '' ? true :
      b.room?.name?.toLowerCase().includes(search.toLowerCase()) ||
      b.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
      b.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      b.reference?.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const pendingFiltered = filtered.filter(b => b.status === 'pending')

  // Calendar helpers
  const getDaysInMonth = (date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    return { firstDay, daysInMonth, year, month }
  }

  const getBookingsForDate = (dateStr) => allBookings.filter(b => b.date === dateStr)

  const { firstDay, daysInMonth, year, month } = getDaysInMonth(calendarMonth)
  const monthName = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const prevMonth = () => setCalendarMonth(new Date(year, month - 1, 1))
  const nextMonth = () => setCalendarMonth(new Date(year, month + 1, 1))
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const todayStr = new Date().toISOString().split('T')[0]

  const monthBookings = allBookings.filter(b => {
    const d = new Date(b.date + 'T00:00:00')
    return d.getFullYear() === year && d.getMonth() === month
  })
  const monthPending  = monthBookings.filter(b => b.status === 'pending').length
  const monthUpcoming = monthBookings.filter(b => b.status === 'upcoming' || b.status === 'confirmed').length

  return (
    <div style={s.wrapper}>
      <AdminSidebar user={user} />
      <div style={s.main}>

        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>Manage Bookings</h2>
            <p style={s.sub}>View, edit, approve, and manage all room bookings</p>
          </div>
          <div style={s.headerBtns}>
            <div style={s.viewToggle}>
              {['list', 'calendar'].map(v => (
                <button
                  key={v}
                  style={{ ...s.toggleBtn, ...(view === v ? s.toggleActive : {}) }}
                  onClick={() => setView(v)}
                >
                  {v === 'list' ? '☰ List' : '📅 Calendar'}
                </button>
              ))}
            </div>
            <button style={s.bookBtn} onClick={() => setShowBookModal(true)}>+ Book a Room</button>
          </div>
        </div>

        {/* LIST VIEW */}
        {view === 'list' && (
          <>
            <div style={s.controls}>
              <input
                style={s.search}
                placeholder="🔍  Search by room, user, or reference..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <div style={s.filterRow}>
                {filters.map(f => (
                  <button
                    key={f}
                    style={{ ...s.filterBtn, ...(filter === f ? s.filterActive : {}) }}
                    onClick={() => { setFilter(f); setSelected([]) }}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                    {f === 'pending' && bookings.filter(b => b.status === 'pending').length > 0 && (
                      <span style={s.filterBadge}>{bookings.filter(b => b.status === 'pending').length}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {filter === 'pending' && pendingFiltered.length > 0 && (
              <div style={s.bulkBar}>
                <div style={s.bulkLeft}>
                  <input type="checkbox" style={s.checkbox}
                    checked={selected.length === pendingFiltered.length && selected.length > 0}
                    onChange={toggleSelectAll}
                  />
                  <span style={s.bulkText}>
                    {selected.length > 0 ? `${selected.length} selected` : `Select all pending (${pendingFiltered.length})`}
                  </span>
                </div>
                {selected.length > 0 && (
                  <div style={s.bulkBtns}>
                    <button style={{ ...s.bulkApproveBtn, opacity: bulkLoading ? 0.7 : 1 }} onClick={handleBulkApprove} disabled={bulkLoading}>
                      {bulkLoading ? '⏳ Processing...' : `✓ Approve All (${selected.length})`}
                    </button>
                    <button style={{ ...s.bulkRejectBtn, opacity: bulkLoading ? 0.7 : 1 }} onClick={handleBulkReject} disabled={bulkLoading}>
                      {bulkLoading ? '⏳ Processing...' : `✕ Reject All (${selected.length})`}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div style={s.list}>
              {filtered.length === 0 && (
                <div style={s.empty}>
                  <div style={s.emptyIcon}>📭</div>
                  <div style={s.emptyText}>No bookings found.</div>
                </div>
              )}
              {filtered.map(b => (
                <div key={b.id} style={{
                  ...s.card,
                  border: selected.includes(b.id) ? '1.5px solid #2563eb' : '1px solid #f1f5f9',
                  backgroundColor: selected.includes(b.id) ? '#f8faff' : '#fff'
                }}>
                  {b.status === 'pending' && filter === 'pending' && (
                    <input type="checkbox" style={s.checkbox} checked={selected.includes(b.id)} onChange={() => toggleSelect(b.id)} />
                  )}
                  <div style={{ ...s.leftBar, backgroundColor: statusColor[b.status]?.color || '#94a3b8' }} />
                  <div style={s.cardInfo}>
                    <div style={s.cardTop}>
                      <div style={s.roomName}>{b.room?.name}</div>
                      <span style={{ ...s.statusTag, backgroundColor: statusColor[b.status]?.bg || '#f1f5f9', color: statusColor[b.status]?.color || '#64748b' }}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </span>
                    </div>
                    <div style={s.userRow}>
                      👤 <strong>{b.user?.name || 'Unknown'}</strong>
                      <span style={s.userEmail}>{b.user?.email}</span>
                    </div>
                    {b.reference && <div style={s.refTag}>🔖 {b.reference}</div>}
                    <div style={s.metaRow}>
                      <span>📅 {formatDate(b.date)}</span>
                      <span>🕐 {b.startTime} – {b.endTime}</span>
                      <span>⏱ {getDuration(b.startTime, b.endTime)}</span>
                      <span>👥 {b.attendees} attendees</span>
                    </div>
                    <div style={s.purpose}>📝 {b.purpose}</div>
                  </div>
                  <div style={s.cardActions}>
                    <button style={s.viewBtn} onClick={() => setSelectedBooking(b)}>View</button>
                    {(b.status === 'upcoming' || b.status === 'confirmed' || b.status === 'pending') && (
                      <button style={s.editBtn} onClick={() => openEdit(b)}>✏️ Edit</button>
                    )}
                    {b.status === 'pending' && (
                      <>
                        <button style={s.approveBtn} onClick={() => handleApprove(b.id)}>✓ Approve</button>
                        <button style={s.rejectBtn} onClick={() => handleReject(b.id)}>✕ Reject</button>
                      </>
                    )}
                    {(b.status === 'upcoming' || b.status === 'confirmed') && (
                      <button style={s.cancelBtn} onClick={() => setCancelTarget(b.id)}>Cancel</button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div style={s.pagination}>
                <button style={{ ...s.pageBtn, opacity: page === 1 ? 0.4 : 1 }} onClick={() => { const p = page - 1; setPage(p); fetchData(p) }} disabled={page === 1}>← Prev</button>
                <span style={s.pageInfo}>Page {page} of {totalPages}</span>
                <button style={{ ...s.pageBtn, opacity: page === totalPages ? 0.4 : 1 }} onClick={() => { const p = page + 1; setPage(p); fetchData(p) }} disabled={page === totalPages}>Next →</button>
              </div>
            )}
          </>
        )}

        {/* CALENDAR VIEW */}
        {view === 'calendar' && (
          <div style={s.calendarWrapper}>
            <div style={s.monthSummary}>
              <div style={s.summaryPill}>
                📅 <strong>{monthBookings.length}</strong> bookings this month
              </div>
              {monthPending > 0 && (
                <div style={{ ...s.summaryPill, backgroundColor: '#fffbeb', color: '#d97706', border: '1px solid #fde68a' }}>
                  ⏳ <strong>{monthPending}</strong> pending
                </div>
              )}
              {monthUpcoming > 0 && (
                <div style={{ ...s.summaryPill, backgroundColor: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe' }}>
                  ✅ <strong>{monthUpcoming}</strong> upcoming
                </div>
              )}
            </div>
            <div style={s.calendarNav}>
              <button style={s.navBtn} onClick={prevMonth}>← Prev</button>
              <h3 style={s.monthTitle}>{monthName}</h3>
              <button style={s.navBtn} onClick={nextMonth}>Next →</button>
            </div>
            <div style={s.legend}>
              <div style={s.legendItem}><div style={{ ...s.dot, backgroundColor: '#d97706' }} /> Pending</div>
              <div style={s.legendItem}><div style={{ ...s.dot, backgroundColor: '#2563eb' }} /> Upcoming</div>
              <div style={s.legendItem}><div style={{ ...s.dot, backgroundColor: '#16a34a' }} /> Completed</div>
              <div style={s.legendItem}><div style={{ ...s.dot, backgroundColor: '#ef4444' }} /> Cancelled</div>
              <div style={s.legendItem}><div style={s.legendToday} /> Today</div>
              <div style={{ marginLeft: 'auto', fontSize: '12px', color: '#94a3b8' }}>💡 Click a date to see bookings</div>
            </div>
            <div style={s.dayHeaders}>
              {dayNames.map(d => (
                <div key={d} style={s.dayHeader}>{d}</div>
              ))}
            </div>
            <div style={s.calendarGrid}>
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} style={s.emptyCell} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const dayBookings = getBookingsForDate(dateStr)
                const isToday = dateStr === todayStr
                const hasBookings = dayBookings.length > 0
                const hasPending   = dayBookings.some(b => b.status === 'pending')
                const hasUpcoming  = dayBookings.some(b => b.status === 'upcoming' || b.status === 'confirmed')
                const hasCompleted = dayBookings.some(b => b.status === 'completed')
                const hasCancelled = dayBookings.some(b => b.status === 'cancelled' || b.status === 'rejected')
                return (
                  <div
                    key={day}
                    onClick={() => openCalendarDay(dateStr, dayBookings)}
                    style={{
                      ...s.dayCell,
                      backgroundColor: isToday ? '#eff6ff' : '#fff',
                      border: isToday ? '2px solid #2563eb' : '1px solid #f1f5f9',
                      cursor: hasBookings ? 'pointer' : 'default',
                      opacity: hasBookings ? 1 : 0.7,
                      boxShadow: hasBookings ? '0 1px 4px rgba(0,0,0,0.06)' : 'none',
                    }}
                  >
                    <div style={{ ...s.dayNum, color: isToday ? '#2563eb' : '#0f172a', fontWeight: isToday ? '700' : '500' }}>
                      {day}
                      {isToday && <span style={s.todayBadge}>Today</span>}
                    </div>
                    {hasBookings && (
                      <>
                        <div style={s.dotRow}>
                          {hasPending   && <div style={{ ...s.dot, backgroundColor: '#d97706' }} />}
                          {hasUpcoming  && <div style={{ ...s.dot, backgroundColor: '#2563eb' }} />}
                          {hasCompleted && <div style={{ ...s.dot, backgroundColor: '#16a34a' }} />}
                          {hasCancelled && <div style={{ ...s.dot, backgroundColor: '#ef4444' }} />}
                        </div>
                        <div style={s.bookingCount}>
                          {dayBookings.length} booking{dayBookings.length !== 1 ? 's' : ''}
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* CALENDAR DAY MODAL */}
      {calendarDayModal && (
        <div style={s.overlay} onClick={() => setCalendarDayModal(null)}>
          <div style={s.dayModal} onClick={e => e.stopPropagation()}>
            <div style={s.dayModalHeader}>
              <div>
                <div style={s.dayModalDate}>{formatDateLong(calendarDayModal.date)}</div>
                <div style={s.dayModalSub}>
                  {calendarDayModal.bookings.length} booking{calendarDayModal.bookings.length !== 1 ? 's' : ''}
                  {calendarDayModal.bookings.filter(b => b.status === 'pending').length > 0 && (
                    <span style={s.pendingBadge}>
                      {calendarDayModal.bookings.filter(b => b.status === 'pending').length} pending
                    </span>
                  )}
                </div>
              </div>
              <button style={s.closeBtn} onClick={() => setCalendarDayModal(null)}>✕</button>
            </div>
            <div style={s.daySummaryRow}>
              {['pending', 'upcoming', 'completed', 'cancelled'].map(st => {
                const count = calendarDayModal.bookings.filter(b =>
                  st === 'upcoming'  ? (b.status === 'upcoming' || b.status === 'confirmed') :
                  st === 'cancelled' ? (b.status === 'cancelled' || b.status === 'rejected') :
                  b.status === st
                ).length
                if (count === 0) return null
                return (
                  <div key={st} style={{ ...s.daySummaryPill, backgroundColor: statusColor[st]?.bg, color: statusColor[st]?.color }}>
                    {count} {st}
                  </div>
                )
              })}
            </div>
            <div style={s.dayModalList}>
              {calendarDayModal.bookings
                .slice()
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map(b => (
                  <div key={b.id} style={s.dayBookingCard}>
                    <div style={{ ...s.dayStrip, backgroundColor: statusColor[b.status]?.color || '#94a3b8' }} />
                    <div style={s.dayCardBody}>
                      <div style={s.dayCardTop}>
                        <div style={s.dayCardTime}>
                          🕐 {b.startTime} – {b.endTime}
                          <span style={s.dayCardDuration}>{getDuration(b.startTime, b.endTime)}</span>
                        </div>
                        <span style={{ ...s.statusTag, backgroundColor: statusColor[b.status]?.bg, color: statusColor[b.status]?.color }}>
                          {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                        </span>
                      </div>
                      <div style={s.dayCardRoom}>🏠 {b.room?.name}</div>
                      <div style={s.dayCardUser}>👤 {b.user?.name || 'Unknown'} <span style={s.dayCardEmail}>{b.user?.email}</span></div>
                      <div style={s.dayCardMeta}>
                        <span>👥 {b.attendees} attendees</span>
                        <span>📝 {b.purpose}</span>
                      </div>
                      {b.reference && <div style={s.dayCardRef}>🔖 {b.reference}</div>}
                      <div style={s.dayCardActions}>
                        {b.status === 'pending' && (
                          <>
                            <button style={s.approveBtn} onClick={() => handleApprove(b.id)}>✓ Approve</button>
                            <button style={s.rejectBtn} onClick={() => handleReject(b.id)}>✕ Reject</button>
                          </>
                        )}
                        {(b.status === 'upcoming' || b.status === 'confirmed' || b.status === 'pending') && (
                          <button style={s.editBtn} onClick={() => { setCalendarDayModal(null); openEdit(b) }}>✏️ Edit</button>
                        )}
                        {(b.status === 'upcoming' || b.status === 'confirmed') && (
                          <button style={s.cancelBtn} onClick={() => { setCalendarDayModal(null); setCancelTarget(b.id) }}>Cancel</button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
            <button style={s.dayModalClose} onClick={() => setCalendarDayModal(null)}>Close</button>
          </div>
        </div>
      )}

      {/* BOOK ROOM MODAL */}
      {showBookModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>Book a Room</h3>
              <button style={s.closeBtn} onClick={() => setShowBookModal(false)}>✕</button>
            </div>
            {bookError && <div style={s.errorBox}>⚠️ {bookError}</div>}
            <label style={s.label}>Room <span style={s.req}>*</span></label>
            <select style={s.input} value={bookForm.roomId} onChange={e => setBookForm({ ...bookForm, roomId: e.target.value })}>
              <option value="">Select a room...</option>
              {rooms.map(r => (
                <option key={r.id} value={r.id}>{r.name} — {r.floor} (up to {r.capacity})</option>
              ))}
            </select>
            <label style={s.label}>Date <span style={s.req}>*</span></label>
            <input type="date" style={s.input} value={bookForm.date} onChange={e => setBookForm({ ...bookForm, date: e.target.value })} />
            <div style={s.timeRow}>
              <div style={{ flex: 1 }}>
                <label style={s.label}>Start Time <span style={s.req}>*</span></label>
                <input type="time" style={s.input} value={bookForm.startTime} onChange={e => setBookForm({ ...bookForm, startTime: e.target.value })} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={s.label}>End Time <span style={s.req}>*</span></label>
                <input type="time" style={s.input} value={bookForm.endTime} onChange={e => setBookForm({ ...bookForm, endTime: e.target.value })} />
              </div>
            </div>
            <label style={s.label}>Purpose <span style={s.req}>*</span></label>
            <input style={s.input} placeholder="e.g. Team Meeting" value={bookForm.purpose} onChange={e => setBookForm({ ...bookForm, purpose: e.target.value })} />
            <label style={s.label}>Attendees</label>
            <input type="number" min="1" style={s.input} value={bookForm.attendees} onChange={e => setBookForm({ ...bookForm, attendees: e.target.value })} />
            <div style={s.btnRow}>
              <button style={s.cancelModalBtn} onClick={() => setShowBookModal(false)}>Cancel</button>
              <button style={{ ...s.saveBtn, opacity: bookLoading ? 0.7 : 1 }} onClick={handleBook} disabled={bookLoading}>
                {bookLoading ? 'Booking...' : '+ Book Room'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT BOOKING MODAL */}
      {showEditModal && editTarget && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>Edit Booking</h3>
              <button style={s.closeBtn} onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div style={s.editRoomLabel}>🏠 {editTarget.room?.name} — booked by {editTarget.user?.name || editTarget.user?.email}</div>
            {editError && <div style={s.errorBox}>⚠️ {editError}</div>}
            <label style={s.label}>Date <span style={s.req}>*</span></label>
            <input type="date" style={s.input} value={editForm.date} onChange={e => setEditForm({ ...editForm, date: e.target.value })} />
            <div style={s.timeRow}>
              <div style={{ flex: 1 }}>
                <label style={s.label}>Start Time <span style={s.req}>*</span></label>
                <input type="time" style={s.input} value={editForm.startTime} onChange={e => setEditForm({ ...editForm, startTime: e.target.value })} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={s.label}>End Time <span style={s.req}>*</span></label>
                <input type="time" style={s.input} value={editForm.endTime} onChange={e => setEditForm({ ...editForm, endTime: e.target.value })} />
              </div>
            </div>
            <label style={s.label}>Purpose <span style={s.req}>*</span></label>
            <input style={s.input} value={editForm.purpose} onChange={e => setEditForm({ ...editForm, purpose: e.target.value })} />
            <label style={s.label}>Attendees</label>
            <input type="number" min="1" style={s.input} value={editForm.attendees} onChange={e => setEditForm({ ...editForm, attendees: e.target.value })} />
            <div style={s.btnRow}>
              <button style={s.cancelModalBtn} onClick={() => setShowEditModal(false)}>Cancel</button>
              <button style={{ ...s.saveBtn, opacity: editLoading ? 0.7 : 1 }} onClick={handleEdit} disabled={editLoading}>
                {editLoading ? 'Saving...' : '✓ Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {selectedBooking && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>Booking Details</h3>
              <button style={s.closeBtn} onClick={() => setSelectedBooking(null)}>✕</button>
            </div>
            <div style={s.refBox}>
              <div style={s.refLabel}>REFERENCE NUMBER</div>
              <div style={s.refNumber}>{selectedBooking.reference || 'N/A'}</div>
              <span style={{ ...s.statusTag, backgroundColor: statusColor[selectedBooking.status]?.bg, color: statusColor[selectedBooking.status]?.color, marginTop: '8px', display: 'inline-block' }}>
                {selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)}
              </span>
            </div>
            <div style={s.detailsBox}>
              {[
                { icon: '🏠', label: 'Room',      value: selectedBooking.room?.name },
                { icon: '👤', label: 'Booked By', value: `${selectedBooking.user?.name} (${selectedBooking.user?.email})` },
                { icon: '📅', label: 'Date',      value: formatDate(selectedBooking.date) },
                { icon: '🕐', label: 'Time',      value: `${selectedBooking.startTime} – ${selectedBooking.endTime}` },
                { icon: '📝', label: 'Purpose',   value: selectedBooking.purpose },
                { icon: '👥', label: 'Attendees', value: `${selectedBooking.attendees} people` },
              ].map((d, i) => (
                <div key={i}>
                  <div style={s.detailRow}>
                    <span style={s.detailIcon}>{d.icon}</span>
                    <div>
                      <div style={s.detailLabel}>{d.label}</div>
                      <div style={s.detailValue}>{d.value}</div>
                    </div>
                  </div>
                  {i < 5 && <div style={s.divider} />}
                </div>
              ))}
            </div>
            <div style={s.modalBtns}>
              {selectedBooking.status === 'pending' && (
                <>
                  <button style={s.modalApproveBtn} onClick={() => handleApprove(selectedBooking.id)}>✓ Approve</button>
                  <button style={s.modalRejectBtn}  onClick={() => handleReject(selectedBooking.id)}>✕ Reject</button>
                </>
              )}
              {(selectedBooking.status === 'upcoming' || selectedBooking.status === 'confirmed') && (
                <button style={s.modalCancelBtn} onClick={() => { setSelectedBooking(null); setCancelTarget(selectedBooking.id) }}>Cancel Booking</button>
              )}
              <button style={s.modalCloseBtn} onClick={() => setSelectedBooking(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL CONFIRMATION */}
      {cancelTarget && (
        <div style={s.overlay}>
          <div style={s.confirmModal}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h3 style={s.confirmTitle}>Cancel Booking?</h3>
            <p style={s.confirmText}>Are you sure you want to cancel this booking? This cannot be undone.</p>
            <div style={s.confirmBtns}>
              <button style={s.confirmNo}  onClick={() => setCancelTarget(null)}>Keep It</button>
              <button style={s.confirmYes} onClick={handleCancel}>Yes, Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const s = {
  wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, Segoe UI, sans-serif' },
  main: { marginLeft: '220px', flex: 1, padding: '24px 32px' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  sub: { fontSize: '14px', color: '#94a3b8' },
  headerBtns: { display: 'flex', gap: '12px', alignItems: 'center' },
  viewToggle: { display: 'flex', backgroundColor: '#f1f5f9', borderRadius: '10px', padding: '4px', gap: '4px' },
  toggleBtn: { padding: '7px 16px', borderRadius: '8px', border: 'none', backgroundColor: 'transparent', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#64748b' },
  toggleActive: { backgroundColor: '#fff', color: '#0f172a', boxShadow: '0 1px 4px rgba(0,0,0,0.1)' },
  bookBtn: { padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  controls: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '16px' },
  search: { padding: '10px 16px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '14px', width: '320px', outline: 'none', color: '#0f172a' },
  filterRow: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  filterBtn: { padding: '7px 16px', borderRadius: '20px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', color: '#64748b', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' },
  filterActive: { backgroundColor: '#0f172a', color: '#fff', border: '1.5px solid #0f172a' },
  filterBadge: { backgroundColor: '#f97316', color: '#fff', fontSize: '11px', fontWeight: '700', padding: '1px 6px', borderRadius: '20px' },
  bulkBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px' },
  bulkLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
  bulkText: { fontSize: '13px', color: '#2563eb', fontWeight: '600' },
  bulkBtns: { display: 'flex', gap: '10px' },
  bulkApproveBtn: { padding: '8px 18px', borderRadius: '8px', border: 'none', backgroundColor: '#22c55e', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '700' },
  bulkRejectBtn: { padding: '8px 18px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '700' },
  checkbox: { width: '16px', height: '16px', cursor: 'pointer', accentColor: '#2563eb' },
  list: { display: 'flex', flexDirection: 'column', gap: '10px' },
  empty: { textAlign: 'center', padding: '60px', backgroundColor: '#fff', borderRadius: '14px' },
  emptyIcon: { fontSize: '48px', marginBottom: '12px' },
  emptyText: { fontSize: '16px', color: '#94a3b8' },
  card: { borderRadius: '14px', padding: '18px 22px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', transition: 'border 0.2s' },
  leftBar: { width: '4px', height: '80px', borderRadius: '4px', flexShrink: 0 },
  cardInfo: { flex: 1 },
  cardTop: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' },
  roomName: { fontSize: '16px', fontWeight: '700', color: '#0f172a' },
  statusTag: { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' },
  userRow: { fontSize: '13px', color: '#64748b', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' },
  userEmail: { color: '#94a3b8', fontSize: '12px' },
  refTag: { fontSize: '12px', color: '#d97706', fontWeight: '600', marginBottom: '6px' },
  metaRow: { display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '13px', color: '#64748b', marginBottom: '4px' },
  purpose: { fontSize: '13px', color: '#94a3b8' },
  cardActions: { display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 },
  viewBtn: { padding: '7px 18px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  editBtn: { padding: '7px 18px', borderRadius: '8px', border: '1.5px solid #bfdbfe', backgroundColor: '#eff6ff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#2563eb' },
  approveBtn: { padding: '7px 18px', borderRadius: '8px', border: 'none', backgroundColor: '#22c55e', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '700' },
  rejectBtn: { padding: '7px 18px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '700' },
  cancelBtn: { padding: '7px 18px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '24px' },
  pageBtn: { padding: '8px 20px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  pageInfo: { fontSize: '13px', color: '#64748b', fontWeight: '500' },
  calendarWrapper: { backgroundColor: '#fff', borderRadius: '14px', padding: '24px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  monthSummary: { display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' },
  summaryPill: { display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px', borderRadius: '20px', fontSize: '13px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b' },
  calendarNav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  navBtn: { padding: '8px 18px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  monthTitle: { fontSize: '18px', fontWeight: '700', color: '#0f172a' },
  legend: { display: 'flex', gap: '16px', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #f1f5f9', flexWrap: 'wrap', alignItems: 'center' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748b' },
  legendToday: { width: '14px', height: '14px', borderRadius: '3px', border: '2px solid #2563eb', backgroundColor: '#eff6ff' },
  dayHeaders: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '4px' },
  dayHeader: { textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#94a3b8', padding: '8px 0' },
  calendarGrid: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' },
  emptyCell: { height: '86px' },
  dayCell: { height: '86px', borderRadius: '10px', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '4px', transition: 'box-shadow 0.15s' },
  dayNum: { fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' },
  todayBadge: { fontSize: '10px', backgroundColor: '#2563eb', color: '#fff', padding: '1px 6px', borderRadius: '20px', fontWeight: '700' },
  dotRow: { display: 'flex', gap: '4px', flexWrap: 'wrap' },
  dot: { width: '8px', height: '8px', borderRadius: '50%' },
  bookingCount: { fontSize: '11px', color: '#64748b', fontWeight: '600', marginTop: '2px' },
  dayModal: { backgroundColor: '#fff', borderRadius: '24px', padding: '36px', width: '620px', maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 8px 40px rgba(0,0,0,0.12)' },
  dayModalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' },
  dayModalDate: { fontSize: '18px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  dayModalSub: { fontSize: '13px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' },
  pendingBadge: { backgroundColor: '#fffbeb', color: '#d97706', border: '1px solid #fde68a', padding: '2px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700' },
  daySummaryRow: { display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' },
  daySummaryPill: { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' },
  dayModalList: { display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' },
  dayBookingCard: { display: 'flex', borderRadius: '12px', border: '1px solid #f1f5f9', overflow: 'hidden', backgroundColor: '#fafafa' },
  dayStrip: { width: '5px', flexShrink: 0 },
  dayCardBody: { flex: 1, padding: '14px 16px' },
  dayCardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' },
  dayCardTime: { fontSize: '14px', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' },
  dayCardDuration: { fontSize: '12px', color: '#94a3b8', fontWeight: '500' },
  dayCardRoom: { fontSize: '14px', color: '#2563eb', fontWeight: '600', marginBottom: '3px' },
  dayCardUser: { fontSize: '13px', color: '#64748b', marginBottom: '4px' },
  dayCardEmail: { color: '#94a3b8', fontSize: '12px' },
  dayCardMeta: { display: 'flex', gap: '14px', fontSize: '12px', color: '#94a3b8', marginBottom: '4px', flexWrap: 'wrap' },
  dayCardRef: { fontSize: '11px', color: '#d97706', fontWeight: '600', marginBottom: '10px' },
  dayCardActions: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  dayModalClose: { width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#0f172a,#1e293b)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(148,163,184,0.45)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, fontFamily: 'Inter, Segoe UI, sans-serif' },
  modal: { backgroundColor: '#fff', borderRadius: '24px', padding: '36px', width: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 8px 40px rgba(0,0,0,0.12)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  modalTitle: { fontSize: '20px', fontWeight: '700', color: '#0f172a' },
  closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' },
  editRoomLabel: { fontSize: '14px', color: '#64748b', backgroundColor: '#f8fafc', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px' },
  errorBox: { backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#374151', display: 'block', marginBottom: '6px' },
  req: { color: '#ef4444' },
  input: { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginBottom: '16px', boxSizing: 'border-box', outline: 'none', color: '#0f172a' },
  timeRow: { display: 'flex', gap: '12px' },
  btnRow: { display: 'flex', gap: '12px', marginTop: '4px' },
  cancelModalBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#64748b' },
  saveBtn: { flex: 2, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  refBox: { backgroundColor: '#eff6ff', borderRadius: '12px', padding: '14px 20px', marginBottom: '16px', border: '1.5px dashed #93c5fd', textAlign: 'center' },
  refLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '700', letterSpacing: '1px', marginBottom: '4px' },
  refNumber: { fontSize: '22px', fontWeight: '800', color: '#2563eb', letterSpacing: '1px' },
  detailsBox: { backgroundColor: '#f8fafc', borderRadius: '12px', padding: '4px 20px', marginBottom: '20px' },
  detailRow: { display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '12px 0' },
  divider: { height: '1px', backgroundColor: '#f1f5f9' },
  detailIcon: { fontSize: '20px', marginTop: '2px' },
  detailLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', marginBottom: '2px' },
  detailValue: { fontSize: '14px', color: '#0f172a', fontWeight: '600' },
  modalBtns: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  modalApproveBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: 'none', backgroundColor: '#22c55e', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  modalRejectBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  modalCancelBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  modalCloseBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#0f172a,#1e293b)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  confirmModal: { backgroundColor: '#fff', borderRadius: '24px', padding: '44px', width: '420px', textAlign: 'center', boxShadow: '0 8px 40px rgba(0,0,0,0.12)' },
  confirmTitle: { fontSize: '22px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' },
  confirmText: { fontSize: '14px', color: '#64748b', marginBottom: '24px', lineHeight: '1.6' },
  confirmBtns: { display: 'flex', gap: '12px' },
  confirmNo: { flex: 1, padding: '13px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#64748b' },
  confirmYes: { flex: 1, padding: '13px', borderRadius: '10px', border: 'none', backgroundColor: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
}

export default AdminBookings