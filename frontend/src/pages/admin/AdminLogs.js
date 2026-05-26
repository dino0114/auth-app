import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import AdminSidebar from '../../components/AdminSidebar'
import { getUser } from '../../utils'

function AdminLogs() {
  const [logs, setLogs] = useState([])
  const [user, setUser] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const ROWS_PER_PAGE = 10
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!token) return navigate('/')
    const u = getUser()
    if (u?.role !== 'admin' && u?.role !== 'superadmin') return navigate('/dashboard')
    setUser(u)
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    const res = await axios.get('http://localhost:5000/api/admin/logs', {
      headers: { Authorization: `Bearer ${token}` }
    })
    setLogs(res.data)
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  const actionConfig = {
    APPROVE_BOOKING: { label: 'Approved', color: '#16a34a', bg: '#f0fdf4', dot: '#16a34a' },
    REJECT_BOOKING: { label: 'Rejected', color: '#ef4444', bg: '#fef2f2', dot: '#ef4444' },
    CANCEL_BOOKING: { label: 'Cancelled', color: '#d97706', bg: '#fffbeb', dot: '#d97706' },
    EDIT_BOOKING: { label: 'Edited', color: '#2563eb', bg: '#eff6ff', dot: '#2563eb' },
  }

  const filters = ['all', 'APPROVE_BOOKING', 'REJECT_BOOKING', 'CANCEL_BOOKING', 'EDIT_BOOKING']

  const filtered = logs.filter(l => {
    const matchFilter = filter === 'all' ? true : l.action === filter
    const matchSearch = search === '' ? true :
      l.details?.toLowerCase().includes(search.toLowerCase()) ||
      l.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
      l.user?.email?.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const totalPages = Math.ceil(filtered.length / ROWS_PER_PAGE)
  const paginated = filtered.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE)

  const handleFilterChange = (f) => {
    setFilter(f)
    setPage(1)
  }

  const handleSearch = (val) => {
    setSearch(val)
    setPage(1)
  }

  return (
    <div style={s.wrapper}>
      <AdminSidebar user={user} />
      <div style={s.main}>

        {/* Header */}
        <div style={s.topBar}>
          <div>
            <h2 style={s.title}>Activity Logs</h2>
            <p style={s.sub}>Full booking history — search, filter, and review all admin actions</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div style={s.summaryRow}>
          {[
            { action: 'APPROVE_BOOKING', label: 'Approvals', color: '#f0fdf4', valColor: '#16a34a' },
            { action: 'REJECT_BOOKING', label: 'Rejections', color: '#fef2f2', valColor: '#ef4444' },
            { action: 'CANCEL_BOOKING', label: 'Cancellations', color: '#fffbeb', valColor: '#d97706' },
            { action: 'EDIT_BOOKING', label: 'Edits', color: '#eff6ff', valColor: '#2563eb' },
          ].map((item, i) => (
            <div key={i} style={{ ...s.summaryCard, backgroundColor: item.color }}>
              <div style={{ ...s.summaryValue, color: item.valColor }}>
                {logs.filter(l => l.action === item.action).length}
              </div>
              <div style={s.summaryLabel}>{item.label}</div>
            </div>
          ))}
        </div>

        {/* Search + Filter */}
        <div style={s.controls}>
          <input
            style={s.search}
            placeholder="Search by admin name or action details..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
          <div style={s.filterRow}>
            {filters.map(f => (
              <button
                key={f}
                style={{ ...s.filterBtn, ...(filter === f ? s.filterActive : {}) }}
                onClick={() => handleFilterChange(f)}
              >
                {f === 'all' ? 'All' :
                  f === 'APPROVE_BOOKING' ? 'Approved' :
                  f === 'REJECT_BOOKING' ? 'Rejected' :
                  f === 'CANCEL_BOOKING' ? 'Cancelled' : 'Edited'}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div style={s.tableCard}>
          {/* Table Header */}
          <div style={s.tableHeader}>
            <div style={{ ...s.th, flex: 1.5 }}>ADMIN</div>
            <div style={{ ...s.th, flex: 2 }}>ACTION</div>
            <div style={{ ...s.th, flex: 3 }}>DETAILS</div>
            <div style={{ ...s.th, flex: 1.2, textAlign: 'right' }}>DATE & TIME</div>
          </div>

          {/* Table Body */}
          {paginated.length === 0 ? (
            <div style={s.empty}>
              <div style={s.emptyIcon}>📋</div>
              <div style={s.emptyText}>No activity logs found.</div>
            </div>
          ) : (
            paginated.map((log, index) => {
              const config = actionConfig[log.action] || {
                label: log.action, color: '#64748b', bg: '#f8fafc', dot: '#94a3b8'
              }
              return (
                <div key={log.id}>
                  <div style={s.tableRow}>
                    {/* Admin */}
                    <div style={{ ...s.td, flex: 1.5 }}>
                      <div style={s.adminName}>{log.user?.name || 'Admin'}</div>
                      <div style={s.adminEmail}>{log.user?.email}</div>
                    </div>

                    {/* Action */}
                    <div style={{ ...s.td, flex: 2 }}>
                      <span style={{ ...s.statusBadge, backgroundColor: config.bg, color: config.color }}>
                        <span style={{ ...s.statusDot, backgroundColor: config.dot }} />
                        {config.label}
                      </span>
                    </div>

                    {/* Details */}
                    <div style={{ ...s.td, flex: 3 }}>
                      <span style={s.details}>{log.details}</span>
                    </div>

                    {/* Date */}
                    <div style={{ ...s.td, flex: 1.2, textAlign: 'right' }}>
                      <span style={s.dateText}>{formatDate(log.createdAt)}</span>
                    </div>
                  </div>
                  {index < paginated.length - 1 && <div style={s.divider} />}
                </div>
              )
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={s.pagination}>
            <button
              style={{ ...s.pageBtn, opacity: page === 1 ? 0.4 : 1 }}
              onClick={() => setPage(p => p - 1)}
              disabled={page === 1}
            >← Prev</button>

            <div style={s.pageNumbers}>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1
                const show = p === 1 || p === totalPages || Math.abs(p - page) <= 1
                const isEllipsis = Math.abs(p - page) === 2 && p !== 1 && p !== totalPages
                if (isEllipsis) return <span key={p} style={s.ellipsis}>...</span>
                if (!show) return null
                return (
                  <button
                    key={p}
                    style={{ ...s.pageNum, ...(page === p ? s.pageNumActive : {}) }}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                )
              })}
            </div>

            <button
              style={{ ...s.pageBtn, opacity: page === totalPages ? 0.4 : 1 }}
              onClick={() => setPage(p => p + 1)}
              disabled={page === totalPages}
            >Next →</button>
          </div>
        )}

        {/* Row count */}
        {filtered.length > 0 && (
          <div style={s.rowCount}>
            Showing {(page - 1) * ROWS_PER_PAGE + 1}–{Math.min(page * ROWS_PER_PAGE, filtered.length)} of {filtered.length} records
          </div>
        )}

      </div>
    </div>
  )
}

const s = {
  wrapper: { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, Segoe UI, sans-serif' },
  main: { marginLeft: '220px', flex: 1, padding: '24px 32px' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  sub: { fontSize: '14px', color: '#94a3b8' },
  summaryRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', marginBottom: '20px' },
  summaryCard: { borderRadius: '12px', padding: '16px 20px', border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '4px' },
  summaryValue: { fontSize: '28px', fontWeight: '700' },
  summaryLabel: { fontSize: '13px', color: '#94a3b8' },
  controls: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '16px' },
  search: { padding: '10px 16px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '14px', width: '340px', outline: 'none', color: '#0f172a', backgroundColor: '#fff' },
  filterRow: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  filterBtn: { padding: '7px 16px', borderRadius: '20px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', color: '#64748b', fontWeight: '500' },
  filterActive: { backgroundColor: '#0f172a', color: '#fff', border: '1.5px solid #0f172a' },

  // Table
  tableCard: { backgroundColor: '#fff', borderRadius: '14px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9', overflow: 'hidden', marginBottom: '16px' },
  tableHeader: { display: 'flex', alignItems: 'center', padding: '12px 24px', backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9' },
  th: { fontSize: '11px', fontWeight: '700', color: '#94a3b8', letterSpacing: '0.5px', textTransform: 'uppercase' },
  tableRow: { display: 'flex', alignItems: 'center', padding: '16px 24px' },
  td: { display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingRight: '16px' },
  adminName: { fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '2px' },
  adminEmail: { fontSize: '12px', color: '#94a3b8' },
  statusBadge: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', width: 'fit-content' },
  statusDot: { width: '7px', height: '7px', borderRadius: '50%', flexShrink: 0 },
  details: { fontSize: '13px', color: '#0f172a' },
  dateText: { fontSize: '12px', color: '#94a3b8' },
  divider: { height: '1px', backgroundColor: '#f8fafc', marginLeft: '24px', marginRight: '24px' },
  empty: { textAlign: 'center', padding: '60px' },
  emptyIcon: { fontSize: '48px', marginBottom: '12px' },
  emptyText: { fontSize: '16px', color: '#94a3b8' },

  // Pagination
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '8px' },
  pageBtn: { padding: '8px 16px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#0f172a' },
  pageNumbers: { display: 'flex', gap: '4px', alignItems: 'center' },
  pageNum: { width: '36px', height: '36px', borderRadius: '8px', border: '1.5px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  pageNumActive: { backgroundColor: '#0f172a', color: '#fff', border: '1.5px solid #0f172a' },
  ellipsis: { fontSize: '13px', color: '#94a3b8', padding: '0 4px' },
  rowCount: { textAlign: 'center', fontSize: '12px', color: '#94a3b8', marginBottom: '24px' },
}

export default AdminLogs