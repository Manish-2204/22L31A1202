const axios = require("axios");

const LOG_SERVICE_URL = "http://20.244.56.144/evaluation-service/logs";

async function logEvent(stack, level, moduleName, message) {
  const payload = {
    stack,
    level,
    package: moduleName,
    message,
    timestamp: new Date().toISOString()
  };

  try {
    const res = await axios.post(LOG_SERVICE_URL, payload, {
      headers: { "Content-Type": "application/json" }
    });
    if (process.env.NODE_ENV !== "production") {
      console.log("[log-service] sent:", res.data);
    }
  } catch (err) {
    console.error("[log-service] failed:", err.message);
  }
}

module.exports = logEvent;
