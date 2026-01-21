// services/user.server.js
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// --- VALIDATION HELPER ---
export function validateUser(data) {
  const errors = {};
  if (!data.name || data.name.length < 2) errors.name = "Name must be at least 2 characters.";
  if (!data.email || !data.email.includes('@')) errors.email = "Invalid email address.";
  if (!data.roleId) errors.roleId = "Role is required.";
  return errors;
}

// --- CRUD OPERATIONS ---

// 1. GET ALL
export const getUsers = async () => {
  return await prisma.user.findMany({
    include: { role: true },
    orderBy: { createdAt: 'desc' }
  });
};

// 2. CREATE
export const createUser = async (data) => {
  return await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      status: data.status || 'Active',
      role: { connect: { id: parseInt(data.roleId) } }
    }
  });
};

// 3. UPDATE
export const updateUser = async (id, data) => {
  return await prisma.user.update({
    where: { id: parseInt(id) },
    data: {
      name: data.name,
      email: data.email,
      status: data.status,
      role: { connect: { id: parseInt(data.roleId) } }
    }
  });
};

// 4. DELETE
export const deleteUser = async (id) => {
  return await prisma.user.delete({
    where: { id: parseInt(id) }
  });
};