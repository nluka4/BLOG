import { Pool } from "pg";
//
const dbpool = new Pool({
  host: "db",
  port: 5432,
  user: "user123",
  password: "password123",
  database: "db123",
});

dbpool.on("connect", () => {
  console.log("Connection pool established with Dtabase");
});
export const pool = dbpool;
