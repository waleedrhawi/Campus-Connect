import { randomInt } from "node:crypto";
import { query, transaction } from "../db.js";
import { campusDate, HttpError } from "../utils.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const newConfirmationCode = () =>
  "CC-" +
  Array.from(
    { length: 8 },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join("");

export async function register(userId, eventId) {
  return transaction(async (connection) => {
    const [[event]] = await connection.execute(
      "SELECT event_date AS date, capacity FROM events WHERE id = ? FOR UPDATE",
      [eventId],
    );
    if (!event) throw new HttpError(404, "Event not found.");
    if (event.date < campusDate()) {
      throw new HttpError(409, "This event has already taken place.");
    }

    const [[existing]] = await connection.execute(
      "SELECT id FROM registrations WHERE user_id = ? AND event_id = ?",
      [userId, eventId],
    );
    if (existing) {
      throw new HttpError(409, "You are already registered for this event.");
    }

    const [[{ registered }]] = await connection.execute(
      "SELECT COUNT(*) AS registered FROM registrations WHERE event_id = ?",
      [eventId],
    );
    if (registered >= event.capacity) {
      throw new HttpError(409, "Sorry, this event is full.");
    }

    const confirmationCode = newConfirmationCode();
    const [{ insertId }] = await connection.execute(
      "INSERT INTO registrations (user_id, event_id, confirmation_code) VALUES (?, ?, ?)",
      [userId, eventId, confirmationCode],
    );
    return { id: insertId, confirmationCode };
  });
}

export async function findForUser(userId, eventId) {
  const [row] = await query(
    `SELECT id, confirmation_code AS confirmationCode
     FROM registrations WHERE user_id = ? AND event_id = ?`,
    [userId, eventId],
  );
  return row ?? null;
}

export async function listForUser(userId) {
  const rows = await query(
    `SELECT r.id, r.confirmation_code AS confirmationCode, r.checked_in AS checkedIn,
            e.id AS eventId, e.title, c.name AS category, e.event_date AS date,
            TIME_FORMAT(e.start_time, '%H:%i') AS time, e.venue
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     JOIN categories c ON c.id = e.category_id
     WHERE r.user_id = ?
     ORDER BY e.event_date, e.start_time`,
    [userId],
  );
  const today = campusDate();
  return rows.map((r) => ({
    ...r,
    checkedIn: !!r.checkedIn,
    isPast: r.date < today,
  }));
}

export async function listForEvent(eventId) {
  const rows = await query(
    `SELECT r.id, r.confirmation_code AS confirmationCode, r.checked_in AS checkedIn,
            r.created_at AS registeredAt, u.full_name AS fullName, u.email,
            u.student_id AS studentId, u.department
     FROM registrations r
     JOIN users u ON u.id = r.user_id
     WHERE r.event_id = ?
     ORDER BY u.full_name`,
    [eventId],
  );
  return rows.map((r) => ({ ...r, checkedIn: !!r.checkedIn }));
}

export async function setCheckedIn(id, checkedIn) {
  await query("UPDATE registrations SET checked_in = ? WHERE id = ?", [
    checkedIn ? 1 : 0,
    id,
  ]);
  const [row] = await query("SELECT id FROM registrations WHERE id = ?", [id]);
  return !!row;
}

export async function remove(id, userId = null) {
  const { affectedRows } = userId
    ? await query("DELETE FROM registrations WHERE id = ? AND user_id = ?", [
        id,
        userId,
      ])
    : await query("DELETE FROM registrations WHERE id = ?", [id]);
  return affectedRows > 0;
}
