import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mysql from "mysql2/promise";

const TEST_DB = "campusconnect_test";
delete process.env.MYSQL_URL;
delete process.env.DATABASE_URL;
Object.assign(process.env, {
  DB_NAME: TEST_DB,
  JWT_SECRET: "test-secret",
  ADMIN_EMAIL: "admin@test.example",
  ADMIN_PASSWORD: "AdminPass1",
  CLIENT_ORIGINS: "http://localhost:5173",
});

const { config } = await import("../src/config.js");
config.db = { ...config.db, database: TEST_DB };
const { pool, query } = await import("../src/db.js");
const { initDatabase } = await import("../src/initDb.js");
const { createApp } = await import("../src/app.js");

let server;
let base;
let admin;
let studentCount = 0;

async function api(method, path, { token, body, headers } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await res.text();
  return { status: res.status, headers: res.headers, data: raw ? JSON.parse(raw) : null };
}

async function newStudent(overrides = {}) {
  studentCount += 1;
  const body = {
    fullName: `Student ${studentCount}`,
    email: `student${studentCount}@test.example`,
    password: "StudentPass1",
    studentId: String(30000000 + studentCount),
    department: "Computer Science",
    ...overrides,
  };
  const res = await api("POST", "/auth/signup", { body });
  return { ...res, token: res.data.token, user: res.data.user, body };
}

const eventBody = (overrides = {}) => ({
  title: "Test event",
  category: "Tech",
  date: "2099-05-20",
  time: "14:00",
  venue: "Lab 1",
  description: "An event that only exists in tests.",
  capacity: 10,
  schedule: [
    { time: "15:00", item: "Second" },
    { time: "14:00", item: "First" },
  ],
  ...overrides,
});

async function newEvent(overrides) {
  const res = await api("POST", "/events", { token: admin, body: eventBody(overrides) });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data;
}

before(async () => {
  const { database, ...serverOnly } = config.db;
  const connection = await mysql.createConnection(serverOnly);
  await connection.query(`DROP DATABASE IF EXISTS ${mysql.escapeId(database)}`);
  await connection.end();

  await initDatabase();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}/api`;

  const res = await api("POST", "/auth/login", {
    body: { email: "admin@test.example", password: "AdminPass1" },
  });
  admin = res.data.token;
});

after(async () => {
  server?.closeAllConnections();
  server?.close();
  await pool.end();
});

test("start-up can run again without duplicating data", async () => {
  await initDatabase();
  const [{ total }] = await query("SELECT COUNT(*) AS total FROM events");
  assert.equal(total, 6);
  assert.equal((await api("GET", "/categories")).data.length, 6);
});

test("sign up, log in and read the profile", async () => {
  const student = await newStudent({ email: "Mixed.Case@Test.Example" });
  assert.equal(student.status, 201);
  assert.equal(student.user.role, "student");
  assert.equal(student.user.email, "mixed.case@test.example");
  assert.ok(!JSON.stringify(student.data).includes("$2"), "password hash leaked");

  const login = await api("POST", "/auth/login", {
    body: { email: "mixed.case@test.example", password: "StudentPass1" },
  });
  assert.equal(login.status, 200);
  const me = await api("GET", "/auth/me", { token: login.data.token });
  assert.equal(me.data.id, student.user.id);
});

test("sign up rejects bad, duplicate and role-escalating input", async () => {
  const first = await newStudent();
  const sameEmail = await newStudent({ email: first.body.email });
  assert.equal(sameEmail.status, 409);
  assert.match(sameEmail.data.message, /email/);
  const sameId = await newStudent({ studentId: first.body.studentId });
  assert.equal(sameId.status, 409);
  assert.match(sameId.data.message, /student ID/);
  assert.equal((await newStudent({ password: "short" })).status, 400);
  assert.equal((await newStudent({ studentId: "12ab" })).status, 400);
  assert.equal((await newStudent({ role: "admin" })).user.role, "student");
});

test("wrong credentials and bad tokens are refused", async () => {
  const wrong = await api("POST", "/auth/login", {
    body: { email: "admin@test.example", password: "nope" },
  });
  assert.equal(wrong.status, 401);
  assert.equal((await api("GET", "/auth/me")).status, 401);
  assert.equal((await api("GET", "/auth/me", { token: "a.b.c" })).status, 401);
});

test("users can edit their own profile but not their role", async () => {
  const student = await newStudent();
  const res = await api("PATCH", "/auth/me", {
    token: student.token,
    body: { fullName: "New Name", department: "Physics", role: "admin" },
  });
  assert.equal(res.data.fullName, "New Name");
  assert.equal(res.data.department, "Physics");
  assert.equal(res.data.role, "student");
});

test("admin endpoints are closed to visitors and students", async () => {
  const { token } = await newStudent();
  const calls = [
    ["POST", "/events", eventBody()],
    ["PUT", "/events/1", eventBody()],
    ["DELETE", "/events/1"],
    ["GET", "/events/1/registrations"],
    ["PATCH", "/registrations/1", { checkedIn: true }],
    ["GET", "/admin/stats"],
    ["GET", "/admin/events"],
    ["GET", "/admin/users"],
    ["PATCH", "/admin/users/1", { role: "student" }],
    ["DELETE", "/admin/users/1"],
    ["GET", "/admin/messages"],
    ["PATCH", "/admin/messages/1", { isRead: true }],
    ["DELETE", "/admin/messages/1"],
  ];
  for (const [method, path, body] of calls) {
    assert.equal((await api(method, path, { body })).status, 401, `${method} ${path}`);
    assert.equal((await api(method, path, { body, token })).status, 403, `${method} ${path}`);
  }
});

test("events: create, read, update and delete", async () => {
  const event = await newEvent();
  assert.equal(event.date, "2099-05-20");
  assert.equal(event.time, "14:00");
  assert.deepEqual(event.schedule.map((s) => s.item), ["First", "Second"]);

  const list = await api("GET", "/events");
  assert.ok(list.data.some((e) => e.id === event.id));

  const updated = await api("PUT", `/events/${event.id}`, {
    token: admin,
    body: eventBody({ title: "Renamed", category: "Arts", schedule: [] }),
  });
  assert.equal(updated.data.title, "Renamed");
  assert.equal(updated.data.category, "Arts");
  assert.deepEqual(updated.data.schedule, []);

  assert.equal((await api("DELETE", `/events/${event.id}`, { token: admin })).status, 204);
  assert.equal((await api("GET", `/events/${event.id}`)).status, 404);
  assert.equal((await api("DELETE", `/events/${event.id}`, { token: admin })).status, 404);
  assert.equal((await api("PUT", `/events/${event.id}`, { token: admin, body: eventBody() })).status, 404);
});

test("events: invalid input is refused", async () => {
  const bad = [
    { capacity: 0 },
    { capacity: 2.5 },
    { date: "2099-02-31" },
    { time: "25:00" },
    { category: "Unknown" },
    { title: "" },
    { schedule: [{ time: "bad", item: "x" }] },
  ];
  for (const overrides of bad) {
    const res = await api("POST", "/events", { token: admin, body: eventBody(overrides) });
    assert.equal(res.status, 400, JSON.stringify(overrides));
  }
  assert.equal((await api("GET", "/events/abc")).status, 404);
  assert.equal((await api("GET", "/events/1%20OR%201=1")).status, 404);
});

test("registration: register, see it, cancel it", async () => {
  const event = await newEvent();
  const { token } = await newStudent();
  const body = { eventId: event.id };

  assert.equal((await api("POST", "/registrations", { body })).status, 401);
  const res = await api("POST", "/registrations", { token, body });
  assert.equal(res.status, 201);
  assert.match(res.data.confirmationCode, /^CC-[A-Z2-9]{8}$/);
  assert.equal((await api("POST", "/registrations", { token, body })).status, 409);

  const detail = await api("GET", `/events/${event.id}`, { token });
  assert.equal(detail.data.registered, 1);
  assert.equal(detail.data.myRegistration.confirmationCode, res.data.confirmationCode);
  assert.equal((await api("GET", `/events/${event.id}`)).data.myRegistration, null);

  const mine = await api("GET", "/registrations/mine", { token });
  assert.equal(mine.data.length, 1);
  assert.equal(mine.data[0].title, event.title);

  const other = await newStudent();
  const path = `/registrations/${res.data.id}`;
  assert.equal((await api("DELETE", path, { token: other.token })).status, 404);
  assert.equal((await api("DELETE", path, { token })).status, 204);
  assert.equal((await api("GET", `/events/${event.id}`)).data.registered, 0);
});

test("registration: past and missing events are refused", async () => {
  const past = await newEvent({ date: "2020-01-01" });
  const { token } = await newStudent();
  const res = await api("POST", "/registrations", { token, body: { eventId: past.id } });
  assert.equal(res.status, 409);
  const missing = await api("POST", "/registrations", { token, body: { eventId: 999999 } });
  assert.equal(missing.status, 404);
  assert.ok(!(await api("GET", "/events")).data.some((e) => e.id === past.id));
  const all = await api("GET", "/admin/events", { token: admin });
  assert.ok(all.data.some((e) => e.id === past.id));
});

test("registration: simultaneous requests never overbook", async () => {
  const event = await newEvent({ capacity: 3 });
  const people = [];
  for (let i = 0; i < 8; i += 1) people.push(await newStudent());
  const results = await Promise.all(
    people.map(({ token }) =>
      api("POST", "/registrations", { token, body: { eventId: event.id } }),
    ),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 3);
  assert.equal(results.filter((r) => r.status === 409).length, 5);

  const shrink = await api("PUT", `/events/${event.id}`, {
    token: admin,
    body: eventBody({ capacity: 2 }),
  });
  assert.equal(shrink.status, 409);
});

test("admin: attendee list and check-in", async () => {
  const event = await newEvent();
  const student = await newStudent();
  const reg = await api("POST", "/registrations", {
    token: student.token,
    body: { eventId: event.id },
  });
  const path = `/registrations/${reg.data.id}`;
  for (let i = 0; i < 2; i += 1) {
    const res = await api("PATCH", path, { token: admin, body: { checkedIn: true } });
    assert.equal(res.status, 200);
  }
  const list = await api("GET", `/events/${event.id}/registrations`, { token: admin });
  assert.equal(list.data.attendees[0].email, student.body.email);
  assert.equal(list.data.attendees[0].checkedIn, true);
});

test("admin: roles take effect at once; own account is protected", async () => {
  const student = await newStudent();
  const path = `/admin/users/${student.user.id}`;
  const promote = await api("PATCH", path, { token: admin, body: { role: "admin" } });
  assert.equal(promote.data.role, "admin");
  assert.equal((await api("GET", "/admin/stats", { token: student.token })).status, 200);
  await api("PATCH", path, { token: admin, body: { role: "student" } });
  assert.equal((await api("GET", "/admin/stats", { token: student.token })).status, 403);

  const me = (await api("GET", "/auth/me", { token: admin })).data;
  const self = `/admin/users/${me.id}`;
  assert.equal((await api("PATCH", self, { token: admin, body: { role: "student" } })).status, 409);
  assert.equal((await api("DELETE", self, { token: admin })).status, 409);
});

test("admin: deleting a user frees their places and ends their session", async () => {
  const event = await newEvent();
  const student = await newStudent();
  await api("POST", "/registrations", { token: student.token, body: { eventId: event.id } });
  const res = await api("DELETE", `/admin/users/${student.user.id}`, { token: admin });
  assert.equal(res.status, 204);
  assert.equal((await api("GET", `/events/${event.id}`)).data.registered, 0);
  assert.equal((await api("GET", "/auth/me", { token: student.token })).status, 401);
});

test("contact messages reach the admin inbox", async () => {
  const body = { name: "Visitor", email: "v@test.example", message: "Hello <b>there</b> friends" };
  assert.equal((await api("POST", "/contact", { body: { ...body, message: "hi" } })).status, 400);
  assert.equal((await api("POST", "/contact", { body })).status, 201);

  const [message] = (await api("GET", "/admin/messages", { token: admin })).data;
  assert.equal(message.message, body.message);
  assert.equal(message.isRead, false);
  const path = `/admin/messages/${message.id}`;
  assert.equal((await api("PATCH", path, { token: admin, body: { isRead: true } })).status, 200);
  assert.equal((await api("DELETE", path, { token: admin })).status, 204);
  assert.equal((await api("DELETE", path, { token: admin })).status, 404);
});

test("dashboard totals agree with the database", async () => {
  const { data } = await api("GET", "/admin/stats", { token: admin });
  const [{ total }] = await query("SELECT COUNT(*) AS total FROM registrations");
  assert.equal(data.totals.registrations, total);
  assert.equal(data.byCategory.reduce((n, c) => n + c.registrations, 0), total);
});

test("only the configured front-end gets CORS access; bad JSON is a 400", async () => {
  const allowed = await api("GET", "/health", { headers: { Origin: "http://localhost:5173" } });
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const res = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{oops",
  });
  assert.equal(res.status, 400);
});
