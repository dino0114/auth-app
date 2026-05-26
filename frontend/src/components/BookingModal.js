import { useState } from 'react'
import axios from 'axios'

function BookingModal({ room, token, onClose, onSuccess }) {
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [purpose, setPurpose] = useState('')
  const [attendees, setAttendees] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [bookingResult, setBookingResult] = useState(null)

  const today = new Date().toISOString().split('T')[0]

  const addMinutes = (time, mins) => {
    if (!time) return ''
    const [h, m] = time.split(':').map(Number)
    const total = h * 60 + m + mins
    const nh = Math.floor(total / 60) % 24
    const nm = total % 60
    return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`
  }

  const getDuration = () => {
    if (!startTime || !endTime) return ''
    const start = new Date(`2000-01-01T${startTime}`)
    const end = new Date(`2000-01-01T${endTime}`)
    const diff = (end - start) / 60000
    if (diff <= 0) return ''
    if (diff < 60) return `${diff} mins`
    const h = Math.floor(diff / 60)
    const m = diff % 60
    return m > 0 ? `${h}h ${m}m` : `${h} hour${h > 1 ? 's' : ''}`
  }

  const validate = () => {
    if (!date) return 'Please select a date.'
    if (!startTime) return 'Please select a start time.'
    if (!endTime) return 'Please select an end time.'
    if (!purpose.trim()) return 'Please enter a purpose.'

    const now = new Date()
    const selected = new Date(`${date}T${startTime}`)
    if (selected < now) return 'Cannot book a past date or time.'

    const start = new Date(`2000-01-01T${startTime}`)
    const end = new Date(`2000-01-01T${endTime}`)
    if (end <= start) return 'End time must be after start time.'

    if (attendees && parseInt(attendees) > room.capacity) {
      return `This room fits only ${room.capacity} people.`
    }

    return null
  }

  const handleConfirm = async () => {
    setError('')
    const validationError = validate()
    if (validationError) return setError(validationError)

    setLoading(true)
    try {
      const res = await axios.post('http://localhost:5000/api/bookings', {
        roomId: room.id, date, startTime, endTime, purpose,
        attendees: parseInt(attendees) || 1
      }, { headers: { Authorization: `Bearer ${token}` } })

      setBookingResult(res.data.booking)
      setShowSuccess(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.')
    }
    setLoading(false)
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    })
  }

  // SUCCESS SCREEN
  if (showSuccess && bookingResult) {
    return (
      <div style={s.overlay}>
        <div style={s.successModal}>
          <div style={s.successCircle}>
            <div style={s.checkmark}>✓</div>
          </div>

          <h2 style={s.successTitle}>Booking Confirmed!</h2>
          <p style={s.successSub}>Your room has been successfully reserved.</p>

          <div style={s.refBox}>
            <div style={s.refLabel}>REFERENCE NUMBER</div>
            <div style={s.refNumber}>{bookingResult.reference}</div>
          </div>

          <div style={s.detailsBox}>
            <div style={s.detailRow}>
              <span style={s.detailIcon}>🏠</span>
              <div>
                <div style={s.detailLabel}>Room</div>
                <div style={s.detailValue}>{bookingResult.room?.name}</div>
              </div>
            </div>
            <div style={s.detailDivider} />
            <div style={s.detailRow}>
              <span style={s.detailIcon}>📅</span>
              <div>
                <div style={s.detailLabel}>Date</div>
                <div style={s.detailValue}>{formatDate(bookingResult.date)}</div>
              </div>
            </div>
            <div style={s.detailDivider} />
            <div style={s.detailRow}>
              <span style={s.detailIcon}>🕐</span>
              <div>
                <div style={s.detailLabel}>Time</div>
                <div style={s.detailValue}>
                  {bookingResult.startTime} – {bookingResult.endTime}
                  <span style={s.durationBadge}>{getDuration()}</span>
                </div>
              </div>
            </div>
            <div style={s.detailDivider} />
            <div style={s.detailRow}>
              <span style={s.detailIcon}>📝</span>
              <div>
                <div style={s.detailLabel}>Purpose</div>
                <div style={s.detailValue}>{bookingResult.purpose}</div>
              </div>
            </div>
            <div style={s.detailDivider} />
            <div style={s.detailRow}>
              <span style={s.detailIcon}>👤</span>
              <div>
                <div style={s.detailLabel}>Attendees</div>
                <div style={s.detailValue}>{bookingResult.attendees} people</div>
              </div>
            </div>
          </div>

          <div style={s.successBtns}>
            <button style={s.viewBookingsBtn} onClick={() => onSuccess('bookings')}>
              📋 View My Bookings
            </button>
            <button style={s.bookAnotherBtn} onClick={() => onSuccess('rooms')}>
              + Book Another Room
            </button>
          </div>
        </div>
      </div>
    )
  }

  // BOOKING FORM
  return (
    <div style={s.overlay}>
      <div style={s.modal}>
        <div style={s.modalHeader}>
          <div>
            <h3 style={s.modalTitle}>Reserve a Room</h3>
            <p style={s.modalSub}>{room.name} · {room.floor}</p>
          </div>
          <button style={s.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={s.roomInfo}>
          <span>👤 Up to {room.capacity} people</span>
          {room.amenities.map(a => (
            <span key={a}>
              {a === 'Projector' ? '📽' : a === 'WiFi' ? '📶' : a === 'Aircon' ? '❄️' : '📺'} {a}
            </span>
          ))}
        </div>

        {error && (
          <div style={s.errorBox}>
            <span>⚠️</span> {error}
          </div>
        )}

        <label style={s.label}>Date <span style={s.req}>*</span></label>
        <input
          style={s.input}
          type="date"
          min={today}
          value={date}
          onChange={e => setDate(e.target.value)}
        />

        <div style={s.timeRow}>
          <div style={s.timeGroup}>
            <label style={s.label}>Start Time <span style={s.req}>*</span></label>
            <input
              style={s.input}
              type="time"
              value={startTime}
              onChange={e => {
                setStartTime(e.target.value)
                setEndTime('')
              }}
            />
          </div>
          <div style={s.timeGroup}>
            <label style={s.label}>End Time <span style={s.req}>*</span></label>
            <input
              style={s.input}
              type="time"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
            />
          </div>
        </div>

        {getDuration() && (
          <div style={s.durationHint}>⏱ Duration: {getDuration()}</div>
        )}

        <div style={s.quickAdd}>
          <span style={s.quickLabel}>QUICK ADD:</span>
          {[
            { label: '+30 min', mins: 30 },
            { label: '+1 hour', mins: 60 },
            { label: '+2 hours', mins: 120 },
          ].map(q => (
            <button
              key={q.mins}
              style={s.quickBtn}
              onClick={() => startTime && setEndTime(addMinutes(startTime, q.mins))}
            >
              {q.label}
            </button>
          ))}
        </div>

        <label style={s.label}>Purpose <span style={s.req}>*</span></label>
        <input
          style={s.input}
          type="text"
          placeholder="e.g. Team standup, Client meeting..."
          value={purpose}
          onChange={e => setPurpose(e.target.value)}
        />

        <label style={s.label}>
          Number of Attendees
          <span style={s.capacityHint}> (max {room.capacity})</span>
        </label>
        <input
          style={s.input}
          type="number"
          placeholder={`e.g. 8`}
          min="1"
          max={room.capacity}
          value={attendees}
          onChange={e => setAttendees(e.target.value)}
        />

        <div style={s.btnRow}>
          <button style={s.cancelBtn} onClick={onClose}>Cancel</button>
          <button
            style={{ ...s.confirmBtn, opacity: loading ? 0.7 : 1 }}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? '⏳ Checking...' : '✓ Confirm Reservation'}
          </button>
        </div>
      </div>
    </div>
  )
}

const s = {
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, fontFamily: 'Inter, Segoe UI, sans-serif' },

  // Booking Form
  modal: { backgroundColor: '#fff', borderRadius: '16px', padding: '28px', width: '500px', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' },
  modalTitle: { fontSize: '20px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px' },
  modalSub: { fontSize: '14px', color: '#2563eb', margin: 0 },
  closeBtn: { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' },
  roomInfo: { display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '13px', color: '#64748b', backgroundColor: '#f8fafc', padding: '12px 16px', borderRadius: '10px', marginBottom: '20px' },
  errorBox: { display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#374151', display: 'block', marginBottom: '6px' },
  req: { color: '#ef4444' },
  capacityHint: { fontWeight: '400', color: '#94a3b8' },
  input: { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginBottom: '16px', boxSizing: 'border-box', outline: 'none', color: '#0f172a' },
  timeRow: { display: 'flex', gap: '12px' },
  timeGroup: { flex: 1 },
  durationHint: { fontSize: '13px', color: '#2563eb', fontWeight: '600', marginBottom: '12px', marginTop: '-8px' },
  quickAdd: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' },
  quickLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px' },
  quickBtn: { padding: '5px 14px', borderRadius: '20px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '12px', color: '#2563eb', fontWeight: '600' },
  btnRow: { display: 'flex', gap: '12px', marginTop: '8px' },
  cancelBtn: { flex: 1, padding: '12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#64748b' },
  confirmBtn: { flex: 2, padding: '12px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },

  // Success Modal
  successModal: { backgroundColor: '#fff', borderRadius: '20px', padding: '40px 36px', width: '460px', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' },
  successCircle: { width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #22c55e, #16a34a)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' },
  checkmark: { fontSize: '40px', color: '#fff', fontWeight: '700' },
  successTitle: { fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px' },
  successSub: { fontSize: '14px', color: '#94a3b8', marginBottom: '24px' },
  refBox: { backgroundColor: '#eff6ff', borderRadius: '12px', padding: '14px 20px', marginBottom: '20px', border: '1.5px dashed #93c5fd' },
  refLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '700', letterSpacing: '1px', marginBottom: '4px' },
  refNumber: { fontSize: '22px', fontWeight: '800', color: '#2563eb', letterSpacing: '1px' },
  detailsBox: { backgroundColor: '#f8fafc', borderRadius: '12px', padding: '4px 20px', marginBottom: '24px', textAlign: 'left' },
  detailRow: { display: 'flex', alignItems: 'flex-start', gap: '14px', padding: '14px 0' },
  detailDivider: { height: '1px', backgroundColor: '#f1f5f9' },
  detailIcon: { fontSize: '20px', marginTop: '2px' },
  detailLabel: { fontSize: '11px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', marginBottom: '2px' },
  detailValue: { fontSize: '14px', color: '#0f172a', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' },
  durationBadge: { fontSize: '11px', backgroundColor: '#dbeafe', color: '#2563eb', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' },
  successBtns: { display: 'flex', flexDirection: 'column', gap: '10px' },
  viewBookingsBtn: { width: '100%', padding: '13px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' },
  bookAnotherBtn: { width: '100%', padding: '13px', borderRadius: '10px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#64748b' },
}

export default BookingModal