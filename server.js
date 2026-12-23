import express from "express";
import json from "express";
import cors from "cors";
import { config } from "dotenv";
import { pool } from "./db.js";

//this will take the config values
config();

const app = express();
const port = process.env.PORT || 3001;

//middlewares

//accept the request as json data format
app.use(json());

//enable cros origin requests
app.use(cors);

app.get("/", (req, res) => {
  res.status(200).send("Pusenje kurca");
});

app.post("/", (req, res) => {
  const { name, location } = req.body;

  res.status(200).send({
    message: `YOUR KEYS WERE ${name},${location}`,
  });
});

app.listen(port, () => {
  console.log(`Server running on a port ${port}`);
});
