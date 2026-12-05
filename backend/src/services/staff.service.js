const prisma = require('../config/db');
const { ROLES } = require('../constants');
const { AppError } = require('../utils/apiResponse');
const { hashPassword } = require('../utils/password');

const STAFF_SELECT = {
  id: true,
  userId: true,
  employeeCode: true,
  firstName: true,
  lastName: true,
  phone: true,
  department: true,
  position: true,
  joinedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      role: {
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
        },
      },
    },
  },
};

function formatStaff(record) {
  return {
    id: record.id,
    userId: record.userId,
    employeeCode: record.employeeCode,
    firstName: record.firstName,
    lastName: record.lastName,
    phone: record.phone,
    department: record.department,
    position: record.position,
    joinedAt: record.joinedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    email: record.user.email,
    isActive: record.user.isActive,
    lastLoginAt: record.user.lastLoginAt,
    role: record.user.role,
  };
}

async function verifyStaffAssignableRole(roleId) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: { id: true, name: true },
  });
  if (!role) {
    throw new AppError('Assigned role does not exist.', 404);
  }
  if (role.name === ROLES.CUSTOMER) {
    throw new AppError('Cannot assign CUSTOMER role to a staff account.', 400);
  }
  return role;
}

async function listStaff(filters = {}) {
  const where = {};

  if (filters.department) {
    where.department = { equals: filters.department, mode: 'insensitive' };
  }

  const userWhere = {};
  if (filters.roleId !== undefined) {
    userWhere.roleId = filters.roleId;
  }
  if (filters.isActive !== undefined) {
    userWhere.isActive = filters.isActive;
  }
  if (Object.keys(userWhere).length > 0) {
    where.user = userWhere;
  }

  if (filters.search) {
    where.OR = [
      { firstName: { contains: filters.search, mode: 'insensitive' } },
      { lastName: { contains: filters.search, mode: 'insensitive' } },
      { employeeCode: { contains: filters.search, mode: 'insensitive' } },
      { department: { contains: filters.search, mode: 'insensitive' } },
      { position: { contains: filters.search, mode: 'insensitive' } },
      { user: { email: { contains: filters.search, mode: 'insensitive' } } },
    ];
  }

  const rows = await prisma.staff.findMany({
    where,
    select: STAFF_SELECT,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  return rows.map(formatStaff);
}

async function getStaffById(id) {
  const record = await prisma.staff.findUnique({
    where: { id },
    select: STAFF_SELECT,
  });
  if (!record) {
    throw new AppError('Staff member not found.', 404);
  }
  return formatStaff(record);
}

async function createStaff(data) {
  await verifyStaffAssignableRole(data.roleId);

  const [existingEmail, existingCode] = await Promise.all([
    prisma.user.findUnique({ where: { email: data.email }, select: { id: true } }),
    prisma.staff.findUnique({ where: { employeeCode: data.employeeCode }, select: { id: true } }),
  ]);

  if (existingEmail) {
    throw new AppError('An account with this email already exists.', 409);
  }
  if (existingCode) {
    throw new AppError(`Employee code "${data.employeeCode}" is already in use.`, 409);
  }

  const passwordHash = await hashPassword(data.password);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        roleId: data.roleId,
        isActive: data.isActive,
        staff: {
          create: {
            employeeCode: data.employeeCode,
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            department: data.department,
            position: data.position,
            joinedAt: data.joinedAt,
          },
        },
      },
      select: {
        staff: {
          select: STAFF_SELECT,
        },
      },
    });

    return user.staff;
  });

  return formatStaff(created);
}

async function updateStaff(id, data, actingUserId) {
  const existing = await prisma.staff.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      employeeCode: true,
      user: {
        select: {
          email: true,
          roleId: true,
          role: { select: { name: true } },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Staff member not found.', 404);
  }

  if (existing.userId === actingUserId && data.isActive === false) {
    throw new AppError('You cannot deactivate your own account.', 400);
  }

  if (data.roleId !== undefined) {
    const nextRole = await verifyStaffAssignableRole(data.roleId);
    if (
      existing.userId === actingUserId &&
      existing.user.role.name === ROLES.ADMIN &&
      nextRole.name !== ROLES.ADMIN
    ) {
      throw new AppError('You cannot remove your own ADMIN role.', 400);
    }
  }

  if (data.email !== undefined && data.email !== existing.user.email) {
    const emailConflict = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (emailConflict) {
      throw new AppError('An account with this email already exists.', 409);
    }
  }

  if (data.employeeCode !== undefined && data.employeeCode !== existing.employeeCode) {
    const codeConflict = await prisma.staff.findUnique({
      where: { employeeCode: data.employeeCode },
      select: { id: true },
    });
    if (codeConflict) {
      throw new AppError(`Employee code "${data.employeeCode}" is already in use.`, 409);
    }
  }

  const userUpdate = {};
  if (data.email !== undefined) userUpdate.email = data.email;
  if (data.roleId !== undefined) userUpdate.roleId = data.roleId;
  if (data.isActive !== undefined) userUpdate.isActive = data.isActive;

  const staffUpdate = {};
  if (data.employeeCode !== undefined) staffUpdate.employeeCode = data.employeeCode;
  if (data.firstName !== undefined) staffUpdate.firstName = data.firstName;
  if (data.lastName !== undefined) staffUpdate.lastName = data.lastName;
  if (data.phone !== undefined) staffUpdate.phone = data.phone;
  if (data.department !== undefined) staffUpdate.department = data.department;
  if (data.position !== undefined) staffUpdate.position = data.position;
  if (data.joinedAt !== undefined) staffUpdate.joinedAt = data.joinedAt;

  const updated = await prisma.$transaction(async (tx) => {
    if (Object.keys(userUpdate).length > 0) {
      await tx.user.update({
        where: { id: existing.userId },
        data: userUpdate,
      });
    }

    return tx.staff.update({
      where: { id },
      data: staffUpdate,
      select: STAFF_SELECT,
    });
  });

  return formatStaff(updated);
}

async function resetStaffPassword(id, password) {
  const existing = await prisma.staff.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!existing) {
    throw new AppError('Staff member not found.', 404);
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.update({
    where: { id: existing.userId },
    data: { passwordHash },
  });

  return { id: existing.id, userId: existing.userId };
}

module.exports = {
  listStaff,
  getStaffById,
  createStaff,
  updateStaff,
  resetStaffPassword,
};
