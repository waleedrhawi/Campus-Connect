import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth, signToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import * as users from "../models/users.js";
import { loginSchema, profileSchema, signupSchema } from "../schemas.js";
import { HttpError } from "../utils.js";

const router = Router();

const failedAttempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Please try again in 15 minutes." },
});

router.post(
  "/signup",
  failedAttempts,
  validateBody(signupSchema),
  async (req, res) => {
    const user = await users.create(req.body);
    res.status(201).json({ token: signToken(user), user });
  },
);

router.post(
  "/login",
  failedAttempts,
  validateBody(loginSchema),
  async (req, res) => {
    const user = await users.findByCredentials(
      req.body.email,
      req.body.password,
    );
    if (!user) throw new HttpError(401, "Incorrect email or password.");
    res.json({ token: signToken(user), user });
  },
);

router.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});

router.patch(
  "/me",
  requireAuth,
  validateBody(profileSchema),
  async (req, res) => {
    res.json(await users.updateProfile(req.user.id, req.body));
  },
);

export default router;
