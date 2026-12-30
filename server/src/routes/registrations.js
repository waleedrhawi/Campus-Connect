import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { numericId, validateBody } from "../middleware/validate.js";
import * as registrations from "../models/registrations.js";
import { checkInSchema, registrationSchema } from "../schemas.js";
import { HttpError } from "../utils.js";

const router = Router();
router.param("id", numericId);
router.use(requireAuth);

router.get("/mine", async (req, res) => {
  res.json(await registrations.listForUser(req.user.id));
});

router.post("/", validateBody(registrationSchema), async (req, res) => {
  res
    .status(201)
    .json(await registrations.register(req.user.id, req.body.eventId));
});

router.delete("/:id", async (req, res) => {
  const ownerId = req.user.role === "admin" ? null : req.user.id;
  if (!(await registrations.remove(req.params.id, ownerId))) {
    throw new HttpError(404, "Registration not found.");
  }
  res.status(204).end();
});

router.patch(
  "/:id",
  requireRole("admin"),
  validateBody(checkInSchema),
  async (req, res) => {
    const { checkedIn } = req.body;
    if (!(await registrations.setCheckedIn(req.params.id, checkedIn))) {
      throw new HttpError(404, "Registration not found.");
    }
    res.json({ checkedIn });
  },
);

export default router;
