import jwt from "jsonwebtoken";
import { config } from "../config.js";
import * as users from "../models/users.js";
import { HttpError } from "../utils.js";

export const signToken = (user) =>
  jwt.sign({}, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
  });

async function userFromRequest(req) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return null;
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  return users.findById(payload.sub);
}

export async function optionalAuth(req, res, next) {
  req.user = await userFromRequest(req);
  next();
}

export async function requireAuth(req, res, next) {
  req.user = await userFromRequest(req);
  if (!req.user) throw new HttpError(401, "Please log in to continue.");
  next();
}

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new HttpError(403, "You do not have permission to do that.");
    }
    next();
  };

export const requireAdmin = [requireAuth, requireRole("admin")];
