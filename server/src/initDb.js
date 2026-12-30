import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { config, SERVER_ROOT } from "./config.js";
import { query } from "./db.js";
import * as users from "./models/users.js";
import * as events from "./models/events.js";
import { categories, sampleEvents } from "./seedData.js";

async function connect() {
  const { database, ...server } = config.db;
  try {
    return await mysql.createConnection({
      ...config.db,
      multipleStatements: true,
    });
  } catch (err) {
    if (err.code !== "ER_BAD_DB_ERROR") throw err;
    const connection = await mysql.createConnection({
      ...server,
      multipleStatements: true,
    });
    const name = mysql.escapeId(database);
    await connection.query(
      `CREATE DATABASE ${name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; USE ${name}`,
    );
    return connection;
  }
}

async function applySchema() {
  const sql = await fs.readFile(path.join(SERVER_ROOT, "schema.sql"), "utf8");
  const connection = await connect();
  try {
    await connection.query(sql);
  } finally {
    await connection.end();
  }
}

async function ensureAdmin() {
  const [{ total }] = await query(
    "SELECT COUNT(*) AS total FROM users WHERE role = 'admin'",
  );
  if (total > 0) return;

  const { fullName, email, password } = config.admin;
  if (!email || !password) {
    console.warn(
      "No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart.",
    );
    return;
  }
  await users.create({ fullName, email, password, role: "admin" });
  console.log(`Created admin account ${email}`);
}

async function seedOnce() {
  const [{ total }] = await query("SELECT COUNT(*) AS total FROM categories");
  if (total > 0) return;

  for (const name of categories) {
    await query("INSERT INTO categories (name) VALUES (?)", [name]);
  }
  for (const event of sampleEvents()) await events.create(event, null);
  console.log("Added categories and sample events");
}

export async function initDatabase() {
  await applySchema();
  await ensureAdmin();
  await seedOnce();
}
