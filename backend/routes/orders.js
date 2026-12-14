const router = require("express").Router();
const orderController = require("../controllers/orders");
const verifyToken = require("../middlewares/verifyToken");

router.post("/createOrder", orderController.createOrder);
router.delete("/deleteOrder", orderController.deleteOrder);
router.get("/status", orderController.getOrderStatus);
router.get("/status/:table_number", orderController.getOrderStatus);
router.get("/gettableOrders", verifyToken, orderController.gettableOrders);
router.get("/active", verifyToken, orderController.getActiveOrders);

module.exports = router;
