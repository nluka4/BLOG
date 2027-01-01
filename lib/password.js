import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

// scrypt is slow on purpose: if the database ever leaks, guessing passwords stays expensive.
export const hashPassword = async (password) => {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
};

export const verifyPassword = async (password, stored) => {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(key, await derive(password, salt, key.length));
};
