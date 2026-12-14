const { pool } = require("../config/db");

async function createQrCodesTable() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS qr_codes (
        table_number INT PRIMARY KEY,
        url VARCHAR(255),
        file_path VARCHAR(255),
        hash_table VARCHAR(255)
      )
    `);
    console.log("qr_codes table ready");
  } finally {
    conn.release();
  }
}

module.exports = { createQrCodesTable };
