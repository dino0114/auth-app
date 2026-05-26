import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AvailableRooms from './pages/AvailableRooms'
import MyBookings from './pages/MyBookings'
import TodaySchedule from './pages/TodaySchedule'
import ProtectedRoute from './ProtectedRoute'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminRooms from './pages/admin/AdminRooms'
import AdminBookings from './pages/admin/AdminBookings'
import AdminUsers from './pages/admin/AdminUsers'
import AdminLogs from './pages/admin/AdminLogs'
import AdminRecords from './pages/admin/AdminRecords'
import SuperAdminUsers from './pages/admin/SuperAdminUsers' // 👑 NEW

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        {/* User Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/rooms" element={<ProtectedRoute><AvailableRooms /></ProtectedRoute>} />
        <Route path="/bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
        <Route path="/schedule" element={<ProtectedRoute><TodaySchedule /></ProtectedRoute>} />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/rooms" element={<ProtectedRoute role="admin"><AdminRooms /></ProtectedRoute>} />
        <Route path="/admin/bookings" element={<ProtectedRoute role="admin"><AdminBookings /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute role="admin"><AdminUsers /></ProtectedRoute>} />
        <Route path="/admin/logs" element={<ProtectedRoute role="admin"><AdminLogs /></ProtectedRoute>} />
        <Route path="/admin/records" element={<ProtectedRoute role="admin"><AdminRecords /></ProtectedRoute>} />

        {/* 👑 Super Admin Routes */}
        <Route path="/admin/admins" element={<ProtectedRoute role="superadmin"><SuperAdminUsers /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App