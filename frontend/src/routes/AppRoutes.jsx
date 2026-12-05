import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import CustomerLayout from '../components/layout/CustomerLayout';
import StaffLayout from '../components/layout/StaffLayout';
import ProtectedRoute from './ProtectedRoute';
import PlaceholderPage from '../components/common/PlaceholderPage';
import HomePage from '../pages/public/HomePage';
import RoomsPage from '../pages/public/RoomsPage';
import RoomManagementPage from '../pages/staff/RoomManagementPage';
import HallsPage from '../pages/public/HallsPage';
import HallDetailsPage from '../pages/public/HallDetailsPage';
import MyHallReservationsPage from '../pages/customer/MyHallReservationsPage';
import ManageHallsPage from '../pages/staff/ManageHallsPage';
import ManageHallReservationsPage from '../pages/staff/ManageHallReservationsPage';
import OffersPage from '../pages/public/OffersPage';
import NotificationsPage from '../pages/customer/NotificationsPage';
import ManageOffersPage from '../pages/staff/ManageOffersPage';
import RoleGuard from './RoleGuard';
import DashboardOverviewPage from '../pages/staff/DashboardOverviewPage';
import ReportsPage from '../pages/staff/ReportsPage';
import ManageStaffPage from '../pages/staff/ManageStaffPage';
import LoginPage from '../pages/auth/LoginPage';

/**
- Central Route Registry (Owned by Member 9).
- Teammates: replace <PlaceholderPage /> elements with your implemented page imports.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Website Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<PlaceholderPage title="About Ruwanara Royal Majesty" owner="Member 1" />} />
        <Route path="/contact" element={<PlaceholderPage title="Contact & Google Maps" owner="Member 1" />} />
        <Route path="/rooms" element={<RoomsPage />} />
        <Route path="/rooms/:id" element={<PlaceholderPage title="Room Details & Booking Form" owner="Member 3 & Member 4" />} />
        <Route path="/halls" element={<HallsPage />} />
        <Route path="/halls/:id" element={<HallDetailsPage />} />
        <Route path="/dining" element={<PlaceholderPage title="Restaurant & Bar" owner="Member 6" />} />
        <Route path="/facilities" element={<PlaceholderPage title="Pool & Hotel Facilities" owner="Member 6 & Member 1" />} />
        <Route path="/offers" element={<OffersPage />} />

        {/* Auth Routes (Member 2; /login enabled for Staff/Admin portal access) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<PlaceholderPage title="Customer Registration" owner="Member 2" />} />
        <Route path="/forgot-password" element={<PlaceholderPage title="Password Reset" owner="Member 2" />} />
      </Route>

      {/* Customer Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
        <Route path="/customer" element={<CustomerLayout />}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="profile" element={<PlaceholderPage title="Customer Profile" owner="Member 2" />} />
          <Route path="room-bookings" element={<PlaceholderPage title="My Room Bookings" owner="Member 4 & Member 2" />} />
          <Route path="hall-reservations" element={<MyHallReservationsPage />} />
          <Route path="payments" element={<PlaceholderPage title="My Payment History" owner="Member 4" />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="feedback" element={<PlaceholderPage title="Feedback & Enquiries" owner="Member 2" />} />
        </Route>
      </Route>

      {/* Staff & Admin Dashboard Routes */}
      <Route element={<ProtectedRoute allowedRoles={['STAFF', 'ADMIN']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<DashboardOverviewPage />} />
          <Route path="rooms" element={<RoomManagementPage />} />
          <Route path="room-bookings" element={<PlaceholderPage title="Manage Room Bookings & Assignments" owner="Member 4" />} />
          <Route path="payments" element={<PlaceholderPage title="Record Payments & Balances" owner="Member 4" />} />
          <Route path="halls" element={<ManageHallsPage />} />
          <Route path="hall-reservations" element={<ManageHallReservationsPage />} />
          <Route path="menus" element={<PlaceholderPage title="Manage Menus & Facilities" owner="Member 6" />} />
          <Route path="offers" element={<ManageOffersPage />} />
          <Route path="enquiries" element={<PlaceholderPage title="Manage Enquiries, Feedback & Complaints" owner="Member 2" />} />
          <Route
            path="reports"
            element={
              <RoleGuard requiredPermission="viewReports">
                <ReportsPage />
              </RoleGuard>
            }
          />
          <Route
            path="team"
            element={
              <RoleGuard requiredPermission="manageStaff">
                <ManageStaffPage />
              </RoleGuard>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}