const prisma = require('../config/db');
const { ROLES } = require('../constants');
const { AppError } = require('../utils/apiResponse');

const CORE_ROLE_NAMES = new Set([ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN]);

const ROLE_SELECT = {
  id: true,
  name: true,
  description: true,
  permissions: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      users: true,
    },
  },
};

function formatRole(role) {
  const { _count, ...rest } = role;
  return {
    ...rest,
    userCount: _count?.users ?? 0,
    isCoreRole: CORE_ROLE_NAMES.has(role.name),
  };
}

async function listRoles() {
  const roles = await prisma.role.findMany({
    select: ROLE_SELECT,
    orderBy: { id: 'asc' },
  });
  return roles.map(formatRole);
}

async function getRoleById(id) {
  const role = await prisma.role.findUnique({
    where: { id },
    select: ROLE_SELECT,
  });
  if (!role) {
    throw new AppError('Role not found.', 404);
  }
  return formatRole(role);
}

async function createRole(data) {
  const existing = await prisma.role.findUnique({
    where: { name: data.name },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(`Role "${data.name}" already exists.`, 409);
  }

  const created = await prisma.role.create({
    data: {
      name: data.name,
      description: data.description,
      permissions: data.permissions,
    },
    select: ROLE_SELECT,
  });

  return formatRole(created);
}

async function updateRole(id, data) {
  const existing = await prisma.role.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!existing) {
    throw new AppError('Role not found.', 404);
  }

  if (data.name !== undefined && data.name !== existing.name) {
    if (CORE_ROLE_NAMES.has(existing.name)) {
      throw new AppError(`Core role "${existing.name}" cannot be renamed.`, 400);
    }
    const conflict = await prisma.role.findUnique({
      where: { name: data.name },
      select: { id: true },
    });
    if (conflict) {
      throw new AppError(`Role "${data.name}" already exists.`, 409);
    }
  }

  if (existing.name === ROLES.ADMIN && data.permissions !== undefined && data.permissions.all !== true) {
    throw new AppError('ADMIN role must retain full permissions (all: true).', 400);
  }

  const updated = await prisma.role.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.permissions !== undefined ? { permissions: data.permissions } : {}),
    },
    select: ROLE_SELECT,
  });

  return formatRole(updated);
}

async function deleteRole(id) {
  const existing = await prisma.role.findUnique({
    where: { id },
    select: ROLE_SELECT,
  });
  if (!existing) {
    throw new AppError('Role not found.', 404);
  }

  if (CORE_ROLE_NAMES.has(existing.name)) {
    throw new AppError(`Core role "${existing.name}" cannot be deleted.`, 400);
  }

  if ((existing._count?.users ?? 0) > 0) {
    throw new AppError('Cannot delete a role that is still assigned to users.', 409);
  }

  await prisma.role.delete({ where: { id } });
  return { id };
}

module.exports = {
  listRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
};
