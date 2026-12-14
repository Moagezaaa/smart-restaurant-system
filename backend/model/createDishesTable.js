const { pool } = require("../config/db");

async function createDishesTable() {
  const conn = await pool.getConnection();
  try {
    await conn.query("DROP TABLE IF EXISTS dishes");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS dishes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255),
        description VARCHAR(255),
        price DECIMAL(10,2),
        is_available BOOLEAN,
        image VARCHAR(255)
      )
    `);
    console.log("dishes table ready");
  } finally {
    conn.release();
  }
}

module.exports = { createDishesTable };
