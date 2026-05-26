import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'

function AdminRooms() {
  const [rooms, setRooms] = useState([])
  const [user, setUser] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [editRoom, setEditRoom] = useState(null)
  const [form, setForm] = useState({
    name: '', floor: '', capacity: '', color: 'blue',
    amenities: [], status: 'available', requiresApproval: false
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const amenityOptions = ['Projector', 'WiFi', 'Aircon', 'TV']
  const colorOptions = ['blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'teal']
  const colorMap = {
    blue: '#dbeafe', green: '#dcfce7', yellow: '#fef9c3',
    pink: '#fce7f3', purple: '#ede9fe', orange: '#ffedd5', teal: '#ccfbf1'
  }

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'admin' && u?.role !== 'superadmin') return navigate('/dashboard')
    setUser(u)
    fetchRooms()
  }, [])

  const fetchRooms = async () => {
    const res = await axios.get('http://localhost:5000/api/admin/rooms', {
      headers: { Authorization: `Bearer ${token}` }
    })
    setRooms(res.data)
  }

  const openAdd = () => {
    setEditRoom(null)
    setForm({ name: '', floor: '', capacity: '', color: 'blue', amenities: [], status: 'available', requiresApproval: false })
    setError('')
    setShowModal(true)
  }

  const openEdit = (room) => {
    setEditRoom(room)
    setForm({
      name: room.name, floor: room.floor, capacity: room.capacity,
      color: room.color, amenities: room.amenities,
      status: room.status, requiresApproval: room.requiresApproval
    })
    setError('')
    setShowModal(true)
  }

  const toggleAmenity = (a) => {
    setForm(f => ({
      ...f,
      amenities: f.amenities.includes(a)
        ? f.amenities.filter(x => x !== a)
        : [...f.amenities, a]
    }))
  }

  const handleSave = async () => {
    setError('')
    if (!form.name || !form.floor || !form.capacity) {
      return setError('Please fill in all required fields.')
    }
    setLoading(true)
    try {
      if (editRoom) {
        await axios.patch(`http://localhost:5000/api/admin/rooms/${editRoom.id}`, form, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } else {
        await axios.post('http://localhost:5000/api/admin/rooms', form, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
      setShowModal(false)
      fetchRooms()
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setLoading(false)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this room?')) return
    try {
      await axios.delete(`http://localhost:5000/api/admin/rooms/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchRooms()
    } catch {
      alert('Failed to delete room.')
    }
  }

  return (
    <div style={s.wrapper}>
      <AdminSidebar user={user} />
      <div style={s.main}>

        {/* Header */}
        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>Manage Rooms</h2>
            <p style={s.sub}>Edit room details and settings</p>
          </div>
          {/* 👑 Add Room button - superadmin only */}
          {user?.role === 'superadmin' && (
            <button style={s.addBtn} onClick={openAdd}>+ Add Room</button>
          )}
        </div>

        {/* Empty state */}
        {rooms.length === 0 && (
          <div style={s.emptyState}>
            <div style={s.emptyIcon}>🏠</div>
            <div style={s.emptyTitle}>No rooms yet</div>
            <div style={s.emptySub}>
              {user?.role === 'superadmin'
                ? 'Click "Add Room" to create your first room.'
                : 'No rooms have been added yet. Contact Super Admin.'}
            </div>
          </div>
        )}

        {/* Rooms Grid */}
        <div style={s.grid}>
          {rooms.map(room => (
            <div key={room.id} style={s.card}>
              <div style={{ ...s.cardTop, backgroundColor: colorMap[room.color] || '#dbeafe' }}>
                <span style={s.cardIcon}>⌂</span>
                <span style={{
                  ...s.badge,
                  backgroundColor: room.status === 'available' ? '#dcfce7' : room.status === 'in-use' ? '#fce7f3' : '#fef9c3',
                  color: room.status === 'available' ? '#16a34a' : room.status === 'in-use' ? '#db2777' : '#b45309'
                }}>
                  {room.status === 'available' ? 'Available' : room.status === 'in-use' ? 'In Use' : 'Maintenance'}
                </span>
                {room.requiresApproval && (
                  <span style={s.approvalBadge}>⏳ Approval Required</span>
                )}
              </div>
              <div style={s.cardBody}>
                <div style={s.roomName}>{room.name}</div>
                <div style={s.roomSub}>👤 Up to {room.capacity} people · {room.floor}</div>
                <div style={s.amenities}>
                  {room.amenities.map(a => (
                    <span key={a} style={s.amenity}>
                      {a === 'Projector' ? '📽' : a === 'WiFi' ? '📶' : a === 'Aircon' ? '❄' : '📺'} {a}
                    </span>
                  ))}
                </div>
                <div style={s.cardActions}>
                  <button style={s.editBtn} onClick={() => openEdit(room)}>✏️ Edit</button>
                  {user?.role === 'superadmin' && (
                    <button style={s.deleteBtn} onClick={() => handleDelete(room.id)}>🗑️</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>{editRoom ? 'Edit Room' : '➕ Add New Room'}</h3>
              <button style={s.closeBtn} onClick={() => setShowModal(false)}>✕</button>
            </div>

            {error && <div style={s.errorBox}>⚠️ {error}</div>}

            <label style={s.label}>Room Name <span style={s.req}>*</span></label>
            <input
              style={s.input}
              placeholder="e.g. Conference Room A"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />

            <label style={s.label}>Floor <span style={s.req}>*</span></label>
            <input
              style={s.input}
              placeholder="e.g. 3rd Floor"
              value={form.floor}
              onChange={e => setForm({ ...form, floor: e.target.value })}
            />

            <label style={s.label}>Capacity <span style={s.req}>*</span></label>
            <input
              style={s.input}
              type="number"
              placeholder="e.g. 10"
              min="1"
              value={form.capacity}
              onChange={e => setForm({ ...form, capacity: e.target.value })}
            />

            <label style={s.label}>Status</label>
            <select
              style={s.input}
              value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}
            >
              <option value="available">Available</option>
              <option value="in-use">In Use</option>
              <option value="maintenance">Maintenance</option>
            </select>

            <label style={s.label}>Color Theme</label>
            <div style={s.colorRow}>
              {colorOptions.map(c => (
                <div
                  key={c}
                  style={{
                    ...s.colorDot,
                    backgroundColor: colorMap[c],
                    border: form.color === c ? '3px solid #2563eb' : '3px solid transparent'
                  }}
                  onClick={() => setForm({ ...form, color: c })}
                />
              ))}
            </div>

            <label style={s.label}>Amenities</label>
            <div style={s.amenityRow}>
              {amenityOptions.map(a => (
                <div
                  key={a}
                  style={{
                    ...s.amenityOption,
                    backgroundColor: form.amenities.includes(a) ? '#eff6ff' : '#f8fafc',
                    border: form.amenities.includes(a) ? '1.5px solid #2563eb' : '1.5px solid #e2e8f0',
                    color: form.amenities.includes(a) ? '#2563eb' : '#64748b',
                  }}
                  onClick={() => toggleAmenity(a)}
                >
                  {a === 'Projector' ? '📽' : a === 'WiFi' ? '📶' : a === 'Aircon' ? '❄' : '📺'} {a}
                </div>
              ))}
            </div>

            <div style={s.toggleRow}>
              <div>
                <div style={s.toggleLabel}>Requires Approval</div>
                <div style={s.toggleSub}>Bookings need admin approval before confirmed</div>
              </div>
              <div
                style={{ ...s.toggle, backgroundColor: form.requiresApproval ? '#2563eb' : '#e2e8f0' }}
                onClick={() => setForm({ ...form, requiresApproval: !form.requiresApproval })}
              >
                <div style={{
                  ...s.toggleDot,
                  transform: form.requiresApproval ? 'translateX(20px)' : 'translateX(2px)'
                }} />
              </div>
            </div>

            <div style={s.btnRow}>
              <button style={s.cancelBtn} onClick={() => setShowModal(false)}>Cancel</button>
              <button
                style={{ ...s.saveBtn, opacity: loading ? 0.7 : 1 }}
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? 'Saving...' : editRoom ? '✓ Save Changes' : '✓ Add Room'}
              </button>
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
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  sub: { fontSize: '14px', color: '#94a3b8' },
  addBtn: { padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', fontSize: '14px', fontWeight: '700', cursor: 'pointer' },
  emptyState: { textAlign: 'center', padding: '80px 20px' },
  emptyIcon: { fontSize: '64px', marginBottom: '16px' },
  emptyTitle: { fontSize: '20px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' },
  emptySub: { fontSize: '14px', color: '#94a3b8' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px' },
  card: { backgroundColor: '#fff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  cardTop: { height: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cardIcon: { fontSize: '52px', opacity: 0.25, color: '#1e40af' },
  badge: { position: 'absolute', top: '10px', right: '10px', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' },
  approvalBadge: { position: 'absolute', bottom: '8px', left: '8px', padding: '3px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '600', backgroundColor: '#fffbeb', color: '#d97706' },
  cardBody: { padding: '14px 16px' },
  roomName: { fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  roomSub: { fontSize: '12px', color: '#94a3b8', marginBottom: '10px' },
  amenities: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '12px' },
  amenity: { fontSize: '11px', color: '#64748b', backgroundColor: '#f8fafc', padding: '3px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' },
  cardActions: { display: 'flex', gap: '8px' },
  editBtn: { flex: 1, padding: '8px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#0f172a' },
  deleteBtn: { padding: '8px 12px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fef2f2', cursor: 'pointer', fontSize: '12px' },
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, fontFamily: 'Inter, Segoe UI, sans-serif' },
  modal: { backgroundColor: '#fff', borderRadius: '16px', padding: '28px', width: '500px', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  modalTitle: { fontSize: '20px', fontWeight: '700', color: '#0f172a' },
  closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' },
  errorBox: { backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#374151', display: 'block', marginBottom: '6px' },
  req: { color: '#ef4444' },
  input: { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginBottom: '16px', boxSizing: 'border-box', outline: 'none', color: '#0f172a' },
  colorRow: { display: 'flex', gap: '10px', marginBottom: '16px' },
  colorDot: { width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' },
  amenityRow: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' },
  amenityOption: { padding: '7px 14px', borderRadius: '20px', cursor: 'pointer', fontSize: '13px', fontWeight: '500' },
  toggleRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', padding: '14px 16px', borderRadius: '10px', marginBottom: '20px' },
  toggleLabel: { fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '2px' },
  toggleSub: { fontSize: '12px', color: '#94a3b8' },
  toggle: { width: '44px', height: '24px', borderRadius: '20px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 },
  toggleDot: { position: 'absolute', top: '2px', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#fff', transition: 'transform 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' },
  btnRow: { display: 'flex', gap: '12px' },
  cancelBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#64748b' },
  saveBtn: { flex: 2, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
}

export default AdminRooms