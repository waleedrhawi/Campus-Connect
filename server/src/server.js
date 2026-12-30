import { createApp } from "./app.js";
import { config } from "./config.js";
import { initDatabase } from "./initDb.js";

try {
  await initDatabase();
} catch (err) {
  const { host, port, user } = config.db;
  if (err.code === "ECONNREFUSED") {
    console.error(
      `MySQL is not running at ${host}:${port}. Start it (in XAMPP: Start next to MySQL), then run this command again.`,
    );
  } else if (err.code === "ER_ACCESS_DENIED_ERROR") {
    console.error(
      `MySQL refused the login for "${user}". Check DB_USER and DB_PASSWORD in server/.env.`,
    );
  } else {
    console.error(`Could not prepare the database at ${host}:${port}.`);
    console.error(err);
  }
  process.exit(1);
}

createApp().listen(config.port, (err) => {
  if (err) throw err;
  console.log(`CampusConnect API listening on port ${config.port}`);
});
