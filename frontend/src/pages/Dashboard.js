import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Sidebar from '../components/Sidebar'
import { getUser } from '../utils'

function Dashboard() {
  const [rooms, setRooms] = useState([])
  const [bookings, setBookings] = useState([])
  const [user, setUser] = useState(null)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    setUser(u)
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [roomsRes, bookingsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/rooms'),
        axios.get('http://localhost:5000/api/bookings/my', { headers }),
      ])
      setRooms(roomsRes.data)
      setBookings(bookingsRes.data)
    } catch {
      navigate('/')
    }
  }

  const available = rooms.filter(r => r.status === 'available').length
  const inUse = rooms.filter(r => r.status === 'in-use').length
  const maintenance = rooms.filter(r => r.status === 'maintenance').length
  const myBookings = bookings.filter(b => b.status === 'upcoming').length

  const colorMap = {
    blue: '#dbeafe', green: '#dcfce7', yellow: '#fef9c3',
    pink: '#fce7f3', purple: '#ede9fe', orange: '#ffedd5', teal: '#ccfbf1'
  }

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  })

  const firstName = user?.name?.split(' ')[0] || 'there'

  const stats = [
    {
      icon: <CalendarStatIcon />,
      value: myBookings,
      label: 'My Bookings',
      bg: '#f0f7ff',
      iconColor: '#2563eb',
      iconBg: '#dbeafe',
    },
    {
      icon: <RoomStatIcon />,
      value: available,
      label: 'Rooms Available',
      bg: '#f0fdf4',
      iconColor: '#16a34a',
      iconBg: '#dcfce7',
    },
    {
      icon: <ClockStatIcon />,
      value: inUse,
      label: 'Rooms In Use',
      bg: '#fff7ed',
      iconColor: '#ea580c',
      iconBg: '#ffedd5',
    },
    {
      icon: <WarnStatIcon />,
      value: maintenance,
      label: 'Maintenance',
      bg: '#fffbeb',
      iconColor: '#d97706',
      iconBg: '#fef9c3',
    },
  ]

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  return (
    <div style={s.wrapper}>
      <Sidebar user={user} bookingCount={myBookings} />
      <div style={s.main}>

        {/* Top Header */}
        <div style={s.header}>
          <div style={s.searchBox}>
            <SearchIcon />
            <input style={s.searchInput} placeholder="Search rooms by name or equipment..." />
          </div>
          <div style={s.headerRight}>
            <div style={s.headerAvatar}>
              {initials}
            </div>
            <div>
              <div style={s.headerName}>{user?.name || 'User'}</div>
              <div style={s.headerTeam}>{user?.team || 'Employee'}</div>
            </div>
          </div>
        </div>

        {/* Greeting */}
        <div style={s.greetRow}>
          <h2 style={s.greeting}>{getGreeting()}, {firstName} 👋</h2>
          <p style={s.date}>Here's what's happening today — {today}</p>
        </div>

        {/* Stats */}
        <div style={s.statsRow}>
          {stats.map((st, i) => (
            <div key={i} style={{ ...s.statCard, backgroundColor: st.bg }}>
              <div style={{ ...s.statIconBox, backgroundColor: st.iconBg, color: st.iconColor }}>
                {st.icon}
              </div>
              <div style={s.statRight}>
                <div style={s.statValue}>{st.value}</div>
                <div style={s.statLabel}>{st.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Book */}
        <div style={s.sectionRow}>
          <h3 style={s.sectionTitle}>Quick Book</h3>
          <span style={s.viewAll} onClick={() => navigate('/rooms')}>View all rooms →</span>
        </div>

        {rooms.length === 0 ? (
          <div style={s.emptyState}>
            <div style={s.emptyIcon}>🏠</div>
            <div style={s.emptyTitle}>No rooms available yet</div>
            <div style={s.emptySub}>Rooms will appear here once the admin adds them.</div>
          </div>
        ) : (
          <div style={s.grid}>
            {rooms.slice(0, 4).map(room => (
              <div key={room.id} style={s.card}>
                <div style={{ ...s.cardTop, backgroundColor: colorMap[room.color] || '#dbeafe' }}>
                  <HouseIcon color={room.color} />
                  <div style={{
                    ...s.statusBadge,
                    backgroundColor: room.status === 'available' ? '#dcfce7' : room.status === 'in-use' ? '#fce7f3' : '#fef9c3',
                    color: room.status === 'available' ? '#16a34a' : room.status === 'in-use' ? '#db2777' : '#b45309'
                  }}>
                    {room.status === 'available' ? 'Available' : room.status === 'in-use' ? 'In Use' : 'Maintenance'}
                  </div>
                </div>
                <div style={s.cardBody}>
                  <div style={s.cardName}>{room.name}</div>
                  <div style={s.cardSub}>
                    <PersonIcon /> Up to {room.capacity} people · {room.floor}
                  </div>
                  <div style={s.cardAmenities}>
                    {room.amenities.map(a => (
                      <span key={a} style={s.amenityTag}>
                        <AmenityIcon type={a} /> {a}
                      </span>
                    ))}
                  </div>
                  <button
                    style={{
                      ...s.bookBtn,
                      opacity: room.status !== 'available' ? 0.5 : 1,
                      cursor: room.status !== 'available' ? 'not-allowed' : 'pointer',
                    }}
                    onClick={() => room.status === 'available' && navigate('/rooms')}
                    disabled={room.status !== 'available'}
                  >
                    <CalendarBtnIcon /> Book Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── SVG Icons ──────────────────────────────────────────────────────────────

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ color: '#94a3b8', flexShrink: 0 }}>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8"/>
      <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}

function CalendarStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8"/>
      <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}

function RoomStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M3 21h18M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <circle cx="15" cy="13" r="1" fill="currentColor"/>
    </svg>
  )
}

function ClockStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8"/>
      <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}

function WarnStatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M12 9v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}

function HouseIcon({ color }) {
  const colorDark = {
    blue: '#1e40af', green: '#166534', yellow: '#92400e',
    pink: '#9d174d', purple: '#5b21b6', orange: '#9a3412', teal: '#0f766e'
  }
  return (
    <svg width="52" height="52" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.25, color: colorDark[color] || '#1e40af' }}>
      <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M9 21V12h6v9" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  )
}

function PersonIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }}>
      <circle cx="12" cy="8" r="4" stroke="#94a3b8" strokeWidth="1.8"/>
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  )
}

function AmenityIcon({ type }) {
  const icons = { Projector: '📽', WiFi: '📶', Aircon: '❄', TV: '📺' }
  return <span style={{ marginRight: 2 }}>{icons[type] || '•'}</span>
}

function CalendarBtnIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }}>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="white" strokeWidth="2"/>
      <path d="M16 2v4M8 2v4M3 10h18" stroke="white" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const s = {
  wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: "'Inter', 'Segoe UI', sans-serif" },
  main: { marginLeft: '220px', flex: 1, padding: '24px 36px', maxWidth: 'calc(100vw - 220px)' },

  // Header
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' },
  searchBox: { display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '10px 16px', width: '360px' },
  searchInput: { border: 'none', outline: 'none', fontSize: '14px', color: '#64748b', width: '100%', backgroundColor: 'transparent' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '12px' },
  headerAvatar: { width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '13px' },
  headerName: { fontSize: '14px', fontWeight: '600', color: '#0f172a' },
  headerTeam: { fontSize: '12px', color: '#94a3b8' },

  // Greeting
  greetRow: { marginBottom: '24px' },
  greeting: { fontSize: '26px', fontWeight: '700', color: '#0f172a', marginBottom: '4px', margin: '0 0 4px 0' },
  date: { fontSize: '14px', color: '#94a3b8', margin: 0 },

  // Stats — horizontal layout matching reference
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', marginBottom: '36px', marginTop: '24px' },
  statCard: { borderRadius: '16px', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', border: '1px solid rgba(0,0,0,0.04)' },
  statIconBox: { width: '44px', height: '44px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  statRight: {},
  statValue: { fontSize: '28px', fontWeight: '700', color: '#0f172a', lineHeight: 1.2 },
  statLabel: { fontSize: '13px', color: '#64748b', marginTop: '2px' },

  // Section header
  sectionRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  sectionTitle: { fontSize: '18px', fontWeight: '700', color: '#0f172a', margin: 0 },
  viewAll: { fontSize: '14px', color: '#2563eb', cursor: 'pointer', fontWeight: '500' },

  // Empty state
  emptyState: { textAlign: 'center', padding: '80px 20px' },
  emptyIcon: { fontSize: '56px', marginBottom: '16px' },
  emptyTitle: { fontSize: '18px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' },
  emptySub: { fontSize: '14px', color: '#94a3b8' },

  // Room cards
  grid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px' },
  card: { backgroundColor: '#fff', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 8px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  cardTop: { height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  statusBadge: { position: 'absolute', top: '12px', right: '12px', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' },
  cardBody: { padding: '16px' },
  cardName: { fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '6px' },
  cardSub: { fontSize: '12px', color: '#94a3b8', marginBottom: '12px', display: 'flex', alignItems: 'center' },
  cardAmenities: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' },
  amenityTag: { fontSize: '11px', color: '#64748b', backgroundColor: '#f8fafc', padding: '3px 8px', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center' },
  bookBtn: { width: '100%', padding: '11px', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center' },
}

export default Dashboard