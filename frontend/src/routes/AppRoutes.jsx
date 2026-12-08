import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import CustomerLayout from '../components/layout/CustomerLayout';
import StaffLayout from '../components/layout/StaffLayout';
import ProtectedRoute from './ProtectedRoute';
import PlaceholderPage from '../components/common/PlaceholderPage';
import HomePage from '../pages/public/HomePage';
import AboutPage from '../pages/public/AboutPage';
import ContactPage from '../pages/public/ContactPage';
import GalleryPage from '../pages/public/GalleryPage';
import FaqPage from '../pages/public/FaqPage';
import FacilityDetailPage from '../pages/public/FacilityDetailPage';
import RoomsPage from '../pages/public/RoomsPage';
import RoomBookingPage from '../pages/public/RoomBookingPage';
import RoomManagementPage from '../pages/staff/RoomManagementPage';
import MyRoomBookings from '../pages/customer/MyRoomBookings';
import MyPayments from '../pages/customer/MyPayments';
import ManageRoomBookings from '../pages/staff/ManageRoomBookings';
import ManagePayments from '../pages/staff/ManagePayments';
import HallsPage from '../pages/public/HallsPage';
import HallDetailsPage from '../pages/public/HallDetailsPage';
import MyHallReservationsPage from '../pages/customer/MyHallReservationsPage';
import ManageHallsPage from '../pages/staff/ManageHallsPage';
import ManageHallReservationsPage from '../pages/staff/ManageHallReservationsPage';
import DiningPage from '../pages/public/DiningPage';
import FacilitiesPage from '../pages/public/FacilitiesPage';
import ManageMenusPage from '../pages/staff/ManageMenusPage';
import OffersPage from '../pages/public/OffersPage';
import NotificationsPage from '../pages/customer/NotificationsPage';
import ManageOffersPage from '../pages/staff/ManageOffersPage';
import RoleGuard from './RoleGuard';
import DashboardOverviewPage from '../pages/staff/DashboardOverviewPage';
import ReportsPage from '../pages/staff/ReportsPage';
import ManageStaffPage from '../pages/staff/ManageStaffPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import CustomerDashboardPage from '../pages/customer/CustomerDashboardPage';
import CustomerProfilePage from '../pages/customer/CustomerProfilePage';
import CustomerFeedbackEnquiriesPage from '../pages/customer/CustomerFeedbackEnquiriesPage';
import ManageEnquiriesPage from '../pages/staff/ManageEnquiriesPage';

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
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/faqs" element={<FaqPage />} />
        <Route path="/rooms" element={<RoomsPage />} />
        <Route path="/rooms/book" element={<RoomBookingPage />} />
        <Route path="/rooms/:id" element={<RoomBookingPage />} />
        <Route path="/rooms/:id/book" element={<RoomBookingPage />} />
        <Route path="/halls" element={<HallsPage />} />
        <Route path="/halls/:id" element={<HallDetailsPage />} />
        <Route path="/dining" element={<DiningPage />} />
        <Route path="/facilities" element={<FacilitiesPage />} />
        <Route path="/facilities/:id" element={<FacilityDetailPage />} />
        <Route path="/offers" element={<OffersPage />} />

        {/* Auth Routes (Member 2) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Customer Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
        <Route path="/customer" element={<CustomerLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboardPage />} />
          <Route path="profile" element={<CustomerProfilePage />} />
          <Route path="room-bookings" element={<MyRoomBookings />} />
          <Route path="hall-reservations" element={<MyHallReservationsPage />} />
          <Route path="payments" element={<MyPayments />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="feedback" element={<CustomerFeedbackEnquiriesPage />} />
        </Route>
      </Route>

      {/* Staff & Admin Dashboard Routes (supports STAFF, ADMIN, and custom staff roles) */}
      <Route element={<ProtectedRoute disallowedRoles={['CUSTOMER']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<DashboardOverviewPage />} />
          <Route
            path="rooms"
            element={
              <RoleGuard requiredPermission="manageRooms">
                <RoomManagementPage />
              </RoleGuard>
            }
          />
          <Route
            path="room-bookings"
            element={
              <RoleGuard requiredPermission="manageBookings">
                <ManageRoomBookings />
              </RoleGuard>
            }
          />
          <Route
            path="payments"
            element={
              <RoleGuard requiredPermission="recordPayments">
                <ManagePayments />
              </RoleGuard>
            }
          />
          <Route
            path="halls"
            element={
              <RoleGuard requiredPermission="manageHalls">
                <ManageHallsPage />
              </RoleGuard>
            }
          />
          <Route
            path="hall-reservations"
            element={
              <RoleGuard requiredPermission="manageReservations">
                <ManageHallReservationsPage />
              </RoleGuard>
            }
          />
          <Route
            path="menus"
            element={
              <RoleGuard requiredPermission="manageMenus">
                <ManageMenusPage />
              </RoleGuard>
            }
          />
          <Route
            path="offers"
            element={
              <RoleGuard requiredPermission="manageOffers">
                <ManageOffersPage />
              </RoleGuard>
            }
          />
          <Route
            path="enquiries"
            element={
              <RoleGuard requiredPermission="manageEnquiries">
                <ManageEnquiriesPage />
              </RoleGuard>
            }
          />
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