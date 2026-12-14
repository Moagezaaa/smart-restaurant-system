const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const QRCode = require("qrcode");
const { pool } = require("../config/db");

async function generateQRCodes(count, localIP) {
  const folder = path.join(__dirname, "..", "qrs");
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }

  const [existing] = await pool.query("SELECT COUNT(*) AS count FROM qr_codes");
  if (existing[0].count > 0) {
    return;
  }

  for (let i = 1; i <= count; i++) {
    const hash = crypto.createHash("sha256").update(String(i)).digest("hex");
    const url = `http://${localIP}:${process.env.PORT || 3000}/table/redirect/${hash}`;
    const filePath = path.join(folder, `table_${i}.png`);

    await QRCode.toFile(filePath, url);
    await pool.query(
      "INSERT INTO qr_codes (table_number, url, file_path, hash_table) VALUES (?, ?, ?, ?)",
      [i, url, filePath, hash],
    );
  }
}

module.exports = { generateQRCodes };
