const { pool } = require("../config/db");
const asyncWrap = require("../middlewares/asyncWrapper");
const validateOrders = require("../utils/validateOrders");

const parseItems = (items) => (typeof items === "string" ? JSON.parse(items) : items);

const getTableNumberFromHash = async (hash) => {
  const [rows] = await pool.query("SELECT table_number FROM qr_codes WHERE hash_table = ?", [hash]);
  return rows.length > 0 ? rows[0].table_number : null;
};

const createOrder = asyncWrap(async (req, res) => {
  let { table_number, items, hash } = req.body;

  if ((!table_number && !hash) || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Invalid order data" });
  }

  if (!table_number && hash) {
    table_number = await getTableNumberFromHash(hash);
    if (!table_number) {
      return res.status(404).json({ error: "Table not found" });
    }
  }

  if (!validateOrders.validateTableNumber(table_number)) {
    return res.status(400).json({ error: "Invalid table number" });
  }
  if (!validateOrders.validateItems(items)) {
    return res.status(400).json({ error: "Invalid item(s) data" });
  }

  let total_time = 0;
  let lastTime = 0;
  for (const item of items) {
    total_time += Number(item.preparation_time) * Number(item.quantity);
  }

  const [existingOrder] = await pool.query("SELECT table_number FROM orders WHERE table_number = ?", [table_number]);
  if (existingOrder.length > 0) {
    return res.status(400).json({ error: "An active order already exists for this table" });
  }

  const now = new Date();
  const [result] = await pool.query("SELECT ended_at FROM orders");
  for (const row of result) {
    lastTime = Math.max(lastTime, Math.max(0, Math.ceil((new Date(row.ended_at) - now) / 60000)));
  }
  total_time += lastTime;
  const ended_at = new Date(now.getTime() + total_time * 60000);

  await pool.query(
    "INSERT INTO orders (table_number, total_time, items, ended_at) VALUES (?, ?, ?, ?)",
    [table_number, total_time, JSON.stringify(items), ended_at]
  );

  res.status(201).json({
    message: "Order created successfully",
    table_number,
    total_time,
    remaining_minutes: total_time,
    ended_at,
  });
});

const deleteOrder = asyncWrap(async (req, res) => {
  const { table_number } = req.body;
  if (!validateOrders.validateTableNumber(table_number)) {
    return res.status(400).json({ error: "Invalid table number" });
  }
  const [result] = await pool.query("DELETE FROM orders WHERE table_number = ?", [table_number]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: "Order not found" });
  }
  res.status(200).json({ message: "Order deleted successfully" });
});

const gettableOrders = asyncWrap(async (req, res) => {
  const tableNumber = req.query.table_number ?? req.body.table_number;
  if (!validateOrders.validateTableNumber(tableNumber)) {
    return res.status(400).json({ error: "Invalid table number" });
  }
  const [orders] = await pool.query("SELECT items FROM orders WHERE table_number = ?", [tableNumber]);
  res.status(200).json(orders.map((order) => ({ ...order, items: parseItems(order.items) })));
});

const getOrderStatus = asyncWrap(async (req, res) => {
  let tableNumber = req.query.table_number ?? req.params.table_number ?? req.body.table_number;
  const { hash } = req.query;

  if (!tableNumber && hash) {
    tableNumber = await getTableNumberFromHash(hash);
    if (!tableNumber) {
      return res.status(404).json({ error: "Table not found" });
    }
  }

  if (!validateOrders.validateTableNumber(tableNumber)) {
    return res.status(400).json({ error: "Invalid table number" });
  }

  const [rows] = await pool.query(
    "SELECT table_number, total_time, items, ended_at FROM orders WHERE table_number = ?",
    [tableNumber]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "No active order for this table" });
  }

  const order = rows[0];
  const remaining_minutes = Math.max(0, Math.ceil((new Date(order.ended_at) - new Date()) / 60000));

  res.status(200).json({
    table_number: order.table_number,
    total_time: order.total_time,
    remaining_minutes,
    ended_at: order.ended_at,
    items: parseItems(order.items),
  });
});

const getActiveOrders = asyncWrap(async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT table_number, total_time, items, ended_at FROM orders ORDER BY ended_at ASC"
  );
  const now = new Date();
  const data = rows.map((order) => ({
    table_number: order.table_number,
    total_time: order.total_time,
    remaining_minutes: Math.max(0, Math.ceil((new Date(order.ended_at) - now) / 60000)),
    ended_at: order.ended_at,
    items: parseItems(order.items),
  }));
  res.status(200).json(data);
});

module.exports = {
  createOrder,
  deleteOrder,
  gettableOrders,
  getOrderStatus,
  getActiveOrders,
};
