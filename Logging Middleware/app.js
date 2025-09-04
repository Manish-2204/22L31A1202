const express = require("express");
const log = require("./logger");

const app = express();
const PORT = 3000;
app.use(express.json());
app.use(async (req, res, next) => {
  try {
    await log("backend", "info", "request", `${req.method} ${req.originalUrl}`);
  } catch (err) {
    console.warn("LoginDS failed:", err.message);
  }
  next();
});
app.get("/", async (req, res) => {
  await log("backend", "debug", "root", "Root path was requested");
  res.send("Welcome.");
});
app.use(async (err, req, res, next) => {
  await log("backend", "error", "exception", err.message || "Unexpected error");
  res.status(500).send({ error: "Something Wrong,try again." });
});
app.listen(PORT, () => {
  console.log(`server is running on: http://localhost:${PORT}`);
});
