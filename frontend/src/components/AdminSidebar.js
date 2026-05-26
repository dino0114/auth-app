import { useNavigate, useLocation } from 'react-router-dom'

function AdminSidebar({ user }) {
  const navigate = useNavigate()
  const location = useLocation()

  const menuItems = [
  { label: 'Dashboard',       path: '/admin/dashboard', icon: <GridIcon />,     section: 'OVERVIEW' },
  { label: 'Manage Rooms',    path: '/admin/rooms',     icon: <DoorIcon />,     section: 'MANAGEMENT' },
  { label: 'Manage Bookings', path: '/admin/bookings',  icon: <CalendarIcon />, section: 'MANAGEMENT' },
  { label: 'Users',           path: '/admin/users',     icon: <UserIcon />,     section: 'MANAGEMENT' },
  { label: 'Records',         path: '/admin/records',   icon: <ListIcon />,     section: 'MANAGEMENT' },

  // 👑 Super Admin Only
  ...(user?.role === 'superadmin' ? [
    { label: 'Manage Admins', path: '/admin/admins', icon: <ShieldIcon />, section: 'SUPER ADMIN' },
  ] : []),
]

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/')
  }

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'A'

  let lastSection = ''

  return (
    <div style={s.sidebar}>

      {/* Logo */}
      <div style={s.logo}>
        <div style={s.logoBox}>
          <GridLogoIcon />
        </div>
        <div>
          <div style={s.logoText}>RoomRes</div>
          <div style={{
  ...s.adminBadge,
  color: user?.role === 'superadmin' ? '#7c3aed' : '#2563eb'
}}>
  {user?.role === 'superadmin' ? 'SUPER ADMIN' : 'ADMIN'}
</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={s.nav}>
        {menuItems.map(item => {
          const active = location.pathname === item.path
          const showSection = item.section !== lastSection
          if (showSection) lastSection = item.section

          return (
            <div key={item.path}>
              {showSection && (
                <div style={s.sectionLabel}>{item.section}</div>
              )}
              <div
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
                {/* Bookings badge */}
                {item.path === '/admin/bookings' && (
                  <span style={s.badge}>3</span>
                )}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Bottom */}
      <div style={s.bottom}>
        <div style={s.userCard}>
          <div style={s.avatar}>{initials}</div>
          <div style={s.userInfo}>
            <div style={s.userName}>{user?.name || 'Admin'}</div>
            <div style={{
  ...s.userRole,
  color: user?.role === 'superadmin' ? '#7c3aed' : '#2563eb'
}}>
  {user?.role === 'superadmin' ? 'Super Administrator' : 'Administrator'}
</div>
          </div>
        </div>
        <div
          style={s.logoutBtn}
          onClick={handleLogout}
          onMouseEnter={e => e.currentTarget.style.color = '#dc2626'}
          onMouseLeave={e => e.currentTarget.style.color = '#ef4444'}
        >
          <LogoutIcon />
          <span style={s.logoutText}>Logout</span>
        </div>
      </div>
    </div>
  )
}

// ── SVG Icons ──────────────────────────────────────────────────────────────

function GridLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="1" y="1" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
      <rect x="10" y="1" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
      <rect x="1" y="10" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
      <rect x="10" y="10" width="7" height="7" rx="1.5" fill="white" opacity="0.9"/>
    </svg>
  )
}

function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="9" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
      <rect x="9" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  )
}

function DoorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M3 21h18M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <circle cx="15" cy="13" r="1" fill="currentColor"/>
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function UserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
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

function ShieldIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6l-8-4z"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const s = {
  sidebar: {
    width: '220px',
    height: '100vh',
    backgroundColor: '#fff',
    borderRight: '1px solid #f1f5f9',
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    left: 0,
    top: 0,
    zIndex: 100,
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '20px 20px 16px',
    borderBottom: '1px solid #f1f5f9',
  },
  logoBox: {
    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    borderRadius: '10px',
    width: '34px',
    height: '34px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  logoText: {
    fontWeight: '700',
    fontSize: '15px',
    color: '#0f172a',
    letterSpacing: '-0.3px',
  },
  adminBadge: {
    fontSize: '10px',
    color: '#2563eb',
    fontWeight: '700',
    letterSpacing: '0.8px',
  },
  nav: {
    flex: 1,
    padding: '8px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    overflowY: 'auto',
  },
  sectionLabel: {
    fontSize: '10px',
    color: '#94a3b8',
    fontWeight: '700',
    letterSpacing: '0.8px',
    padding: '12px 8px 6px',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 10px',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background 0.12s',
    position: 'relative',
  },
  itemActive: {
    backgroundColor: '#eff6ff',
  },
  itemIcon: {
    width: '18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  itemLabel: {
    fontSize: '13.5px',
    color: '#64748b',
    fontWeight: '500',
  },
  itemLabelActive: {
    fontSize: '13.5px',
    color: '#1d4ed8',
    fontWeight: '600',
  },
  badge: {
    marginLeft: 'auto',
    backgroundColor: '#f97316',
    color: '#fff',
    fontSize: '10px',
    fontWeight: '700',
    borderRadius: '10px',
    padding: '1px 7px',
    minWidth: '18px',
    textAlign: 'center',
  },
  bottom: {
    padding: '12px 16px 20px',
    borderTop: '1px solid #f1f5f9',
  },
  userCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '10px',
    padding: '6px 4px',
  },
  avatar: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '13px',
    flexShrink: 0,
  },
  userInfo: { overflow: 'hidden' },
  userName: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#0f172a',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userRole: {
    fontSize: '11px',
    color: '#2563eb',
    fontWeight: '500',
    marginTop: '1px',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    padding: '9px 10px',
    borderRadius: '8px',
    cursor: 'pointer',
    color: '#ef4444',
    transition: 'background 0.12s',
  },
  logoutText: {
    fontSize: '13.5px',
    color: '#ef4444',
    fontWeight: '600',
  },
}

export default AdminSidebar