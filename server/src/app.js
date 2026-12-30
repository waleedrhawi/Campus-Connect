import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { query } from "./db.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import contactRoutes from "./routes/contact.js";
import eventRoutes from "./routes/events.js";
import registrationRoutes from "./routes/registrations.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", async (req, res) => {
    await query("SELECT 1");
    res.json({ status: "ok" });
  });
  app.get("/api/categories", async (req, res) => {
    res.json(await query("SELECT id, name FROM categories ORDER BY name"));
  });
  app.use("/api/auth", authRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api/registrations", registrationRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
