const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

//this will take the config values
dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

//middlewares

//accept the request as json data format
app.use(express.json());

//enable cros origin requests
app.use(cors);

app.get("/", (req, res) => {
  res.send("Hello World");
});

app.listen(port, () => {
  console.log(`Server running on a port ${port}`);
});
