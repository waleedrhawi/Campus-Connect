import { Router } from "express";
import { query } from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import { numericId, validateBody } from "../middleware/validate.js";
import * as events from "../models/events.js";
import * as messages from "../models/messages.js";
import * as users from "../models/users.js";
import { readSchema, roleSchema } from "../schemas.js";
import { campusDate, HttpError } from "../utils.js";

const router = Router();
router.param("id", numericId);
router.use(requireAdmin);

router.get("/stats", async (req, res) => {
  const [totals] = await query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE role = 'student')          AS students,
       (SELECT COUNT(*) FROM events WHERE event_date >= ?)          AS upcomingEvents,
       (SELECT COUNT(*) FROM registrations)                         AS registrations,
       (SELECT COUNT(*) FROM contact_messages WHERE is_read = FALSE) AS unreadMessages`,
    [campusDate()],
  );
  const byCategory = await query(
    `SELECT c.name AS category, COUNT(DISTINCT e.id) AS events, COUNT(r.id) AS registrations
     FROM categories c
     LEFT JOIN events e ON e.category_id = c.id
     LEFT JOIN registrations r ON r.event_id = e.id
     GROUP BY c.id, c.name
     ORDER BY registrations DESC, c.name`,
  );
  const recent = await query(
    `SELECT r.id, u.full_name AS fullName, e.id AS eventId, e.title,
            r.created_at AS registeredAt
     FROM registrations r
     JOIN users u ON u.id = r.user_id
     JOIN events e ON e.id = r.event_id
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT 5`,
  );
  res.json({ totals, byCategory, recent });
});

router.get("/events", async (req, res) => {
  res.json(await events.listAll());
});

router.get("/users", async (req, res) => {
  res.json(await users.list());
});

function notYourself(req, res, next) {
  if (Number(req.params.id) === req.user.id) {
    throw new HttpError(409, "You cannot change or delete your own account here.");
  }
  next();
}

router.patch(
  "/users/:id",
  notYourself,
  validateBody(roleSchema),
  async (req, res) => {
    const user = await users.setRole(req.params.id, req.body.role);
    if (!user) throw new HttpError(404, "User not found.");
    res.json(user);
  },
);

router.delete("/users/:id", notYourself, async (req, res) => {
  if (!(await users.remove(req.params.id))) {
    throw new HttpError(404, "User not found.");
  }
  res.status(204).end();
});

router.get("/messages", async (req, res) => {
  res.json(await messages.list());
});

router.patch("/messages/:id", validateBody(readSchema), async (req, res) => {
  const { isRead } = req.body;
  if (!(await messages.setRead(req.params.id, isRead))) {
    throw new HttpError(404, "Message not found.");
  }
  res.json({ isRead });
});

router.delete("/messages/:id", async (req, res) => {
  if (!(await messages.remove(req.params.id))) {
    throw new HttpError(404, "Message not found.");
  }
  res.status(204).end();
});

export default router;
