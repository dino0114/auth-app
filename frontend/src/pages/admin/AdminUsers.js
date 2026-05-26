import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'

function AdminUsers() {
  const [users, setUsers] = useState([])
  const [user, setUser] = useState(null)
  const [search, setSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', team: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'admin' && u?.role !== 'superadmin') return navigate('/dashboard')
    setUser(u)
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    const res = await axios.get('http://localhost:5000/api/admin/users', {
      headers: { Authorization: `Bearer ${token}` }
    })
    setUsers(res.data)
  }

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleCreateUser = async () => {
    if (!form.name || !form.email || !form.password) return showMsg('Please fill in all required fields.', 'error')
    setLoading(true)
    try {
      await axios.post('http://localhost:5000/api/auth/register', { ...form, role: 'user' }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showMsg('User created successfully! ✅')
      setForm({ name: '', email: '', team: '', password: '' })
      setShowCreateModal(false)
      fetchUsers()
    } catch (e) {
      showMsg(e.response?.data?.message || 'Failed to create user.', 'error')
    }
    setLoading(false)
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long', day: 'numeric', year: 'numeric'
    })
  }

  const getInitials = (name, email) => {
    if (name) return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    return email?.[0]?.toUpperCase() || 'U'
  }

  const avatarColors = [
    'linear-gradient(135deg,#2563eb,#1d4ed8)',
    'linear-gradient(135deg,#16a34a,#15803d)',
    'linear-gradient(135deg,#d97706,#b45309)',
    'linear-gradient(135deg,#db2777,#be185d)',
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
    'linear-gradient(135deg,#0891b2,#0e7490)',
  ]

  const filtered = users.filter(u =>
    search === '' ? true :
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.team?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={s.wrapper}>
      <AdminSidebar user={user} />
      <div style={s.main}>

        {/* Toast */}
        {msg && (
          <div style={{ ...s.toast, backgroundColor: msg.type === 'error' ? '#fef2f2' : '#f0fdf4', color: msg.type === 'error' ? '#dc2626' : '#16a34a', border: `1px solid ${msg.type === 'error' ? '#fecaca' : '#bbf7d0'}` }}>
            {msg.type === 'error' ? '❌' : '✅'} {msg.text}
          </div>
        )}

        {/* Header */}
        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>User Management</h2>
            <p style={s.sub}>View all registered users and their booking activity</p>
          </div>
          <div style={s.headerActions}>
            <div style={s.totalBadge}>👤 {users.length} Total Users</div>
            <button style={s.createBtn} onClick={() => setShowCreateModal(true)}>+ Create User</button>
          </div>
        </div>

        {/* Search */}
        <input
          style={s.search}
          placeholder="🔍  Search by name, email, or team..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {/* Users Grid */}
        <div style={s.grid}>
          {filtered.length === 0 && (
            <div style={s.empty}>
              <div style={s.emptyIcon}>👤</div>
              <div style={s.emptyText}>No users found.</div>
            </div>
          )}

          {filtered.map((u, i) => (
            <div key={u.id} style={s.card}>
              <div style={s.cardTop}>
                <div style={{ ...s.avatar, background: avatarColors[i % avatarColors.length] }}>
                  {getInitials(u.name, u.email)}
                </div>
                <div style={s.userInfo}>
                  <div style={s.userName}>{u.name || 'No name'}</div>
                  <div style={s.userEmail}>{u.email}</div>
                </div>
              </div>

              <div style={s.divider} />

              <div style={s.metaRow}>
                <div style={s.metaItem}>
                  <div style={s.metaLabel}>Team</div>
                  <div style={s.metaValue}>{u.team || '—'}</div>
                </div>
                <div style={s.metaItem}>
                  <div style={s.metaLabel}>Bookings</div>
                  <div style={{ ...s.metaValue, color: '#2563eb' }}>{u._count?.bookings || 0}</div>
                </div>
                <div style={s.metaItem}>
                  <div style={s.metaLabel}>Joined</div>
                  <div style={s.metaValue}>{formatDate(u.createdAt)}</div>
                </div>
              </div>

              <button style={s.viewBtn} onClick={() => setSelectedUser(u)}>
                View Details
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* USER DETAILS MODAL */}
      {selectedUser && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>User Details</h3>
              <button style={s.closeBtn} onClick={() => setSelectedUser(null)}>✕</button>
            </div>

            <div style={s.modalProfile}>
              <div style={{ ...s.modalAvatar, background: avatarColors[users.indexOf(selectedUser) % avatarColors.length] }}>
                {getInitials(selectedUser.name, selectedUser.email)}
              </div>
              <div>
                <div style={s.modalName}>{selectedUser.name || 'No name set'}</div>
                <div style={s.modalEmail}>{selectedUser.email}</div>
              </div>
            </div>

            <div style={s.detailsBox}>
              {[
                { icon: '👤', label: 'Full Name', value: selectedUser.name || '—' },
                { icon: '📧', label: 'Email', value: selectedUser.email },
                { icon: '🏢', label: 'Team', value: selectedUser.team || '—' },
                { icon: '📅', label: 'Date Joined', value: formatDate(selectedUser.createdAt) },
                { icon: '📋', label: 'Total Bookings', value: `${selectedUser._count?.bookings || 0} bookings` },
                { icon: '🔑', label: 'Role', value: selectedUser.role?.charAt(0).toUpperCase() + selectedUser.role?.slice(1) || 'User' },
              ].map((d, i) => (
                <div key={i}>
                  <div style={s.detailRow}>
                    <span style={s.detailIcon}>{d.icon}</span>
                    <div>
                      <div style={s.detailLabel}>{d.label}</div>
                      <div style={s.detailValue}>{d.value}</div>
                    </div>
                  </div>
                  {i < 5 && <div style={s.detailDivider} />}
                </div>
              ))}
            </div>

            <button style={s.modalCloseBtn} onClick={() => setSelectedUser(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {showCreateModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>➕ Create New User</h3>
              <button style={s.closeBtn} onClick={() => setShowCreateModal(false)}>✕</button>
            </div>

            <div style={s.formGroup}>
              <label style={s.formLabel}>Full Name *</label>
              <input style={s.input} placeholder="Juan dela Cruz" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div style={s.formGroup}>
              <label style={s.formLabel}>Email *</label>
              <input style={s.input} placeholder="user@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div style={s.formGroup}>
              <label style={s.formLabel}>Team</label>
              <input style={s.input} placeholder="e.g. Marketing" value={form.team} onChange={e => setForm({ ...form, team: e.target.value })} />
            </div>
            <div style={s.formGroup}>
              <label style={s.formLabel}>Password *</label>
              <input style={s.input} type="password" placeholder="Min 8 chars, 1 uppercase, 1 number" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>

            <button
              style={{ ...s.modalCloseBtn, background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', marginBottom: '10px' }}
              onClick={handleCreateUser}
              disabled={loading}
            >
              {loading ? 'Creating...' : '✅ Create User'}
            </button>
            <button
              style={{ ...s.modalCloseBtn, background: '#f1f5f9', color: '#64748b' }}
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const s = {
  wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, Segoe UI, sans-serif' },
  main: { marginLeft: '220px', flex: 1, padding: '24px 32px', position: 'relative' },
  toast: { position: 'fixed', top: '20px', right: '20px', padding: '12px 20px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', zIndex: 2000, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  sub: { fontSize: '14px', color: '#94a3b8' },
  headerActions: { display: 'flex', alignItems: 'center', gap: '10px' },
  totalBadge: { padding: '10px 20px', borderRadius: '20px', backgroundColor: '#eff6ff', color: '#2563eb', fontSize: '14px', fontWeight: '600' },
  createBtn: { padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', fontSize: '13px', fontWeight: '700', cursor: 'pointer' },
  search: { width: '100%', padding: '11px 18px', borderRadius: '12px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginBottom: '24px', boxSizing: 'border-box', outline: 'none', color: '#0f172a' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '16px' },
  empty: { textAlign: 'center', padding: '60px', gridColumn: '1/-1' },
  emptyIcon: { fontSize: '48px', marginBottom: '12px' },
  emptyText: { fontSize: '16px', color: '#94a3b8' },
  card: { backgroundColor: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  cardTop: { display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' },
  avatar: { width: '48px', height: '48px', borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '16px', flexShrink: 0 },
  userInfo: { overflow: 'hidden' },
  userName: { fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  userEmail: { fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  divider: { height: '1px', backgroundColor: '#f1f5f9', marginBottom: '14px' },
  metaRow: { display: 'flex', gap: '0', marginBottom: '16px' },
  metaItem: { flex: 1, textAlign: 'center' },
  metaLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', marginBottom: '4px', letterSpacing: '0.3px' },
  metaValue: { fontSize: '13px', fontWeight: '700', color: '#0f172a' },
  viewBtn: { width: '100%', padding: '10px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, fontFamily: 'Inter, Segoe UI, sans-serif' },
  modal: { backgroundColor: '#fff', borderRadius: '16px', padding: '28px', width: '440px', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  modalTitle: { fontSize: '20px', fontWeight: '700', color: '#0f172a' },
  closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' },
  modalProfile: { display: 'flex', alignItems: 'center', gap: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px' },
  modalAvatar: { width: '56px', height: '56px', borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '20px', flexShrink: 0 },
  modalName: { fontSize: '18px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  modalEmail: { fontSize: '13px', color: '#94a3b8' },
  detailsBox: { backgroundColor: '#f8fafc', borderRadius: '12px', padding: '4px 20px', marginBottom: '20px' },
  detailRow: { display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '12px 0' },
  detailDivider: { height: '1px', backgroundColor: '#f1f5f9' },
  detailIcon: { fontSize: '20px', marginTop: '2px' },
  detailLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', marginBottom: '2px' },
  detailValue: { fontSize: '14px', color: '#0f172a', fontWeight: '600' },
  modalCloseBtn: { width: '100%', padding: '13px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#0f172a,#1e293b)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700', display: 'block' },
  formGroup: { marginBottom: '16px' },
  formLabel: { display: 'block', fontSize: '12px', fontWeight: '700', color: '#64748b', marginBottom: '6px' },
  input: { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '14px', color: '#0f172a', boxSizing: 'border-box', outline: 'none' },
}

export default AdminUsers