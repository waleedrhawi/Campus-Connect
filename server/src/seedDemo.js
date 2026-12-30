import { pool, query } from "./db.js";
import { initDatabase } from "./initDb.js";
import * as events from "./models/events.js";
import * as messages from "./models/messages.js";
import * as registrations from "./models/registrations.js";
import * as users from "./models/users.js";

const DEMO_PASSWORD = "Student123!";
const students = [
  ["Lara Haddad", "lara@students.example", "20260001", "Computer Science"],
  ["Omar Nassar", "omar@students.example", "20260002", "Business"],
  ["Maya Khoury", "maya@students.example", "20260003", "Graphic Design"],
];

await initDatabase();
const [existing] = await query("SELECT id FROM users WHERE email = ?", [
  students[0][1],
]);
if (existing) {
  console.log("Demo data is already there.");
} else {
  const upcoming = await events.listUpcoming();
  for (const [i, [fullName, email, studentId, department]] of students.entries()) {
    const user = await users.create({
      fullName,
      email,
      studentId,
      department,
      password: DEMO_PASSWORD,
    });
    for (const event of upcoming.slice(i, i + 3)) {
      await registrations.register(user.id, event.id);
    }
  }
  await messages.create({
    userId: null,
    name: "Rami Saad",
    email: "rami@students.example",
    subject: "Chess club",
    message: "Hello! Can our chess club host a tournament through CampusConnect?",
  });
  console.log(`Added demo students, e.g. ${students[0][1]} / ${DEMO_PASSWORD}`);
}
await pool.end();
