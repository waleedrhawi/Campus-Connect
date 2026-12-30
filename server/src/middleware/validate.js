import { HttpError } from "../utils.js";

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0].message);
  }
  req.body = result.data;
  next();
};

export function numericId(req, res, next, value) {
  if (!/^\d{1,10}$/.test(value)) throw new HttpError(404, "Not found.");
  next();
}
