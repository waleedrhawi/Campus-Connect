import { HttpError } from "../utils.js";

const duplicateMessages = {
  uq_users_email: "An account with this email already exists.",
  uq_users_student_id: "An account with this student ID already exists.",
  uq_registrations_user_event: "You are already registered for this event.",
};

export function notFound(req, res) {
  res.status(404).json({ message: "Not found." });
}

export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.code === "ER_DUP_ENTRY") {
    const key = Object.keys(duplicateMessages).find((k) =>
      err.message.includes(k),
    );
    return res
      .status(409)
      .json({ message: duplicateMessages[key] || "That already exists." });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON." });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large." });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
}
