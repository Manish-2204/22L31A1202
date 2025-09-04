// server.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import shorturlRoutes from "./routes/shorturls.js";
import { requestLogger } from "./middleware/logger.js";

dotenv.config();

const app = express();
app.set("trust proxy", true); // if behind a proxy; helps req.ip

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(requestLogger); // mandatory logging middleware

// Connect DB
const MONGO = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/urlShortener";
mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected"))
  .catch(err => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

// Routes
app.use("/shorturls", shorturlRoutes);

// redirect root to a small message
app.get("/", (req, res) => {
  res.json({ message: "URL Shortener service. Use POST /shorturls to create." });
});

// Start
const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
