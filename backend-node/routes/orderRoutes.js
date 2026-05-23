const express = require('express');
const router = express.Router();
const { 
    createOrder, 
    getOrdersByOwner, 
    getOrderById,
    searchOrders,
    getAllOrdersAdmin
} = require('../controllers/orderController');

router.post('/', createOrder);
router.get('/search', searchOrders);
router.get('/admin/all', getAllOrdersAdmin);
router.get('/:ownerId', getOrdersByOwner);
router.get('/order/:orderId', getOrderById);

module.exports = router;
