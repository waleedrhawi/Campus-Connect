import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

export const SERVER_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
dotenv.config({ path: path.join(SERVER_ROOT, ".env"), quiet: true });

const env = process.env;

function databaseConfig() {
  const url = env.MYSQL_URL || env.DATABASE_URL;
  if (url) {
    const u = new URL(url);
    return {
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.slice(1),
    };
  }
  return {
    host: env.DB_HOST || "localhost",
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || "root",
    password: env.DB_PASSWORD || "",
    database: env.DB_NAME || "campusconnect",
  };
}

if (!env.JWT_SECRET) {
  throw new Error(
    "JWT_SECRET is not set. Copy server/.env.example to server/.env first.",
  );
}

export const config = {
  port: Number(env.PORT || 5000),
  db: databaseConfig(),
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: "1d",
  clientOrigins: (env.CLIENT_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean),
  admin: {
    fullName: env.ADMIN_NAME || "Campus Admin",
    email: (env.ADMIN_EMAIL || "").trim().toLowerCase(),
    password: env.ADMIN_PASSWORD || "",
  },
  timeZone: "Asia/Beirut",
};
