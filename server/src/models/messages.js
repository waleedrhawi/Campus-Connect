import { query } from "../db.js";

export const create = ({ userId, name, email, subject, message }) =>
  query(
    `INSERT INTO contact_messages (user_id, name, email, subject, message)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, name, email, subject, message],
  );

export async function list() {
  const rows = await query(
    `SELECT id, name, email, subject, message, is_read AS isRead, created_at AS createdAt
     FROM contact_messages ORDER BY is_read, created_at DESC, id DESC`,
  );
  return rows.map((m) => ({ ...m, isRead: !!m.isRead }));
}

export async function setRead(id, isRead) {
  await query("UPDATE contact_messages SET is_read = ? WHERE id = ?", [
    isRead ? 1 : 0,
    id,
  ]);
  const [row] = await query("SELECT id FROM contact_messages WHERE id = ?", [
    id,
  ]);
  return !!row;
}

export async function remove(id) {
  const { affectedRows } = await query(
    "DELETE FROM contact_messages WHERE id = ?",
    [id],
  );
  return affectedRows > 0;
}
