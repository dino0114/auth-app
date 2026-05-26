import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Sidebar from '../components/Sidebar'
import BookingModal from '../components/BookingModal'
import { getUser } from '../utils'

function AvailableRooms() {
  const [rooms, setRooms] = useState([])
  const [filter, setFilter] = useState('all')
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [user, setUser] = useState(null)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    setUser(getUser())
    axios.get('http://localhost:5000/api/rooms').then(r => setRooms(r.data))
  }, [])

  const colorMap = {
    blue: '#dbeafe', green: '#dcfce7', yellow: '#fef9c3',
    pink: '#fce7f3', purple: '#ede9fe', orange: '#ffedd5', teal: '#ccfbf1'
  }

  const filters = ['all', 'available', 'in-use', 'maintenance']
  const filtered = filter === 'all' ? rooms : rooms.filter(r => r.status === filter)

  return (
    <div style={s.wrapper}>
      <Sidebar user={user} />
      <div style={s.main}>
        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>Available Rooms</h2>
            <p style={s.sub}>Browse and book meeting rooms for your team</p>
          </div>
          <div style={s.filterRow}>
            {filters.map(f => (
              <button
                key={f}
                style={{ ...s.filterBtn, ...(filter === f ? s.filterActive : {}) }}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : f === 'in-use' ? 'In Use' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div style={s.grid}>
          {filtered.map(room => (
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
                {room.status === 'maintenance'
                  ? <button style={s.disabledBtn}>⚠️ Under Maintenance</button>
                  : <button style={s.bookBtn} onClick={() => setSelectedRoom(room)}>📅 Book Now</button>
                }
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedRoom && (
        <BookingModal
          room={selectedRoom}
          token={token}
          onClose={() => setSelectedRoom(null)}
          onSuccess={(action) => {
            setSelectedRoom(null)
            if (action === 'bookings') navigate('/bookings')
            else navigate('/rooms')
          }}
        />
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
  grid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px' },
  card: { backgroundColor: '#fff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  cardTop: { height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cardIcon: { fontSize: '56px', opacity: 0.25, color: '#1e40af' },
  badge: { position: 'absolute', top: '10px', right: '10px', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' },
  cardBody: { padding: '14px 16px' },
  roomName: { fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  roomSub: { fontSize: '12px', color: '#94a3b8', marginBottom: '10px' },
  amenities: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '14px' },
  amenity: { fontSize: '11px', color: '#64748b', backgroundColor: '#f8fafc', padding: '3px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' },
  bookBtn: { width: '100%', padding: '10px', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  disabledBtn: { width: '100%', padding: '10px', backgroundColor: '#f1f5f9', color: '#94a3b8', border: 'none', borderRadius: '10px', fontSize: '13px', cursor: 'not-allowed' },
}

export default AvailableRooms