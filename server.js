import express from "express";
import cors from "cors";
import { config } from "dotenv";
import { pool } from "./db.js";
import userRouter from "./routes/user.route.js";

//this will take the config values
config();

const app = express();
const port = process.env.PORT || 3001;

//middlewares

//accept the request as json data format
app.use(express.json());

//enable cros origin requests
app.use(cors());

app.use("/users", userRouter);

app.get("/", async (req, res) => {
  try {
    const data = await pool.query(`SELECT * FROM schools`);
    res.status(200).send(data.rows);
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

app.post("/", async (req, res) => {
  console.log(req.body);
  const { name, location } = req.body;

  try {
    await pool.query(`INSERT INTO schools(${name},${location})`);
    res.status(200).send({ message: "Successfully addedd child" });
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

app.get("/setup", async (req, res) => {
  try {
    await pool.query(
      "CRETE TABLE schools(id SERIAL PRIMARY KEY, name VARCHAR(100), address VARCHAR(100))",
    );
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
