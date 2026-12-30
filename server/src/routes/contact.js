import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { optionalAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import * as messages from "../models/messages.js";
import { contactSchema } from "../schemas.js";

const router = Router();

const spamLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: { message: "Too many messages. Please try again later." },
});

router.post(
  "/",
  spamLimit,
  optionalAuth,
  validateBody(contactSchema),
  async (req, res) => {
    await messages.create({ ...req.body, userId: req.user?.id ?? null });
    res.status(201).json({ message: "Message received." });
  },
);

export default router;
