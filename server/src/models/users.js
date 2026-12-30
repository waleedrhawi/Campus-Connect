import bcrypt from "bcryptjs";
import { query } from "../db.js";

const PUBLIC_COLUMNS = `
  u.id, u.full_name AS fullName, u.email, u.role,
  u.student_id AS studentId, u.department, u.created_at AS createdAt`;

export async function findById(id) {
  const [user] = await query(
    `SELECT ${PUBLIC_COLUMNS} FROM users u WHERE u.id = ?`,
    [id],
  );
  return user ?? null;
}

export async function findByCredentials(email, password) {
  const [row] = await query(
    "SELECT id, password_hash AS hash FROM users WHERE email = ?",
    [email],
  );
  if (!row || !(await bcrypt.compare(password, row.hash))) return null;
  return findById(row.id);
}

export async function create({
  fullName,
  email,
  password,
  role = "student",
  studentId = null,
  department = null,
}) {
  const hash = await bcrypt.hash(password, 10);
  const { insertId } = await query(
    `INSERT INTO users (full_name, email, password_hash, role, student_id, department)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [fullName, email, hash, role, studentId, department],
  );
  return findById(insertId);
}

export async function updateProfile(id, { fullName, department }) {
  await query("UPDATE users SET full_name = ?, department = ? WHERE id = ?", [
    fullName,
    department,
    id,
  ]);
  return findById(id);
}

export const list = () =>
  query(
    `SELECT ${PUBLIC_COLUMNS},
            (SELECT COUNT(*) FROM registrations r WHERE r.user_id = u.id) AS registrations
     FROM users u
     ORDER BY u.created_at DESC, u.id DESC`,
  );

export async function setRole(id, role) {
  await query("UPDATE users SET role = ? WHERE id = ?", [role, id]);
  return findById(id);
}

export async function remove(id) {
  const { affectedRows } = await query("DELETE FROM users WHERE id = ?", [id]);
  return affectedRows > 0;
}
