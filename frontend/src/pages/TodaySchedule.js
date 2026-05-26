import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Sidebar from '../components/Sidebar'
import { getUser } from '../utils'

function TodaySchedule() {
  const [bookings, setBookings] = useState([])
  const [filter, setFilter] = useState('all')
  const [user, setUser] = useState(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  })

  useEffect(() => {
    if (!token) return navigate('/')
    setUser(getUser())
    fetchToday()

    // Update current time every minute para ma-update ang active booking highlight
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  const fetchToday = async () => {
    const res = await axios.get('http://localhost:5000/api/bookings/today', {
      headers: { Authorization: `Bearer ${token}` }
    })
    setBookings(res.data)
  }

  const isActive = (startTime, endTime) => {
    const now = currentTime
    const nowMins = now.getHours() * 60 + now.getMinutes()
    const [sh, sm] = startTime.split(':').map(Number)
    const [eh, em] = endTime.split(':').map(Number)
    const startMins = sh * 60 + sm
    const endMins = eh * 60 + em
    return nowMins >= startMins && nowMins < endMins
  }

  const isUpcoming = (startTime) => {
    const now = currentTime
    const nowMins = now.getHours() * 60 + now.getMinutes()
    const [sh, sm] = startTime.split(':').map(Number)
    return sh * 60 + sm > nowMins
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

  const getBookingState = (b) => {
    if (b.status === 'cancelled') return 'cancelled'
    if (isActive(b.startTime, b.endTime)) return 'active'
    if (isUpcoming(b.startTime)) return 'upcoming'
    return 'done'
  }

  const filtered = bookings.filter(b => {
    if (filter === 'all') return true
    if (filter === 'active') return isActive(b.startTime, b.endTime)
    if (filter === 'upcoming') return isUpcoming(b.startTime)
    return true
  })

  const nowStr = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit'
  })

  return (
    <div style={s.wrapper}>
      <Sidebar user={user} />
      <div style={s.main}>

        {/* Header */}
        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>Today's Schedule</h2>
            <p style={s.sub}>{today} · Current time: {nowStr}</p>
          </div>
          <div style={s.filterRow}>
            {['all', 'active', 'upcoming'].map(f => (
              <button
                key={f}
                style={{ ...s.filterBtn, ...(filter === f ? s.filterActive : {}) }}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : f === 'active' ? '🟢 Active Now' : '⏰ Upcoming'}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Cards */}
        <div style={s.summaryRow}>
          <div style={s.summaryCard}>
            <div style={s.summaryValue}>{bookings.length}</div>
            <div style={s.summaryLabel}>Total Today</div>
          </div>
          <div style={{ ...s.summaryCard, backgroundColor: '#f0fdf4' }}>
            <div style={{ ...s.summaryValue, color: '#16a34a' }}>
              {bookings.filter(b => isActive(b.startTime, b.endTime)).length}
            </div>
            <div style={s.summaryLabel}>Active Now</div>
          </div>
          <div style={{ ...s.summaryCard, backgroundColor: '#eff6ff' }}>
            <div style={{ ...s.summaryValue, color: '#2563eb' }}>
              {bookings.filter(b => isUpcoming(b.startTime)).length}
            </div>
            <div style={s.summaryLabel}>Upcoming</div>
          </div>
          <div style={{ ...s.summaryCard, backgroundColor: '#f8fafc' }}>
            <div style={{ ...s.summaryValue, color: '#94a3b8' }}>
              {bookings.filter(b => !isActive(b.startTime, b.endTime) && !isUpcoming(b.startTime) && b.status !== 'cancelled').length}
            </div>
            <div style={s.summaryLabel}>Completed</div>
          </div>
        </div>

        {/* Schedule Timeline */}
        <div style={s.timelineCard}>
          {filtered.length === 0 && (
            <div style={s.empty}>
              <div style={s.emptyIcon}>📭</div>
              <div style={s.emptyText}>No schedules for today.</div>
              <button style={s.emptyBtn} onClick={() => navigate('/rooms')}>
                Book a Room
              </button>
            </div>
          )}

          {filtered.map((b, index) => {
            const state = getBookingState(b)
            const active = state === 'active'
            const cancelled = state === 'cancelled'
            const done = state === 'done'

            return (
              <div key={b.id}>
                <div style={{
                  ...s.timelineItem,
                  opacity: done || cancelled ? 0.5 : 1,
                  backgroundColor: active ? '#f0fdf4' : '#fff',
                  border: active ? '1.5px solid #bbf7d0' : '1.5px solid transparent',
                  borderRadius: '12px',
                  marginBottom: '8px',
                  padding: '16px 20px',
                }}>

                  {/* Time Column */}
                  <div style={s.timeCol}>
                    <div style={{ ...s.startTime, color: active ? '#16a34a' : '#0f172a' }}>
                      {b.startTime}
                    </div>
                    <div style={s.timeDivider}>|</div>
                    <div style={s.endTime}>{b.endTime}</div>
                  </div>

                  {/* Dot */}
                  <div style={{
                    ...s.dot,
                    backgroundColor: active ? '#22c55e' : cancelled ? '#ef4444' : done ? '#94a3b8' : '#2563eb',
                    boxShadow: active ? '0 0 0 4px #bbf7d0' : 'none'
                  }} />

                  {/* Info */}
                  <div style={s.itemInfo}>
                    <div style={s.itemTop}>
                      <span style={s.itemRoom}>{b.room?.name}</span>
                      {active && <span style={s.activeBadge}>🟢 Active Now</span>}
                      {state === 'upcoming' && <span style={s.upcomingBadge}>⏰ Upcoming</span>}
                      {done && <span style={s.doneBadge}>✓ Done</span>}
                      {cancelled && <span style={s.cancelledBadge}>✕ Cancelled</span>}
                    </div>
                    <div style={s.itemPurpose}>{b.purpose}</div>
                    <div style={s.itemMeta}>
                      <span>⏱ {getDuration(b.startTime, b.endTime)}</span>
                      <span>👤 {b.attendees} attendees</span>
                      <span>📍 {b.room?.floor}</span>
                      {b.reference && <span style={s.refTag}>🔖 {b.reference}</span>}
                    </div>
                  </div>
                </div>

                {/* Current time indicator between items */}
                {index < filtered.length - 1 &&
                  isActive(b.startTime, filtered[index + 1]?.startTime) && (
                    <div style={s.nowLine}>
                      <div style={s.nowDot} />
                      <div style={s.nowBar} />
                      <span style={s.nowLabel}>Now · {nowStr}</span>
                    </div>
                  )}
              </div>
            )
          })}
        </div>
      </div>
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

  summaryRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', marginBottom: '24px' },
  summaryCard: { backgroundColor: '#fff', borderRadius: '12px', padding: '20px', textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9' },
  summaryValue: { fontSize: '32px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  summaryLabel: { fontSize: '13px', color: '#94a3b8' },

  timelineCard: { backgroundColor: '#fff', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', minHeight: '300px' },
  empty: { textAlign: 'center', padding: '60px' },
  emptyIcon: { fontSize: '48px', marginBottom: '12px' },
  emptyText: { fontSize: '16px', color: '#94a3b8', marginBottom: '16px' },
  emptyBtn: { padding: '10px 24px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },

  timelineItem: { display: 'flex', alignItems: 'center', gap: '16px' },
  timeCol: { width: '56px', flexShrink: 0, textAlign: 'right' },
  startTime: { fontSize: '14px', fontWeight: '700' },
  timeDivider: { fontSize: '10px', color: '#e2e8f0', textAlign: 'center' },
  endTime: { fontSize: '12px', color: '#94a3b8' },
  dot: { width: '14px', height: '14px', borderRadius: '50%', flexShrink: 0, transition: 'all 0.3s' },
  itemInfo: { flex: 1 },
  itemTop: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' },
  itemRoom: { fontSize: '15px', fontWeight: '700', color: '#0f172a' },
  activeBadge: { fontSize: '12px', backgroundColor: '#dcfce7', color: '#16a34a', padding: '3px 10px', borderRadius: '20px', fontWeight: '600' },
  upcomingBadge: { fontSize: '12px', backgroundColor: '#eff6ff', color: '#2563eb', padding: '3px 10px', borderRadius: '20px', fontWeight: '600' },
  doneBadge: { fontSize: '12px', backgroundColor: '#f1f5f9', color: '#94a3b8', padding: '3px 10px', borderRadius: '20px', fontWeight: '600' },
  cancelledBadge: { fontSize: '12px', backgroundColor: '#fef2f2', color: '#ef4444', padding: '3px 10px', borderRadius: '20px', fontWeight: '600' },
  itemPurpose: { fontSize: '13px', color: '#64748b', marginBottom: '6px' },
  itemMeta: { display: 'flex', gap: '14px', fontSize: '12px', color: '#94a3b8', flexWrap: 'wrap' },
  refTag: { color: '#2563eb', fontWeight: '600' },

  nowLine: { display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' },
  nowDot: { width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444', flexShrink: 0 },
  nowBar: { flex: 1, height: '2px', backgroundColor: '#fecaca' },
  nowLabel: { fontSize: '12px', color: '#ef4444', fontWeight: '600', flexShrink: 0 },
}

export default TodaySchedule