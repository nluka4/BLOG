import { app } from "./app.js";
import { config } from "./config.js";
import { createTable } from "./data/createTable.js";
import { migrate } from "./data/migrate.js";

// The tables must be ready before the first request, so wait for them.
// If this fails the server stops with the real error instead of running half-broken.
await createTable();
await migrate();

app.listen(config.port, (err) => {
  if (err) throw err;
  console.log(`Server is running on http://localhost:${config.port}`);
});
