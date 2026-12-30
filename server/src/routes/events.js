import { Router } from "express";
import { optionalAuth, requireAdmin } from "../middleware/auth.js";
import { numericId, validateBody } from "../middleware/validate.js";
import * as events from "../models/events.js";
import * as registrations from "../models/registrations.js";
import { eventSchema } from "../schemas.js";
import { HttpError } from "../utils.js";

const router = Router();
router.param("id", numericId);

router.get("/", async (req, res) => {
  res.json(await events.listUpcoming());
});

router.get("/:id", optionalAuth, async (req, res) => {
  const event = await events.findById(req.params.id);
  if (!event) throw new HttpError(404, "Event not found.");
  const myRegistration = req.user
    ? await registrations.findForUser(req.user.id, event.id)
    : null;
  res.json({ ...event, myRegistration });
});

router.post(
  "/",
  requireAdmin,
  validateBody(eventSchema),
  async (req, res) => {
    res.status(201).json(await events.create(req.body, req.user.id));
  },
);

router.put(
  "/:id",
  requireAdmin,
  validateBody(eventSchema),
  async (req, res) => {
    res.json(await events.update(req.params.id, req.body));
  },
);

router.delete("/:id", requireAdmin, async (req, res) => {
  if (!(await events.remove(req.params.id))) {
    throw new HttpError(404, "Event not found.");
  }
  res.status(204).end();
});

router.get("/:id/registrations", requireAdmin, async (req, res) => {
  const event = await events.findById(req.params.id);
  if (!event) throw new HttpError(404, "Event not found.");
  res.json({ event, attendees: await registrations.listForEvent(event.id) });
});

export default router;
