const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { initDB } = require("./config/initDB");
const { getLocalIP } = require("./utils/network");
const { generateQRCodes } = require("./services/qrService");
const adminRoutes = require("./routes/admin");
const dishRoutes = require("./routes/dishes");
const tableRoutes = require("./routes/tables");
const orderRoutes = require("./routes/orders");

const app = express();
app.use(express.json());
app.use(cors());
app.use("/pictures", express.static(path.join(__dirname, "pictures")));

app.get("/", (_req, res) => {
  res.send("Restaurant API is running");
});

app.use("/api/admin", adminRoutes);
app.use("/api/dishes", dishRoutes);
app.use("/api/orders", orderRoutes);
app.use("/table", tableRoutes);

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ status: "error", message: "Internal server error" });
});

async function start() {
  await initDB();
  const localIP = getLocalIP();
  await generateQRCodes(10, localIP);

  const port = process.env.PORT || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running on http://${localIP}:${port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});

