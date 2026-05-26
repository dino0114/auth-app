import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'

function SuperAdminUsers() {
  const [admins, setAdmins] = useState([])
  const [users, setUsers] = useState([])
  const [user, setUser] = useState(null)
  const [search, setSearch] = useState('')
  const [selectedAdmin, setSelectedAdmin] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showPromoteModal, setShowPromoteModal] = useState(false)
  const [form, setForm] = useState({ email: '', name: '', team: '', password: '' })
  const [promoteUserId, setPromoteUserId] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'superadmin') return navigate('/admin/dashboard')
    setUser(u)
    fetchAdmins()
    fetchUsers()
  }, [])

  const fetchAdmins = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/admin/admins', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setAdmins(res.data)
    } catch {
      showMsg('Failed to fetch admins.', 'error')
    }
  }

  const fetchUsers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUsers(res.data)
    } catch {}
  }

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleCreate = async () => {
    if (!form.email || !form.name || !form.password) return showMsg('Please fill in all required fields.', 'error')
    setLoading(true)
    try {
      await axios.post('http://localhost:5000/api/admin/admins', form, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showMsg('Admin created successfully! ✅')
      setForm({ email: '', name: '', team: '', password: '' })
      setShowCreateModal(false)
      fetchAdmins()
    } catch (e) {
      showMsg(e.response?.data?.message || 'Failed to create admin.', 'error')
    }
    setLoading(false)
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete admin "${name}"?`)) return
    try {
      await axios.delete(`http://localhost:5000/api/admin/admins/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showMsg('Admin deleted. ✅')
      setSelectedAdmin(null)
      fetchAdmins()
    } catch {
      showMsg('Failed to delete admin.', 'error')
    }
  }

  const handleDemote = async (id, name) => {
    if (!window.confirm(`Demote "${name}" to regular user?`)) return
    try {
      await axios.patch(`http://localhost:5000/api/admin/admins/${id}/demote`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showMsg(`${name} demoted to user.`)
      setSelectedAdmin(null)
      fetchAdmins()
      fetchUsers()
    } catch {
      showMsg('Failed to demote admin.', 'error')
    }
  }

  const handlePromote = async () => {
    if (!promoteUserId) return showMsg('Please select a user.', 'error')
    try {
      await axios.patch(`http://localhost:5000/api/admin/admins/${promoteUserId}/promote`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      showMsg('User promoted to Admin! ✅')
      setShowPromoteModal(false)
      setPromoteUserId('')
      fetchAdmins()
      fetchUsers()
    } catch {
      showMsg('Failed to promote user.', 'error')
    }
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long', day: 'numeric', year: 'numeric'
    })
  }

  const getInitials = (name, email) => {
    if (name) return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    return email?.[0]?.toUpperCase() || 'A'
  }

  const avatarColors = [
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
    'linear-gradient(135deg,#db2777,#be185d)',
    'linear-gradient(135deg,#0891b2,#0e7490)',
    'linear-gradient(135deg,#16a34a,#15803d)',
    'linear-gradient(135deg,#d97706,#b45309)',
    'linear-gradient(135deg,#2563eb,#1d4ed8)',
  ]

  const filtered = admins.filter(a =>
    search === '' ? true :
      a.name?.toLowerCase().includes(search.toLowerCase()) ||
      a.email?.toLowerCase().includes(search.toLowerCase()) ||
      a.team?.toLowerCase().includes(search.toLowerCase())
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
            <h2 style={s.title}>👑 Manage Admins</h2>
            <p style={s.sub}>Create, promote, demote, and manage admin accounts</p>
          </div>
          <div style={s.headerActions}>
            <div style={s.totalBadge}>🛡️ {admins.length} Total Admins</div>
            <button style={s.promoteBtn} onClick={() => setShowPromoteModal(true)}>⬆️ Promote User</button>
            <button style={s.createBtn} onClick={() => setShowCreateModal(true)}>+ New Admin</button>
          </div>
        </div>

        {/* Search */}
        <input
          style={s.search}
          placeholder="🔍  Search by name, email, or team..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {/* Admins Grid */}
        <div style={s.grid}>
          {filtered.length === 0 && (
            <div style={s.empty}>
              <div style={s.emptyIcon}>🛡️</div>
              <div style={s.emptyText}>No admins found.</div>
            </div>
          )}

          {filtered.map((a, i) => (
            <div key={a.id} style={s.card}>
              <div style={s.cardTop}>
                <div style={{ ...s.avatar, background: avatarColors[i % avatarColors.length] }}>
                  {getInitials(a.name, a.email)}
                </div>
                <div style={s.userInfo}>
                  <div style={s.userName}>{a.name || 'No name'}</div>
                  <div style={s.userEmail}>{a.email}</div>
                </div>
                <div style={s.roleBadge}>🛡️ Admin</div>
              </div>

              <div style={s.divider} />

              <div style={s.metaRow}>
                <div style={s.metaItem}>
                  <div style={s.metaLabel}>Team</div>
                  <div style={s.metaValue}>{a.team || '—'}</div>
                </div>
                <div style={s.metaItem}>
                  <div style={s.metaLabel}>Bookings</div>
                  <div style={{ ...s.metaValue, color: '#7c3aed' }}>{a._count?.bookings || 0}</div>
                </div>
                <div style={s.metaItem}>
                  <div style={s.metaLabel}>Joined</div>
                  <div style={s.metaValue}>{new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                </div>
              </div>

              <button style={s.viewBtn} onClick={() => setSelectedAdmin(a)}>
                View Details
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ADMIN DETAILS MODAL */}
      {selectedAdmin && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>Admin Details</h3>
              <button style={s.closeBtn} onClick={() => setSelectedAdmin(null)}>✕</button>
            </div>

            <div style={s.modalProfile}>
              <div style={{ ...s.modalAvatar, background: avatarColors[admins.indexOf(selectedAdmin) % avatarColors.length] }}>
                {getInitials(selectedAdmin.name, selectedAdmin.email)}
              </div>
              <div>
                <div style={s.modalName}>{selectedAdmin.name || 'No name set'}</div>
                <div style={s.modalEmail}>{selectedAdmin.email}</div>
                <div style={s.roleBadgeModal}>🛡️ Administrator</div>
              </div>
            </div>

            <div style={s.detailsBox}>
              {[
                { icon: '👤', label: 'Full Name', value: selectedAdmin.name || '—' },
                { icon: '📧', label: 'Email', value: selectedAdmin.email },
                { icon: '🏢', label: 'Team', value: selectedAdmin.team || '—' },
                { icon: '📅', label: 'Date Joined', value: formatDate(selectedAdmin.createdAt) },
                { icon: '📋', label: 'Total Bookings', value: `${selectedAdmin._count?.bookings || 0} bookings` },
              ].map((d, i) => (
                <div key={i}>
                  <div style={s.detailRow}>
                    <span style={s.detailIcon}>{d.icon}</span>
                    <div>
                      <div style={s.detailLabel}>{d.label}</div>
                      <div style={s.detailValue}>{d.value}</div>
                    </div>
                  </div>
                  {i < 4 && <div style={s.detailDivider} />}
                </div>
              ))}
            </div>

            {/* Actions */}
            <div style={s.modalActions}>
              <button
                style={s.demoteBtn}
                onClick={() => handleDemote(selectedAdmin.id, selectedAdmin.name)}
              >
                ⬇️ Demote to User
              </button>
              <button
                style={s.deleteBtn}
                onClick={() => handleDelete(selectedAdmin.id, selectedAdmin.name)}
              >
                🗑️ Delete Admin
              </button>
            </div>

            <button style={s.modalCloseBtn} onClick={() => setSelectedAdmin(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* CREATE ADMIN MODAL */}
      {showCreateModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>➕ Create New Admin</h3>
              <button style={s.closeBtn} onClick={() => setShowCreateModal(false)}>✕</button>
            </div>

            <div style={s.formGroup}>
              <label style={s.label}>Full Name *</label>
              <input style={s.input} placeholder="Juan dela Cruz" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Email *</label>
              <input style={s.input} placeholder="admin@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Team</label>
              <input style={s.input} placeholder="Operations" value={form.team} onChange={e => setForm({ ...form, team: e.target.value })} />
            </div>
            <div style={s.formGroup}>
              <label style={s.label}>Password *</label>
              <input style={s.input} type="password" placeholder="Min 8 chars, 1 uppercase, 1 number" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>

            <button style={{ ...s.modalCloseBtn, background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', marginTop: '8px' }} onClick={handleCreate} disabled={loading}>
              {loading ? 'Creating...' : '✅ Create Admin'}
            </button>
            <button style={{ ...s.modalCloseBtn, background: '#f1f5f9', color: '#64748b', marginTop: '8px' }} onClick={() => setShowCreateModal(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* PROMOTE USER MODAL */}
      {showPromoteModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>⬆️ Promote User to Admin</h3>
              <button style={s.closeBtn} onClick={() => setShowPromoteModal(false)}>✕</button>
            </div>

            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '16px' }}>
              Select a user to promote to Admin role.
            </p>

            <div style={s.formGroup}>
              <label style={s.label}>Select User</label>
              <select style={s.input} value={promoteUserId} onChange={e => setPromoteUserId(e.target.value)}>
                <option value="">-- Choose a user --</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </div>

            <button style={{ ...s.modalCloseBtn, background: 'linear-gradient(135deg,#16a34a,#15803d)', marginTop: '8px' }} onClick={handlePromote}>
              ⬆️ Promote to Admin
            </button>
            <button style={{ ...s.modalCloseBtn, background: '#f1f5f9', color: '#64748b', marginTop: '8px' }} onClick={() => { setShowPromoteModal(false); setPromoteUserId('') }}>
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
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  sub: { fontSize: '14px', color: '#94a3b8' },
  headerActions: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
  totalBadge: { padding: '10px 20px', borderRadius: '20px', backgroundColor: '#f5f3ff', color: '#7c3aed', fontSize: '14px', fontWeight: '600' },
  promoteBtn: { padding: '10px 18px', borderRadius: '10px', border: '1.5px solid #bbf7d0', backgroundColor: '#f0fdf4', color: '#16a34a', fontSize: '13px', fontWeight: '700', cursor: 'pointer' },
  createBtn: { padding: '10px 18px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontSize: '13px', fontWeight: '700', cursor: 'pointer' },
  search: { width: '100%', padding: '11px 18px', borderRadius: '12px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginBottom: '24px', boxSizing: 'border-box', outline: 'none', color: '#0f172a' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '16px' },
  empty: { textAlign: 'center', padding: '60px', gridColumn: '1/-1' },
  emptyIcon: { fontSize: '48px', marginBottom: '12px' },
  emptyText: { fontSize: '16px', color: '#94a3b8' },
  card: { backgroundColor: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  cardTop: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' },
  avatar: { width: '48px', height: '48px', borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '16px', flexShrink: 0 },
  userInfo: { overflow: 'hidden', flex: 1 },
  userName: { fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  userEmail: { fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  roleBadge: { fontSize: '11px', fontWeight: '700', color: '#7c3aed', backgroundColor: '#f5f3ff', padding: '3px 8px', borderRadius: '8px', flexShrink: 0 },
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
  modalEmail: { fontSize: '13px', color: '#94a3b8', marginBottom: '6px' },
  roleBadgeModal: { fontSize: '12px', fontWeight: '700', color: '#7c3aed', backgroundColor: '#f5f3ff', padding: '3px 10px', borderRadius: '8px', display: 'inline-block' },
  detailsBox: { backgroundColor: '#f8fafc', borderRadius: '12px', padding: '4px 20px', marginBottom: '20px' },
  detailRow: { display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '12px 0' },
  detailDivider: { height: '1px', backgroundColor: '#f1f5f9' },
  detailIcon: { fontSize: '20px', marginTop: '2px' },
  detailLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', marginBottom: '2px' },
  detailValue: { fontSize: '14px', color: '#0f172a', fontWeight: '600' },
  modalActions: { display: 'flex', gap: '10px', marginBottom: '12px' },
  demoteBtn: { flex: 1, padding: '11px', borderRadius: '10px', border: '1.5px solid #fde68a', backgroundColor: '#fffbeb', color: '#d97706', cursor: 'pointer', fontSize: '13px', fontWeight: '700' },
  deleteBtn: { flex: 1, padding: '11px', borderRadius: '10px', border: '1.5px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: '13px', fontWeight: '700' },
  modalCloseBtn: { width: '100%', padding: '13px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#0f172a,#1e293b)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700', display: 'block' },
  formGroup: { marginBottom: '16px' },
  label: { display: 'block', fontSize: '12px', fontWeight: '700', color: '#64748b', marginBottom: '6px', letterSpacing: '0.3px' },
  input: { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '14px', color: '#0f172a', boxSizing: 'border-box', outline: 'none' },
}

export default SuperAdminUsers