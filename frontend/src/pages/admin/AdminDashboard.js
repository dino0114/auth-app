import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'
import GlobalSearch from '../../components/GlobalSearch'

function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [bookings, setBookings] = useState([])
  const [pending, setPending] = useState([])
  const [user, setUser] = useState(null)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const fetchData = async () => {
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/admin/stats', { headers }),
        axios.get('http://localhost:5000/api/admin/bookings?page=1&limit=20', { headers }),
      ])
      setStats(statsRes.data)
      setBookings(bookingsRes.data.bookings.slice(0, 8))
      setPending(bookingsRes.data.bookings.filter(b => b.status === 'pending'))
    } catch {
      navigate('/')
    }
  }

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'admin' && u?.role !== 'superadmin') return navigate('/dashboard')
    setUser(u)
    fetchData()
  }, [])

  const statusColor = {
    upcoming:  { bg: '#eff6ff', color: '#2563eb' },
    confirmed: { bg: '#eff6ff', color: '#2563eb' },
    pending:   { bg: '#fffbeb', color: '#d97706' },
    completed: { bg: '#f0fdf4', color: '#16a34a' },
    cancelled: { bg: '#fef2f2', color: '#ef4444' },
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    })
  }

  const statCards = stats ? [
    { icon: '🏠', label: 'Total Rooms',       value: stats.totalRooms,      color: '#eff6ff', iconBg: '#dbeafe' },
    { icon: '👤', label: 'Total Users',       value: stats.totalUsers,      color: '#f0fdf4', iconBg: '#dcfce7' },
    { icon: '📅', label: "Today's Bookings",  value: stats.todayBookings,   color: '#fff7ed', iconBg: '#ffedd5' },
    { icon: '⏳', label: 'Pending Approval',  value: stats.pendingBookings, color: '#fffbeb', iconBg: '#fef9c3' },
  ] : []

  return (
    <div style={s.wrapper}>
      <AdminSidebar user={user} />
      <div style={s.main}>

        {/* Header */}
        <div style={s.header}>
          <div>
            <h2 style={s.title}>Admin Dashboard</h2>
            <p style={s.sub}>Overview of all rooms, bookings, and users</p>
          </div>
          <div style={s.headerRight}>
            <GlobalSearch token={token} />
            <div style={s.avatar}>
              {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A'}
            </div>
            <div>
              <div style={s.headerName}>{user?.name || 'Admin'}</div>
              <div style={s.headerRole}>
                {user?.role === 'superadmin' ? '⭐ Super Admin' : '🛡 Admin'}
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div style={s.statsRow}>
          {statCards.map((st, i) => (
            <div key={i} style={{ ...s.statCard, backgroundColor: st.color }}>
              <div style={{ ...s.statIconBox, backgroundColor: st.iconBg }}>{st.icon}</div>
              <div style={s.statValue}>{st.value}</div>
              <div style={s.statLabel}>{st.label}</div>
            </div>
          ))}
        </div>

        {/* Two Column */}
        <div style={s.twoCol}>

          {/* Pending Approvals — preview only, actions in AdminBookings */}
          <div style={s.section}>
            <div style={s.sectionHeader}>
              <h3 style={s.sectionTitle}>⏳ Pending Approvals</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={s.badge}>{pending.length}</span>
                <span style={s.viewAll} onClick={() => navigate('/admin/bookings')}>
                  View all →
                </span>
              </div>
            </div>

            {pending.length === 0 ? (
              <div style={s.empty}>✅ No pending bookings</div>
            ) : (
              pending.slice(0, 4).map(b => (
                <div key={b.id} style={s.pendingCard}>
                  <div style={s.pendingInfo}>
                    <div style={s.pendingRoom}>{b.room?.name}</div>
                    <div style={s.pendingUser}>👤 {b.user?.name || b.user?.email}</div>
                    <div style={s.pendingMeta}>
                      📅 {formatDate(b.date)} · 🕐 {b.startTime} – {b.endTime}
                    </div>
                    <div style={s.pendingPurpose}>📝 {b.purpose}</div>
                    <div style={s.pendingRef}>🔖 {b.reference}</div>
                  </div>
                  {/* No approve/reject here — go to Bookings page to act */}
                  <button
                    style={s.manageBtn}
                    onClick={() => navigate('/admin/bookings')}
                  >
                    Manage →
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Recent Bookings */}
          <div style={s.section}>
            <div style={s.sectionHeader}>
              <h3 style={s.sectionTitle}>📋 Recent Bookings</h3>
              <span style={s.viewAll} onClick={() => navigate('/admin/bookings')}>
                View all →
              </span>
            </div>
            {bookings.length === 0 ? (
              <div style={s.empty}>No bookings yet</div>
            ) : (
              bookings.map(b => (
                <div key={b.id} style={s.bookingRow}>
                  <div style={s.bookingInfo}>
                    <div style={s.bookingRoom}>{b.room?.name}</div>
                    <div style={s.bookingMeta}>
                      {b.user?.name || b.user?.email} · {formatDate(b.date)}
                    </div>
                  </div>
                  <span style={{
                    ...s.statusTag,
                    backgroundColor: statusColor[b.status]?.bg || '#f1f5f9',
                    color: statusColor[b.status]?.color || '#64748b'
                  }}>
                    {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                  </span>
                </div>
              ))
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

const s = {
  wrapper:     { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, Segoe UI, sans-serif' },
  main:        { marginLeft: '220px', flex: 1, padding: '24px 32px' },
  header:      { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' },
  title:       { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  sub:         { fontSize: '14px', color: '#94a3b8' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '12px' },
  avatar:      { width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '13px' },
  headerName:  { fontSize: '14px', fontWeight: '600', color: '#0f172a' },
  headerRole:  { fontSize: '12px', color: '#94a3b8' },
  statsRow:    { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', marginBottom: '28px' },
  statCard:    { borderRadius: '14px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' },
  statIconBox: { width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' },
  statValue:   { fontSize: '30px', fontWeight: '700', color: '#0f172a' },
  statLabel:   { fontSize: '13px', color: '#64748b' },
  twoCol:      { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' },
  section:     { backgroundColor: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  sectionHeader:{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  sectionTitle: { fontSize: '16px', fontWeight: '700', color: '#0f172a' },
  badge:       { backgroundColor: '#f97316', color: '#fff', fontSize: '12px', fontWeight: '700', padding: '2px 10px', borderRadius: '20px' },
  viewAll:     { fontSize: '13px', color: '#2563eb', cursor: 'pointer', fontWeight: '600' },
  empty:       { textAlign: 'center', padding: '30px', color: '#94a3b8', fontSize: '14px' },
  pendingCard: { backgroundColor: '#fffbeb', borderRadius: '12px', padding: '14px 16px', marginBottom: '10px', border: '1.5px solid #fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' },
  pendingInfo: { flex: 1 },
  pendingRoom: { fontSize: '14px', fontWeight: '700', color: '#0f172a', marginBottom: '2px' },
  pendingUser: { fontSize: '12px', color: '#64748b', marginBottom: '2px' },
  pendingMeta: { fontSize: '12px', color: '#64748b', marginBottom: '2px' },
  pendingPurpose:{ fontSize: '12px', color: '#94a3b8', marginBottom: '2px' },
  pendingRef:  { fontSize: '11px', color: '#d97706', fontWeight: '600' },
  // Replaced approve/reject with a single Manage button
  manageBtn:   { padding: '8px 16px', borderRadius: '8px', border: '1.5px solid #bfdbfe', backgroundColor: '#eff6ff', color: '#2563eb', cursor: 'pointer', fontSize: '12px', fontWeight: '700', whiteSpace: 'nowrap', flexShrink: 0 },
  bookingRow:  { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f1f5f9' },
  bookingInfo: {},
  bookingRoom: { fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '2px' },
  bookingMeta: { fontSize: '12px', color: '#94a3b8' },
  statusTag:   { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', flexShrink: 0 },
}

export default AdminDashboard