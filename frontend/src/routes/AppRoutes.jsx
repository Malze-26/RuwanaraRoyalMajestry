import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import CustomerLayout from '../components/layout/CustomerLayout';
import StaffLayout from '../components/layout/StaffLayout';
import ProtectedRoute from './ProtectedRoute';
import PlaceholderPage from '../components/common/PlaceholderPage';
import HomePage from '../pages/public/HomePage';
import RoomBookingPage from '../pages/public/RoomBookingPage';
import MyRoomBookings from '../pages/customer/MyRoomBookings';
import MyPayments from '../pages/customer/MyPayments';
import ManageRoomBookings from '../pages/staff/ManageRoomBookings';
import ManagePayments from '../pages/staff/ManagePayments';

/**
 * Central Route Registry (Owned by Member 9).
 * Teammates: replace <PlaceholderPage /> elements with your implemented page imports.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Website Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<PlaceholderPage title="About Ruwanara Royal Majesty" owner="Member 1" />} />
        <Route path="/contact" element={<PlaceholderPage title="Contact & Google Maps" owner="Member 1" />} />
        <Route path="/rooms" element={<PlaceholderPage title="Rooms & Availability Search" owner="Member 3 & Member 4" />} />
        <Route path="/rooms/:id" element={<PlaceholderPage title="Room Details & Booking Form" owner="Member 3 & Member 4" />} />
        <Route path="/rooms/:id/book" element={<RoomBookingPage />} />
        <Route path="/halls" element={<PlaceholderPage title="Wedding & Conference Halls" owner="Member 5" />} />
        <Route path="/halls/:id" element={<PlaceholderPage title="Hall Details, Packages & Reservation Form" owner="Member 5" />} />
        <Route path="/dining" element={<PlaceholderPage title="Restaurant & Bar" owner="Member 6" />} />
        <Route path="/facilities" element={<PlaceholderPage title="Pool & Hotel Facilities" owner="Member 6 & Member 1" />} />
        <Route path="/offers" element={<PlaceholderPage title="Promotional Offers" owner="Member 8" />} />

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
          <Route path="room-bookings" element={<MyRoomBookings />} />
          <Route path="hall-reservations" element={<PlaceholderPage title="My Hall Reservations" owner="Member 5" />} />
          <Route path="payments" element={<MyPayments />} />
          <Route path="notifications" element={<PlaceholderPage title="Notifications" owner="Member 8" />} />
          <Route path="feedback" element={<PlaceholderPage title="Feedback & Enquiries" owner="Member 2" />} />
        </Route>
      </Route>

      {/* Staff & Admin Dashboard Routes */}
      <Route element={<ProtectedRoute allowedRoles={['STAFF', 'ADMIN']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<PlaceholderPage title="Staff Dashboard Overview" owner="Member 7" />} />
          <Route path="rooms" element={<PlaceholderPage title="Manage Rooms & Images" owner="Member 3" />} />
          <Route path="room-bookings" element={<ManageRoomBookings />} />
          <Route path="payments" element={<ManagePayments />} />
          <Route path="halls" element={<PlaceholderPage title="Manage Halls, Packages & Services" owner="Member 5" />} />
          <Route path="hall-reservations" element={<PlaceholderPage title="Manage Hall Reservations" owner="Member 5" />} />
          <Route path="menus" element={<PlaceholderPage title="Manage Menus & Facilities" owner="Member 6" />} />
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
