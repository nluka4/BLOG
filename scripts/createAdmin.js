// npm run create-admin
// Creates your admin account, or sets a new password if the email already exists.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createTable } from "../data/createTable.js";
import { migrate } from "../data/migrate.js";
import { pool } from "../db.js";
import { hashPassword } from "../lib/password.js";
import { saveAdmin } from "../models/userModel.js";

let hidden = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: true });

const ask = async (question, { secret = false } = {}) => {
  const answering = terminal.question(question);
  hidden = secret; // the question is on screen by now; only the typing is hidden
  const answer = await answering;
  hidden = false;
  if (secret) process.stdout.write("\n");
  return answer.trim();
};

try {
  const name = await ask("Your name (shown on posts): ");
  const email = await ask("Email: ");
  const password = await ask("Password (at least 10 characters, hidden while you type): ", { secret: true });
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a name and a valid email.");
  if (password.length < 10) throw new Error("The password must have at least 10 characters.");
  if (password !== (await ask("Repeat the password: ", { secret: true }))) throw new Error("The passwords don't match.");

  await createTable();
  await migrate();
  const admin = await saveAdmin(name, email, await hashPassword(password));
  console.log(`Done. Sign in at /admin with ${admin.email}`);
} catch (err) {
  console.error(err.code === "23505" ? "That name is already used by another account." : err.message);
  process.exitCode = 1;
} finally {
  terminal.close();
  await pool.end();
}
