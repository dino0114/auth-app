import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Sidebar from '../components/Sidebar'
import { getUser } from '../utils'

function MyBookings() {
  const [bookings, setBookings] = useState([])
  const [filter, setFilter] = useState('all')
  const [user, setUser] = useState(null)
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    setUser(getUser())
    fetchBookings()
  }, [])

  const fetchBookings = async () => {
    const res = await axios.get('http://localhost:5000/api/bookings/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
    setBookings(res.data)
  }

  const handleCancel = async () => {
    await axios.patch(`http://localhost:5000/api/bookings/${cancelTarget}/cancel`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    })
    setCancelTarget(null)
    fetchBookings()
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

  const filters = ['all', 'upcoming', 'completed', 'cancelled']
  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter)

  const statusColor = {
    upcoming: { bg: '#eff6ff', color: '#2563eb' },
    completed: { bg: '#f0fdf4', color: '#16a34a' },
    cancelled: { bg: '#fef2f2', color: '#ef4444' },
  }

  return (
    <div style={s.wrapper}>
      <Sidebar user={user} />
      <div style={s.main}>
        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>My Bookings</h2>
            <p style={s.sub}>Manage your upcoming and past reservations</p>
          </div>
          <div style={s.filterRow}>
            {filters.map(f => (
              <button
                key={f}
                style={{ ...s.filterBtn, ...(filter === f ? s.filterActive : {}) }}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div style={s.list}>
          {filtered.length === 0 && (
            <div style={s.empty}>
              <div style={s.emptyIcon}>📭</div>
              <div style={s.emptyText}>No bookings found.</div>
              <button style={s.emptyBtn} onClick={() => navigate('/rooms')}>
                Book a Room
              </button>
            </div>
          )}
          {filtered.map(b => (
            <div key={b.id} style={s.card}>
              <div style={{
                ...s.leftBar,
                backgroundColor: statusColor[b.status]?.color || '#94a3b8'
              }} />
              <div style={s.cardInfo}>
                <div style={s.cardTop}>
                  <div style={s.roomName}>{b.room?.name || 'Room'}</div>
                  <span style={{
                    ...s.statusTag,
                    backgroundColor: statusColor[b.status]?.bg || '#f1f5f9',
                    color: statusColor[b.status]?.color || '#64748b'
                  }}>
                    {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                  </span>
                </div>

                {b.reference && (
                  <div style={s.refTag}>🔖 {b.reference}</div>
                )}

                <div style={s.metaRow}>
                  <span style={s.metaItem}>📅 {formatDate(b.date)}</span>
                  <span style={s.metaItem}>🕐 {b.startTime} – {b.endTime}</span>
                  <span style={s.metaItem}>⏱ {getDuration(b.startTime, b.endTime)}</span>
                  <span style={s.metaItem}>👤 {b.attendees} attendees</span>
                </div>

                <div style={s.purpose}>📝 {b.purpose}</div>
              </div>

              <div style={s.cardActions}>
                <button
                  style={s.viewBtn}
                  onClick={() => setSelectedBooking(b)}
                >
                  View
                </button>
                {b.status === 'upcoming' && (
                  <button
                    style={s.cancelBtn}
                    onClick={() => setCancelTarget(b.id)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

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
            </div>

            <div style={s.detailsBox}>
              {[
                { icon: '🏠', label: 'Room', value: selectedBooking.room?.name },
                { icon: '🏢', label: 'Floor', value: selectedBooking.room?.floor },
                { icon: '📅', label: 'Date', value: formatDate(selectedBooking.date) },
                { icon: '🕐', label: 'Time', value: `${selectedBooking.startTime} – ${selectedBooking.endTime} (${getDuration(selectedBooking.startTime, selectedBooking.endTime)})` },
                { icon: '📝', label: 'Purpose', value: selectedBooking.purpose },
                { icon: '👤', label: 'Attendees', value: `${selectedBooking.attendees} people` },
                { icon: '📌', label: 'Status', value: selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1) },
              ].map((d, i) => (
                <div key={i}>
                  <div style={s.detailRow}>
                    <span style={s.detailIcon}>{d.icon}</span>
                    <div>
                      <div style={s.detailLabel}>{d.label}</div>
                      <div style={s.detailValue}>{d.value}</div>
                    </div>
                  </div>
                  {i < 6 && <div style={s.divider} />}
                </div>
              ))}
            </div>

            <div style={s.modalBtns}>
              {selectedBooking.status === 'upcoming' && (
                <button style={s.modalCancelBtn} onClick={() => {
                  setSelectedBooking(null)
                  setCancelTarget(selectedBooking.id)
                }}>
                  Cancel Booking
                </button>
              )}
              <button style={s.modalCloseBtn} onClick={() => setSelectedBooking(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL CONFIRMATION MODAL */}
      {cancelTarget && (
        <div style={s.overlay}>
          <div style={s.confirmModal}>
            <div style={s.confirmIcon}>⚠️</div>
            <h3 style={s.confirmTitle}>Cancel Booking?</h3>
            <p style={s.confirmText}>
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>
            <div style={s.confirmBtns}>
              <button style={s.confirmNo} onClick={() => setCancelTarget(null)}>
                Keep Booking
              </button>
              <button style={s.confirmYes} onClick={handleCancel}>
                Yes, Cancel It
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
  filterRow: { display: 'flex', gap: '8px' },
  filterBtn: { padding: '7px 18px', borderRadius: '20px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', color: '#64748b', fontWeight: '500' },
  filterActive: { backgroundColor: '#2563eb', color: '#fff', border: '1.5px solid #2563eb' },
  list: { display: 'flex', flexDirection: 'column', gap: '12px' },
  empty: { textAlign: 'center', padding: '60px', backgroundColor: '#fff', borderRadius: '14px', border: '1px solid #f1f5f9' },
  emptyIcon: { fontSize: '48px', marginBottom: '12px' },
  emptyText: { fontSize: '16px', color: '#94a3b8', marginBottom: '16px' },
  emptyBtn: { padding: '10px 24px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: '14px', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  leftBar: { width: '4px', height: '70px', borderRadius: '4px', flexShrink: 0 },
  cardInfo: { flex: 1 },
  cardTop: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' },
  roomName: { fontSize: '16px', fontWeight: '700', color: '#0f172a' },
  statusTag: { padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' },
  refTag: { fontSize: '12px', color: '#2563eb', fontWeight: '600', marginBottom: '8px' },
  metaRow: { display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '13px', color: '#64748b', marginBottom: '6px' },
  metaItem: {},
  purpose: { fontSize: '13px', color: '#94a3b8' },
  cardActions: { display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 },
  viewBtn: { padding: '8px 20px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  cancelBtn: { padding: '8px 20px', borderRadius: '8px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },

  // Overlay
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, fontFamily: 'Inter, Segoe UI, sans-serif' },

  // View Modal
  modal: { backgroundColor: '#fff', borderRadius: '16px', padding: '28px', width: '480px', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  modalTitle: { fontSize: '20px', fontWeight: '700', color: '#0f172a' },
  closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' },
  refBox: { backgroundColor: '#eff6ff', borderRadius: '12px', padding: '14px 20px', marginBottom: '16px', border: '1.5px dashed #93c5fd', textAlign: 'center' },
  refLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '700', letterSpacing: '1px', marginBottom: '4px' },
  refNumber: { fontSize: '22px', fontWeight: '800', color: '#2563eb', letterSpacing: '1px' },
  detailsBox: { backgroundColor: '#f8fafc', borderRadius: '12px', padding: '4px 20px', marginBottom: '20px' },
  detailRow: { display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '14px 0' },
  divider: { height: '1px', backgroundColor: '#f1f5f9' },
  detailIcon: { fontSize: '20px', marginTop: '2px' },
  detailLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', marginBottom: '2px' },
  detailValue: { fontSize: '14px', color: '#0f172a', fontWeight: '600' },
  modalBtns: { display: 'flex', gap: '10px' },
  modalCancelBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1.5px solid #fecaca', backgroundColor: '#fff', color: '#ef4444', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  modalCloseBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },

  // Cancel Confirm Modal
  confirmModal: { backgroundColor: '#fff', borderRadius: '20px', padding: '36px', width: '400px', textAlign: 'center' },
  confirmIcon: { fontSize: '48px', marginBottom: '16px' },
  confirmTitle: { fontSize: '22px', fontWeight: '700', color: '#0f172a', marginBottom: '8px' },
  confirmText: { fontSize: '14px', color: '#64748b', marginBottom: '24px', lineHeight: '1.6' },
  confirmBtns: { display: 'flex', gap: '12px' },
  confirmNo: { flex: 1, padding: '13px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#64748b' },
  confirmYes: { flex: 1, padding: '13px', borderRadius: '10px', border: 'none', backgroundColor: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
}

export default MyBookings