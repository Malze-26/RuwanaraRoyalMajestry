import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, KeyRound, Plus, Search, Shield, Trash2, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { staffApi } from '../../api/staffApi';
import { roleApi } from '../../api/roleApi';
import { extractApiError } from '../../api/reportApi';
import { useAuth } from '../../hooks/useAuth';
import { PERMISSION_LABELS, formatDateShort } from '../../utils/dashboardFormat';

const STAFF_POSITIONS = [
  'General Manager',
  'Hotel Manager',
  'Front Office Manager',
  'Receptionist',
  'Reservation Officer',
  'Accountant / Cashier',
  'Event Coordinator',
  'Food & Beverage Manager',
  'Restaurant Supervisor',
  'Housekeeping Supervisor',
  'Marketing Executive',
  'System Administrator',
];

const EMPTY_STAFF_FORM = {
  email: '',
  password: '',
  employeeCode: '',
  firstName: '',
  lastName: '',
  phone: '',
  department: '',
  position: '',
  joinedAt: '',
  roleId: '',
  isActive: true,
};

export default function ManageStaffPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('staff');
  const [staffList, setStaffList] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissionKeys, setPermissionKeys] = useState(Object.keys(PERMISSION_LABELS));
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Staff modal state
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM);
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffFormError, setStaffFormError] = useState('');
  const [savingStaff, setSavingStaff] = useState(false);

  // Password reset modal state
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Role modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '', permissions: {} });
  const [roleFormError, setRoleFormError] = useState('');
  const [savingRole, setSavingRole] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [staffRes, roleRes] = await Promise.all([staffApi.getAll(), roleApi.getAll()]);
      setStaffList(staffRes.data?.data?.staff || []);
      setRoles(roleRes.data?.data?.roles || []);
      if (Array.isArray(roleRes.data?.data?.permissionKeys)) {
        setPermissionKeys(roleRes.data.data.permissionKeys);
      }
    } catch (err) {
      setBanner({ type: 'error', text: extractApiError(err, 'Failed to load staff and roles.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const assignableRoles = useMemo(
    () => roles.filter((r) => r.name !== 'CUSTOMER'),
    [roles]
  );

  const positionOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...STAFF_POSITIONS,
            ...staffList.map((s) => s.position).filter(Boolean),
            staffForm.position,
          ].filter(Boolean)
        )
      ),
    [staffList, staffForm.position]
  );

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffList.filter((item) => {
      if (roleFilter && String(item.role?.id) !== roleFilter) return false;
      if (statusFilter === 'active' && !item.isActive) return false;
      if (statusFilter === 'inactive' && item.isActive) return false;
      if (!q) return true;
      return (
        item.firstName.toLowerCase().includes(q) ||
        item.lastName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.employeeCode.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q)
      );
    });
  }, [staffList, search, roleFilter, statusFilter]);

  const openCreateStaff = () => {
    const defaultStaffRole = assignableRoles.find((r) => r.name === 'STAFF') || assignableRoles[0];
    setEditingStaff(null);
    setStaffForm({
      ...EMPTY_STAFF_FORM,
      roleId: defaultStaffRole ? String(defaultStaffRole.id) : '',
    });
    setShowStaffPassword(false);
    setStaffFormError('');
    setStaffModalOpen(true);
  };

  const openEditStaff = (member) => {
    setEditingStaff(member);
    setStaffForm({
      email: member.email || '',
      password: '',
      employeeCode: member.employeeCode || '',
      firstName: member.firstName || '',
      lastName: member.lastName || '',
      phone: member.phone || '',
      department: member.department || '',
      position: member.position || '',
      joinedAt: member.joinedAt ? formatDateShort(member.joinedAt) : '',
      roleId: member.role?.id ? String(member.role.id) : '',
      isActive: Boolean(member.isActive),
    });
    setStaffFormError('');
    setStaffModalOpen(true);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    setSavingStaff(true);
    setStaffFormError('');

    try {
      const basePayload = {
        email: staffForm.email,
        employeeCode: staffForm.employeeCode,
        firstName: staffForm.firstName,
        lastName: staffForm.lastName,
        phone: staffForm.phone,
        department: staffForm.department,
        position: staffForm.position,
        joinedAt: staffForm.joinedAt || null,
        roleId: Number(staffForm.roleId),
        isActive: staffForm.isActive,
      };

      if (editingStaff) {
        await staffApi.update(editingStaff.id, basePayload);
        setBanner({ type: 'success', text: 'Staff account updated successfully.' });
      } else {
        await staffApi.create({ ...basePayload, password: staffForm.password });
        setBanner({ type: 'success', text: 'New staff account created successfully.' });
      }

      setStaffModalOpen(false);
      await loadData();
    } catch (err) {
      setStaffFormError(extractApiError(err, 'Failed to save staff account.'));
    } finally {
      setSavingStaff(false);
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await staffApi.update(member.id, { isActive: !member.isActive });
      setBanner({
        type: 'success',
        text: `${member.firstName} ${member.lastName} is now ${!member.isActive ? 'active' : 'inactive'}.`,
      });
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: extractApiError(err, 'Failed to update account status.') });
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!passwordTarget) return;
    setPasswordError('');
    try {
      await staffApi.resetPassword(passwordTarget.id, newPassword);
      setBanner({
        type: 'success',
        text: `Password updated for ${passwordTarget.firstName} ${passwordTarget.lastName}.`,
      });
      setPasswordTarget(null);
      setNewPassword('');
    } catch (err) {
      setPasswordError(extractApiError(err, 'Failed to update password.'));
    }
  };

  const openCreateRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', description: '', permissions: {} });
    setRoleFormError('');
    setRoleModalOpen(true);
  };

  const openEditRole = (role) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      description: role.description || '',
      permissions: { ...(role.permissions || {}) },
    });
    setRoleFormError('');
    setRoleModalOpen(true);
  };

  const toggleRolePerm = (key) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [key]: !prev.permissions[key],
      },
    }));
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    setSavingRole(true);
    setRoleFormError('');
    try {
      const payload = {
        description: roleForm.description,
        permissions: roleForm.permissions,
      };
      if (!editingRole || !editingRole.isCoreRole) {
        payload.name = roleForm.name;
      }

      if (editingRole) {
        await roleApi.update(editingRole.id, payload);
        setBanner({ type: 'success', text: `Role "${roleForm.name}" updated.` });
      } else {
        await roleApi.create({ ...payload, name: roleForm.name });
        setBanner({ type: 'success', text: `Role "${roleForm.name}" created.` });
      }

      setRoleModalOpen(false);
      await loadData();
    } catch (err) {
      setRoleFormError(extractApiError(err, 'Failed to save role.'));
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (role) => {
    if (!window.confirm(`Delete role "${role.name}"?`)) return;
    try {
      await roleApi.remove(role.id);
      setBanner({ type: 'success', text: `Role "${role.name}" deleted.` });
      await loadData();
    } catch (err) {
      setBanner({ type: 'error', text: extractApiError(err, 'Failed to delete role.') });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Staff &amp; Role Management</h1>
          <p className="text-sm text-stone-500">
            Provision staff accounts, assign roles, and configure dashboard permissions
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'staff' ? (
            <button
              type="button"
              onClick={openCreateStaff}
              className="inline-flex items-center gap-1.5 rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Staff Member</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateRole}
              className="inline-flex items-center gap-1.5 rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800"
            >
              <Plus className="h-4 w-4" />
              <span>Create Role</span>
            </button>
          )}
        </div>
      </div>

      {banner.text && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-stone-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('staff')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === 'staff' ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 hover:bg-stone-100'
          }`}
        >
          Staff Directory ({staffList.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            activeTab === 'roles' ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 hover:bg-stone-100'
          }`}
        >
          Roles &amp; Permissions ({roles.length})
        </button>
      </div>

      {activeTab === 'staff' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, employee code, department..."
                className="w-full rounded-lg border border-stone-300 py-1.5 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            >
              <option value="">All Roles</option>
              {assignableRoles.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-900 text-xs uppercase text-stone-100">
                <tr>
                  <th className="px-4 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">Department / Position</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                      Loading staff directory...
                    </td>
                  </tr>
                ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                      No matching staff members found.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((member) => {
                    const isSelf = currentUser?.id === member.userId;
                    return (
                      <tr key={member.id} className="hover:bg-stone-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-stone-900">
                            {member.firstName} {member.lastName}{' '}
                            <span className="font-mono text-xs font-normal text-stone-500">
                              ({member.employeeCode})
                            </span>
                          </p>
                          <p className="text-xs text-stone-500">{member.email} · {member.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-stone-800">{member.position}</p>
                          <p className="text-xs text-stone-500">{member.department}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-800">
                            {member.role?.name}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              member.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            {member.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td className="space-x-3 whitespace-nowrap px-4 py-3 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => openEditStaff(member)}
                            className="text-royal-700 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPasswordTarget(member);
                              setNewPassword('');
                              setShowResetPassword(false);
                              setPasswordError('');
                            }}
                            className="inline-flex items-center gap-1 text-stone-700 hover:underline"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>Password</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(member)}
                            title={isSelf ? 'You cannot deactivate your own account' : ''}
                            className={`inline-flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-40 ${
                              member.isActive ? 'text-rose-700 hover:underline' : 'text-emerald-700 hover:underline'
                            }`}
                          >
                            {member.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                            <span>{member.isActive ? 'Deactivate' : 'Activate'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => {
            const enabledPerms = Object.entries(role.permissions || {})
              .filter(([, v]) => v === true)
              .map(([k]) => k);
            return (
              <div key={role.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-royal-700" />
                      <h3 className="text-base font-bold text-stone-900">{role.name}</h3>
                      {role.isCoreRole && (
                        <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          Core Role
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">{role.description || 'No description'}</p>
                    <p className="mt-1 text-xs font-medium text-stone-700">
                      Assigned users: {role.userCount ?? 0}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditRole(role)}
                      className="rounded-md border border-stone-300 px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      Edit Permissions
                    </button>
                    {!role.isCoreRole && (role.userCount ?? 0) === 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(role)}
                        className="rounded-md border border-rose-200 p-1.5 text-rose-700 hover:bg-rose-50"
                        title="Delete role"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {enabledPerms.length === 0 ? (
                    <span className="text-xs text-stone-400">No permissions enabled</span>
                  ) : (
                    enabledPerms.map((perm) => (
                      <span
                        key={perm}
                        className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                      >
                        {PERMISSION_LABELS[perm] || perm}
                      </span>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Staff Modal */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="text-lg font-bold text-stone-900">
                {editingStaff ? 'Edit Staff Account' : 'Add New Staff Account'}
              </h2>
              <button type="button" onClick={() => setStaffModalOpen(false)}>
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            {staffFormError && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{staffFormError}</p>
            )}

            <form onSubmit={handleSaveStaff} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">First Name *</label>
                <input
                  required
                  value={staffForm.firstName}
                  onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Last Name *</label>
                <input
                  required
                  value={staffForm.lastName}
                  onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Work Email *</label>
                <input
                  type="email"
                  required
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Employee Code *</label>
                <input
                  required
                  placeholder="EMP-002"
                  value={staffForm.employeeCode}
                  onChange={(e) => setStaffForm({ ...staffForm, employeeCode: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              {!editingStaff && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-700">
                    Initial Login Password * (min 8 chars, include letter &amp; number)
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showStaffPassword ? 'text' : 'password'}
                      required
                      value={staffForm.password}
                      onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                      className="w-full rounded-lg border border-stone-300 py-2 pl-3 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStaffPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600"
                      aria-label={showStaffPassword ? 'Hide password' : 'Show password'}
                    >
                      {showStaffPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-stone-700">Phone *</label>
                <input
                  required
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Role *</label>
                <select
                  required
                  value={staffForm.roleId}
                  onChange={(e) => setStaffForm({ ...staffForm, roleId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                >
                  <option value="">Select Role</option>
                  {assignableRoles.map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Department *</label>
                <input
                  required
                  placeholder="Front Office"
                  value={staffForm.department}
                  onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Position *</label>
                <select
                  required
                  value={staffForm.position}
                  onChange={(e) => setStaffForm({ ...staffForm, position: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                >
                  <option value="">Select Position</option>
                  {positionOptions.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Joined Date</label>
                <input
                  type="date"
                  value={staffForm.joinedAt}
                  onChange={(e) => setStaffForm({ ...staffForm, joinedAt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input
                  id="staff-active"
                  type="checkbox"
                  checked={staffForm.isActive}
                  onChange={(e) => setStaffForm({ ...staffForm, isActive: e.target.checked })}
                  disabled={editingStaff?.userId === currentUser?.id}
                  className="h-4 w-4 rounded border-stone-300"
                />
                <label htmlFor="staff-active" className="text-sm text-stone-700">
                  Account Active
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-200 pt-4 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {savingStaff ? 'Saving...' : editingStaff ? 'Save Changes' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {passwordTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="text-lg font-bold text-stone-900">
                Reset Password — {passwordTarget.firstName} {passwordTarget.lastName}
              </h2>
              <button type="button" onClick={() => setPasswordTarget(null)}>
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>
            {passwordError && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{passwordError}</p>
            )}
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  New Password * (min 8 chars, include letter &amp; number)
                </label>
                <div className="relative mt-1">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 py-2 pl-3 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600"
                    aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                  >
                    {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordTarget(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Role Modal */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="text-lg font-bold text-stone-900">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Staff Role'}
              </h2>
              <button type="button" onClick={() => setRoleModalOpen(false)}>
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            {roleFormError && (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{roleFormError}</p>
            )}

            <form onSubmit={handleSaveRole} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700">Role Name *</label>
                <input
                  required
                  disabled={Boolean(editingRole?.isCoreRole)}
                  placeholder="RECEPTIONIST"
                  value={roleForm.name}
                  onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm disabled:bg-stone-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Description</label>
                <input
                  value={roleForm.description}
                  onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase text-stone-600">Permissions</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {permissionKeys.map((key) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm hover:bg-stone-50"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(roleForm.permissions[key])}
                        onChange={() => toggleRolePerm(key)}
                        className="h-4 w-4 rounded border-stone-300"
                      />
                      <span className="text-stone-800">{PERMISSION_LABELS[key] || key}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-200 pt-4">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRole}
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {savingRole ? 'Saving...' : 'Save Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
