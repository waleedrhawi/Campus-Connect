import { query, transaction } from "../db.js";
import { campusDate, HttpError } from "../utils.js";

const SELECT_EVENTS = `
  SELECT e.id, e.title, c.name AS category, e.category_id AS categoryId,
         e.event_date AS date, TIME_FORMAT(e.start_time, '%H:%i') AS time,
         e.venue, e.description, e.capacity,
         (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered
  FROM events e
  JOIN categories c ON c.id = e.category_id`;

export const listUpcoming = () =>
  query(
    `${SELECT_EVENTS} WHERE e.event_date >= ? ORDER BY e.event_date, e.start_time`,
    [campusDate()],
  );

export const listAll = () =>
  query(`${SELECT_EVENTS} ORDER BY e.event_date DESC, e.start_time DESC`);

export async function findById(id) {
  const [event] = await query(`${SELECT_EVENTS} WHERE e.id = ?`, [id]);
  if (!event) return null;
  const schedule = await query(
    `SELECT TIME_FORMAT(item_time, '%H:%i') AS time, item
     FROM event_schedule WHERE event_id = ? ORDER BY item_time, id`,
    [id],
  );
  return { ...event, isPast: event.date < campusDate(), schedule };
}

async function findCategoryId(connection, name) {
  const [[category]] = await connection.execute(
    "SELECT id FROM categories WHERE name = ?",
    [name],
  );
  if (!category) throw new HttpError(400, "Please choose a valid category.");
  return category.id;
}

async function insertSchedule(connection, eventId, schedule) {
  for (const { time, item } of schedule) {
    await connection.execute(
      "INSERT INTO event_schedule (event_id, item_time, item) VALUES (?, ?, ?)",
      [eventId, time, item],
    );
  }
}

export async function create(event, createdBy) {
  const id = await transaction(async (connection) => {
    const categoryId = await findCategoryId(connection, event.category);
    const [{ insertId }] = await connection.execute(
      `INSERT INTO events
         (title, category_id, event_date, start_time, venue, description, capacity, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        event.title,
        categoryId,
        event.date,
        event.time,
        event.venue,
        event.description,
        event.capacity,
        createdBy,
      ],
    );
    await insertSchedule(connection, insertId, event.schedule);
    return insertId;
  });
  return findById(id);
}

export async function update(id, event) {
  await transaction(async (connection) => {
    const [[existing]] = await connection.execute(
      "SELECT id FROM events WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!existing) throw new HttpError(404, "Event not found.");

    const [[{ registered }]] = await connection.execute(
      "SELECT COUNT(*) AS registered FROM registrations WHERE event_id = ?",
      [id],
    );
    if (event.capacity < registered) {
      throw new HttpError(
        409,
        `Capacity cannot be lower than the ${registered} people already registered.`,
      );
    }

    const categoryId = await findCategoryId(connection, event.category);
    await connection.execute(
      `UPDATE events
       SET title = ?, category_id = ?, event_date = ?, start_time = ?,
           venue = ?, description = ?, capacity = ?
       WHERE id = ?`,
      [
        event.title,
        categoryId,
        event.date,
        event.time,
        event.venue,
        event.description,
        event.capacity,
        id,
      ],
    );
    await connection.execute("DELETE FROM event_schedule WHERE event_id = ?", [
      id,
    ]);
    await insertSchedule(connection, id, event.schedule);
  });
  return findById(id);
}

export async function remove(id) {
  const { affectedRows } = await query("DELETE FROM events WHERE id = ?", [id]);
  return affectedRows > 0;
}
