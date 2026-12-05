import { Link, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function hasStaffPermission(user, requiredPermission) {
  if (!user || !user.role) return false;
  if (user.role.name === 'CUSTOMER') return false;
  if (!requiredPermission) return true;

  const permissions = user.role.permissions || {};
  if (user.role.name === 'ADMIN' || permissions.all === true) {
    return true;
  }

  if (requiredPermission === 'manageOffers' && user.role.name === 'STAFF' && permissions.manageOffers === undefined) {
    return true;
  }

  return permissions[requiredPermission] === true;
}

export default function RoleGuard({ requiredPermission, allowedRoles = [], children }) {
  const { user } = useAuth();
  const roleName = user?.role?.name;

  const roleAllowed = allowedRoles.length === 0 || allowedRoles.includes(roleName);
  const permissionAllowed = hasStaffPermission(user, requiredPermission);

  if (!roleAllowed || !permissionAllowed) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-stone-900">Access Restricted</h2>
        <p className="mt-2 text-sm text-stone-600">
          Your current role (<strong>{roleName || 'UNKNOWN'}</strong>) does not have permission to view this section.
        </p>
        <Link
          to="/staff"
          className="mt-5 inline-flex items-center rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800"
        >
          Back to Dashboard Overview
        </Link>
      </div>
    );
  }

  return children || <Outlet />;
}
