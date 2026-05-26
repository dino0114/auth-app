import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'

function AdminRecords() {
  const [bookings, setBookings] = useState([])
  const [rooms, setRooms] = useState([])
  const [user, setUser] = useState(null)
  const [search, setSearch] = useState('')
  const [filterRoom, setFilterRoom] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [page, setPage] = useState(1)
  const ROWS_PER_PAGE = 10
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'admin' && u?.role !== 'superadmin') return navigate('/dashboard')
    setUser(u)
    fetchData()
  }, [])

  const fetchData = async () => {
    const headers = { Authorization: `Bearer ${token}` }
    const [bookingsRes, roomsRes] = await Promise.all([
      axios.get('http://localhost:5000/api/admin/bookings?page=1&limit=1000', { headers }),
      axios.get('http://localhost:5000/api/admin/rooms', { headers }),
    ])
    setBookings(bookingsRes.data.bookings)
    setRooms(roomsRes.data)
  }

  const exportCSV = () => {
    const headers = ['Booked By', 'Email', 'Room', 'Date', 'Start', 'End', 'Purpose', 'Attendees', 'Reference', 'Status']
    const rows = filtered.map(b => [
      b.user?.name || '', b.user?.email || '', b.room?.name || '',
      b.date, b.startTime, b.endTime, b.purpose, b.attendees, b.reference || '', b.status,
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'records.csv'
    a.click()
  }

  const exportPDF = () => {
    const printContent = `
      <html><head><title>Booking Records</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h2 { color: #0f172a; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
        th { background: #0f172a; color: #fff; padding: 8px 10px; text-align: left; }
        td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
        tr:nth-child(even) { background: #f8fafc; }
      </style></head>
      <body>
        <h2>Booking Records</h2>
        <p>Generated: ${new Date().toLocaleString()}</p>
        <table>
          <thead><tr>
            <th>Booked By</th><th>Room</th><th>Date</th>
            <th>Time Slot</th><th>Purpose</th><th>Status</th>
          </tr></thead>
          <tbody>
            ${filtered.map(b => `<tr>
              <td>${b.user?.name || b.user?.email || ''}</td>
              <td>${b.room?.name || ''}</td>
              <td>${b.date}</td>
              <td>${b.startTime} - ${b.endTime}</td>
              <td>${b.purpose}</td>
              <td>${b.status}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </body></html>
    `
    const win = window.open('', '_blank')
    win.document.write(printContent)
    win.document.close()
    win.print()
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    })
  }

  const formatTime = (t) => {
    if (!t) return ''
    const [h, m] = t.split(':')
    const hour = parseInt(h)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const h12 = hour % 12 || 12
    return `${h12}:${m} ${ampm}`
  }

  const statusConfig = {
    upcoming:  { bg: '#eff6ff', color: '#2563eb', dot: '#2563eb', label: 'Upcoming'  },
    confirmed: { bg: '#eff6ff', color: '#2563eb', dot: '#2563eb', label: 'Confirmed' },
    pending:   { bg: '#fffbeb', color: '#d97706', dot: '#d97706', label: 'Pending'   },
    completed: { bg: '#f0fdf4', color: '#16a34a', dot: '#16a34a', label: 'Completed' },
    cancelled: { bg: '#fef2f2', color: '#ef4444', dot: '#ef4444', label: 'Cancelled' },
    rejected:  { bg: '#fef2f2', color: '#ef4444', dot: '#ef4444', label: 'Rejected'  },
  }

  const filtered = bookings.filter(b => {
    const q = search.toLowerCase()
    const matchSearch = search === '' ? true :
      b.user?.name?.toLowerCase().includes(q) ||
      b.user?.email?.toLowerCase().includes(q) ||
      b.room?.name?.toLowerCase().includes(q) ||
      b.reference?.toLowerCase().includes(q)
    const matchRoom   = filterRoom   === 'all' ? true : b.room?.id === parseInt(filterRoom)
    const matchStatus = filterStatus === 'all' ? true : b.status === filterStatus
    const matchDate   = filterDate   === ''    ? true : b.date === filterDate
    return matchSearch && matchRoom && matchStatus && matchDate
  })

  const totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE)
  const paginated  = filtered.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE)

  const handleFilterChange = (setter) => (val) => { setter(val); setPage(1) }
  const hasFilters = search || filterRoom !== 'all' || filterStatus !== 'all' || filterDate

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'A'

  return (
    <div style={s.wrapper}>
      <AdminSidebar user={user} />

      <div style={s.main}>

        {/* Top Nav */}
        <div style={s.topNav}>
          <div style={s.navLogo}>
            <div style={s.navLogoBox}>
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
                <rect x="1" y="1" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
                <rect x="10" y="1" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
                <rect x="1" y="10" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
                <rect x="10" y="10" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
              </svg>
            </div>
            <div style={s.navLogoText}>RoomRes</div>
            <div style={s.navAdminBadge}>ADMIN</div>
          </div>
          <div style={s.navSearchWrap}>
            <svg style={s.navSearchIcon} viewBox="0 0 20 20" fill="none" width="15" height="15">
              <circle cx="9" cy="9" r="6" stroke="#94a3b8" strokeWidth="1.6"/>
              <path d="M13.5 13.5L17 17" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
            <input
              style={s.navSearch}
              placeholder="Search rooms, bookings..."
              value={search}
              onChange={e => handleFilterChange(setSearch)(e.target.value)}
            />
          </div>
          <div style={s.navRight}>
            <div style={s.avatarWrap}>
              <div style={s.navAvatar}>{initials}</div>
              <div>
                <div style={s.navAvatarName}>{user?.name || 'Admin'}</div>
                <div style={s.navAvatarRole}>Admin</div>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div style={s.content}>

          <div style={s.pageHeader}>
            <h2 style={s.title}>Records</h2>
            <p style={s.sub}>Full booking history — search, filter, and export</p>
          </div>

          {/* Filters */}
          <div style={s.filtersRow}>
            <div style={s.filterSearchWrap}>
              <svg style={s.filterIcon} viewBox="0 0 20 20" fill="none" width="14" height="14">
                <circle cx="9" cy="9" r="6" stroke="#94a3b8" strokeWidth="1.5"/>
                <path d="M13.5 13.5L17 17" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <input
                style={s.filterSearch}
                placeholder="Search by name or room..."
                value={search}
                onChange={e => handleFilterChange(setSearch)(e.target.value)}
              />
            </div>
            <div style={s.selectWrap}>
              <select style={s.select} value={filterRoom} onChange={e => handleFilterChange(setFilterRoom)(e.target.value)}>
                <option value="all">All Rooms</option>
                {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <svg style={s.chevron} viewBox="0 0 20 20" fill="none" width="14" height="14">
                <path d="M5 7l5 5 5-5" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div style={s.selectWrap}>
              <select style={s.select} value={filterStatus} onChange={e => handleFilterChange(setFilterStatus)(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="rejected">Rejected</option>
              </select>
              <svg style={s.chevron} viewBox="0 0 20 20" fill="none" width="14" height="14">
                <path d="M5 7l5 5 5-5" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <input
              type="date"
              style={s.dateInput}
              value={filterDate}
              onChange={e => handleFilterChange(setFilterDate)(e.target.value)}
            />
            <div style={{ flex: 1 }} />
            {hasFilters && (
              <button style={s.clearBtn} onClick={() => { setSearch(''); setFilterRoom('all'); setFilterStatus('all'); setFilterDate(''); setPage(1) }}>
                ✕ Clear
              </button>
            )}
            <button style={s.csvBtn} onClick={exportCSV}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" style={{ marginRight: 6 }}>
                <path d="M10 3v10M6 9l4 4 4-4" stroke="#374151" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M3 15h14" stroke="#374151" strokeWidth="1.6" strokeLinecap="round"/>
              </svg>
              Export CSV
            </button>
            <button style={s.pdfBtn} onClick={exportPDF}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" style={{ marginRight: 6 }}>
                <rect x="3" y="2" width="14" height="16" rx="2" stroke="#ef4444" strokeWidth="1.4"/>
                <path d="M7 7h6M7 10h6M7 13h4" stroke="#ef4444" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              Export PDF
            </button>
          </div>

          {/* Table — no ACTIONS column */}
          <div style={s.tableCard}>
            <table style={s.table}>
              <thead>
                <tr>
                  {['BOOKED BY','ROOM','DATE','TIME SLOT','PURPOSE','STATUS'].map(h => (
                    <th key={h} style={s.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={6} style={s.emptyRow}>No records found.</td>
                  </tr>
                )}
                {paginated.map((b, idx) => {
                  const cfg = statusConfig[b.status] || { bg: '#f1f5f9', color: '#64748b', dot: '#94a3b8', label: b.status }
                  return (
                    <tr
                      key={b.id}
                      style={{ ...s.tr, borderBottom: idx === paginated.length - 1 ? 'none' : '1px solid #f1f5f9' }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fff'}
                    >
                      <td style={s.td}><span style={s.nameCell}>{b.user?.name || b.user?.email || '—'}</span></td>
                      <td style={s.td}>{b.room?.name || '—'}</td>
                      <td style={s.td}>{formatDate(b.date)}</td>
                      <td style={s.td}>
                        <span style={s.timeSlot}>
                          <span style={s.timeNum}>{formatTime(b.startTime)}</span>
                          <span style={s.timeSep}> - </span>
                          <span style={s.timeAmp}>{formatTime(b.endTime)}</span>
                        </span>
                      </td>
                      <td style={s.td}>{b.purpose}</td>
                      <td style={s.td}>
                        <span style={{ ...s.statusTag, backgroundColor: cfg.bg, color: cfg.color }}>
                          <span style={{ ...s.statusDot, backgroundColor: cfg.dot }} />
                          {cfg.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={s.pagination}>
              <button style={{ ...s.pageBtn, opacity: page === 1 ? 0.4 : 1 }} onClick={() => setPage(p => p - 1)} disabled={page === 1}>← Prev</button>
              <div style={s.pageNumbers}>
                {Array.from({ length: totalPages }).map((_, i) => {
                  const p = i + 1
                  const show = p === 1 || p === totalPages || Math.abs(p - page) <= 1
                  const isEllipsis = Math.abs(p - page) === 2 && p !== 1 && p !== totalPages
                  if (isEllipsis) return <span key={p} style={s.ellipsis}>...</span>
                  if (!show) return null
                  return (
                    <button key={p} style={{ ...s.pageNum, ...(page === p ? s.pageNumActive : {}) }} onClick={() => setPage(p)}>{p}</button>
                  )
                })}
              </div>
              <button style={{ ...s.pageBtn, opacity: page === totalPages ? 0.4 : 1 }} onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>Next →</button>
            </div>
          )}

          {filtered.length > 0 && (
            <div style={s.rowCount}>
              Showing {(page - 1) * ROWS_PER_PAGE + 1}–{Math.min(page * ROWS_PER_PAGE, filtered.length)} of {filtered.length} records
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const s = {
  wrapper:      { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: "'Inter','Segoe UI',sans-serif" },
  main:         { marginLeft: '220px', flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' },
  topNav:       { display: 'flex', alignItems: 'center', padding: '0 32px', height: '56px', backgroundColor: '#fff', borderBottom: '1px solid #f1f5f9', position: 'sticky', top: 0, zIndex: 99, gap: '16px' },
  navLogo:      { display: 'flex', alignItems: 'center', gap: '8px', minWidth: '130px' },
  navLogoBox:   { background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', borderRadius: '8px', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  navLogoText:  { fontWeight: '700', fontSize: '15px', color: '#0f172a', letterSpacing: '-0.3px' },
  navAdminBadge:{ fontSize: '10px', color: '#64748b', fontWeight: '600', letterSpacing: '0.5px', marginLeft: '2px' },
  navSearchWrap:{ flex: 1, position: 'relative', maxWidth: '360px' },
  navSearchIcon:{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' },
  navSearch:    { width: '100%', padding: '8px 14px 8px 36px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '13px', color: '#0f172a', backgroundColor: '#f8fafc', outline: 'none', boxSizing: 'border-box' },
  navRight:     { marginLeft: 'auto', display: 'flex', alignItems: 'center' },
  avatarWrap:   { display: 'flex', alignItems: 'center', gap: '10px' },
  navAvatar:    { width: '34px', height: '34px', borderRadius: '50%', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '13px', flexShrink: 0 },
  navAvatarName:{ fontSize: '13px', fontWeight: '600', color: '#0f172a', lineHeight: '1.3' },
  navAvatarRole:{ fontSize: '11px', color: '#2563eb', fontWeight: '500' },
  content:      { padding: '28px 32px', flex: 1 },
  pageHeader:   { marginBottom: '20px' },
  title:        { fontSize: '26px', fontWeight: '700', color: '#0f172a', margin: 0, marginBottom: '4px' },
  sub:          { fontSize: '13px', color: '#94a3b8', margin: 0 },
  filtersRow:      { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' },
  filterSearchWrap:{ position: 'relative' },
  filterIcon:      { position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' },
  filterSearch:    { padding: '9px 14px 9px 32px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '13px', color: '#0f172a', backgroundColor: '#fff', outline: 'none', width: '200px' },
  selectWrap:      { position: 'relative', display: 'inline-flex', alignItems: 'center' },
  select:          { padding: '9px 34px 9px 12px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '13px', color: '#374151', backgroundColor: '#fff', outline: 'none', cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none' },
  chevron:         { position: 'absolute', right: '9px', pointerEvents: 'none' },
  dateInput:       { padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '13px', color: '#374151', backgroundColor: '#fff', outline: 'none', cursor: 'pointer' },
  clearBtn:        { padding: '9px 14px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  csvBtn:          { display: 'inline-flex', alignItems: 'center', padding: '9px 16px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', color: '#374151', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  pdfBtn:          { display: 'inline-flex', alignItems: 'center', padding: '9px 16px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  tableCard:    { backgroundColor: '#fff', borderRadius: '14px', border: '1px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', overflow: 'hidden', marginBottom: '16px' },
  table:        { width: '100%', borderCollapse: 'collapse' },
  th:           { padding: '13px 22px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#94a3b8', letterSpacing: '0.6px', backgroundColor: '#fff', borderBottom: '1px solid #f1f5f9' },
  tr:           { backgroundColor: '#fff', transition: 'background 0.1s' },
  td:           { padding: '17px 22px', fontSize: '13.5px', color: '#0f172a', verticalAlign: 'middle' },
  emptyRow:     { padding: '60px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' },
  nameCell:     { fontWeight: '600', color: '#0f172a' },
  timeSlot:     { whiteSpace: 'nowrap', fontSize: '13px' },
  timeNum:      { color: '#0f172a', fontWeight: '500' },
  timeSep:      { color: '#94a3b8', margin: '0 1px' },
  timeAmp:      { color: '#64748b', fontSize: '11px', fontWeight: '600' },
  statusTag:    { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 11px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', whiteSpace: 'nowrap' },
  statusDot:    { width: '7px', height: '7px', borderRadius: '50%', flexShrink: 0 },
  pagination:   { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '8px' },
  pageBtn:      { padding: '8px 16px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  pageNumbers:  { display: 'flex', gap: '4px', alignItems: 'center' },
  pageNum:      { width: '36px', height: '36px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  pageNumActive:{ backgroundColor: '#0f172a', color: '#fff', border: '1.5px solid #0f172a' },
  ellipsis:     { fontSize: '13px', color: '#94a3b8', padding: '0 4px' },
  rowCount:     { textAlign: 'center', fontSize: '12px', color: '#94a3b8', marginBottom: '24px' },
}

export default AdminRecords