import { config } from "dotenv";

//this will take the config values
config();

import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import userRouter from "./routes/user.route.js";
import commentRouter from "./routes/comment.route.js";
import postRouter from "./routes/post.route.js";
import errorHandling from "./middleware/errorHandler.js";
import { createPostTable } from "./data/createPostTable.js";
import { updatePostTable } from "./data/updatePostTable.js";

const app = express();
const port = process.env.PORT || 3001;

//middlewares
app.use(errorHandling);
//accept the request as json data format
app.use(express.json());

//enable cros origin requests
app.use(cors());
//Create database
createPostTable();
//Update database
// updatePostTable();

//ROUTES
// app.use("/users", userRouter);
// app.use("/comments", userRouter);
app.use("/posts", postRouter);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
