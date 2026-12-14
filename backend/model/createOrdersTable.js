const { pool } = require("../config/db");

async function createOrdersTable() {
  const conn = await pool.getConnection();
  try {
    await conn.query("DROP TABLE IF EXISTS orders");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS orders (
        table_number INT PRIMARY KEY,
        total_time INT,
        items JSON,
        ended_at TIMESTAMP
      )
    `);
    console.log("orders table ready");
  } finally {
    conn.release();
  }
}

module.exports = { createOrdersTable };
