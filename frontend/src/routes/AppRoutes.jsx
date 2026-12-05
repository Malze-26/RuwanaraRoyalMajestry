import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import CustomerLayout from '../components/layout/CustomerLayout';
import StaffLayout from '../components/layout/StaffLayout';
import ProtectedRoute from './ProtectedRoute';
import PlaceholderPage from '../components/common/PlaceholderPage';
import HomePage from '../pages/public/HomePage';
import DiningPage from '../pages/public/DiningPage';
import FacilitiesPage from '../pages/public/FacilitiesPage';
import ManageMenusPage from '../pages/staff/ManageMenusPage';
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
        <Route path="/dining" element={<DiningPage />} />
        <Route path="/facilities" element={<FacilitiesPage />} />
        <Route path="/offers" element={<OffersPage />} />

        {/* Auth Routes (Member 2) */}
        <Route path="/login" element={<PlaceholderPage title="Login" owner="Member 2" />} />
        <Route path="/register" element={<PlaceholderPage title="Customer Registration" owner="Member 2" />} />
        <Route path="/forgot-password" element={<PlaceholderPage title="Password Reset" owner="Member 2" />} />
      </Route>

      {/* Customer Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
        <Route path="/customer" element={<CustomerLayout />}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="profile" element={<PlaceholderPage title="Customer Profile" owner="Member 2" />} />
          <Route path="room-bookings" element={<PlaceholderPage title="My Room Bookings" owner="Member 4 & Member 2" />} />
          <Route path="hall-reservations" element={<PlaceholderPage title="My Hall Reservations" owner="Member 5" />} />
          <Route path="payments" element={<PlaceholderPage title="My Payment History" owner="Member 4" />} />
          <Route path="notifications" element={<PlaceholderPage title="Notifications" owner="Member 8" />} />
          <Route path="feedback" element={<PlaceholderPage title="Feedback & Enquiries" owner="Member 2" />} />
        </Route>
      </Route>

      {/* Staff & Admin Dashboard Routes */}
      <Route element={<ProtectedRoute allowedRoles={['STAFF', 'ADMIN']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<PlaceholderPage title="Staff Dashboard Overview" owner="Member 7" />} />
          <Route path="rooms" element={<PlaceholderPage title="Manage Rooms & Images" owner="Member 3" />} />
          <Route path="room-bookings" element={<PlaceholderPage title="Manage Room Bookings & Assignments" owner="Member 4" />} />
          <Route path="payments" element={<PlaceholderPage title="Record Payments & Balances" owner="Member 4" />} />
          <Route path="halls" element={<PlaceholderPage title="Manage Halls, Packages & Services" owner="Member 5" />} />
          <Route path="hall-reservations" element={<PlaceholderPage title="Manage Hall Reservations" owner="Member 5" />} />
          <Route path="menus" element={<ManageMenusPage />} />
          <Route path="offers" element={<PlaceholderPage title="Manage Offers & Marketing" owner="Member 8" />} />
          <Route path="enquiries" element={<PlaceholderPage title="Manage Enquiries, Feedback & Complaints" owner="Member 2" />} />
          <Route path="reports" element={<PlaceholderPage title="Business Reports" owner="Member 7" />} />
          <Route path="team" element={<PlaceholderPage title="Manage Staff & Roles" owner="Member 7 (Admin)" />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
