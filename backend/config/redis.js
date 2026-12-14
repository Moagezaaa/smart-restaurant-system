const redis = require("redis");

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const client = redis.createClient({
  url: redisUrl,
});

client.on("connect", () => console.log("Connected to Redis"));
client.on("error", (err) => console.error("Redis Error:", err.message));

(async () => {
  try {
    await client.connect();
  } catch (err) {
    console.error("Redis initial connection failed:", err.message);
  }
})();

module.exports = client;
