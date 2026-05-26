import { useNavigate, useLocation } from 'react-router-dom'

function Sidebar({ user, bookingCount = 0 }) {
  const navigate = useNavigate()
  const location = useLocation()

  const menuItems = [
    { label: 'Dashboard',        path: '/dashboard', icon: <DashboardIcon /> },
    { label: 'Available Rooms',  path: '/rooms',     icon: <RoomIcon /> },
    { label: 'My Bookings',      path: '/bookings',  icon: <BookingIcon />, badge: bookingCount },
    { label: "Today's Schedule", path: '/schedule',  icon: <ScheduleIcon /> },
  ]

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/')
  }

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() || 'U'

  return (
    <div style={s.sidebar}>
      {/* Logo */}
      <div style={s.logo}>
        <div style={s.logoBox}>
          <GridIcon />
        </div>
        <span style={s.logoText}>RoomBook</span>
      </div>

      {/* Menu */}
      <nav style={s.nav}>
        {menuItems.map(item => {
          const active = location.pathname === item.path
          return (
            <div
              key={item.path}
              style={{ ...s.item, ...(active ? s.itemActive : {}) }}
              onClick={() => navigate(item.path)}
              onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = '#f8fafc' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent' }}
            >
              <span style={{ ...s.itemIcon, color: active ? '#2563eb' : '#94a3b8' }}>
                {item.icon}
              </span>
              <span style={active ? s.itemLabelActive : s.itemLabel}>
                {item.label}
              </span>
              {item.badge > 0 && (
                <span style={s.badge}>{item.badge}</span>
              )}
            </div>
          )
        })}
      </nav>

      {/* Bottom */}
      <div style={s.bottom}>
        <div style={s.divider} />
        <div style={s.userCard}>
          <div style={s.avatar}>{initials}</div>
          <div style={s.userInfo}>
            <div style={s.userName}>{user?.name || 'User'}</div>
            <div style={s.userRole}>{user?.team || 'Employee'}</div>
          </div>
        </div>
        <div
          style={s.logoutBtn}
          onClick={handleLogout}
          onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fef2f2'}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <LogoutIcon />
          <span style={s.logoutText}>Logout</span>
        </div>
      </div>
    </div>
  )
}

// Icons
function GridIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="1" y="1" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
      <rect x="10" y="1" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
      <rect x="1" y="10" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
      <rect x="10" y="10" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
    </svg>
  )
}

function DashboardIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="9" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="9" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  )
}

function RoomIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M3 21h18M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <circle cx="15" cy="13" r="1" fill="currentColor"/>
    </svg>
  )
}

function BookingIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function ScheduleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M16 17l5-5-5-5M21 12H9" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

const s = {
  sidebar: {
    width: '220px', height: '100vh', backgroundColor: '#fff',
    borderRight: '1px solid #f1f5f9', display: 'flex',
    flexDirection: 'column', position: 'fixed', left: 0, top: 0,
    zIndex: 100, fontFamily: "'Inter', 'Segoe UI', sans-serif",
  },
  logo: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '22px 20px 18px', borderBottom: '1px solid #f1f5f9',
  },
  logoBox: {
    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    borderRadius: '10px', width: '34px', height: '34px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  logoText: { fontWeight: '700', fontSize: '17px', color: '#0f172a', letterSpacing: '-0.3px' },
  nav: { flex: 1, padding: '12px', display: 'flex', flexDirection: 'column', gap: '2px' },
  item: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '10px 12px', borderRadius: '10px', cursor: 'pointer',
    transition: 'background 0.12s', position: 'relative',
  },
  itemActive: { backgroundColor: '#eff6ff' },
  itemIcon: { width: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  itemLabel: { fontSize: '14px', color: '#64748b', fontWeight: '500' },
  itemLabelActive: { fontSize: '14px', color: '#2563eb', fontWeight: '600' },
  badge: {
    marginLeft: 'auto', backgroundColor: '#2563eb', color: '#fff',
    fontSize: '11px', fontWeight: '700', borderRadius: '20px', padding: '2px 7px',
  },
  bottom: { padding: '0 16px 24px', flexShrink: 0 },
  divider: { height: '1px', backgroundColor: '#f1f5f9', marginBottom: '16px' },
  userCard: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', padding: '4px 0' },
  avatar: {
    width: '36px', height: '36px', borderRadius: '50%',
    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    color: '#fff', display: 'flex', alignItems: 'center',
    justifyContent: 'center', fontWeight: '700', fontSize: '13px', flexShrink: 0,
  },
  userInfo: { overflow: 'hidden' },
  userName: { fontSize: '13px', fontWeight: '600', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  userRole: { fontSize: '11px', color: '#94a3b8', marginTop: '1px' },
  logoutBtn: {
    display: 'flex', alignItems: 'center', padding: '10px 12px',
    borderRadius: '10px', cursor: 'pointer', transition: 'background 0.12s',
  },
  logoutText: { fontSize: '14px', color: '#ef4444', fontWeight: '600' },
}

export default Sidebar