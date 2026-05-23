const Order = require('../models/Order');
const mongoose = require('mongoose');

exports.createOrder = async (req, res) => {
    try {
        const order = new Order(req.body);
        await order.save();
        res.status(201).json({ success: true, data: order });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getOrdersByOwner = async (req, res) => {
    try {
        const orders = await Order.find({ ownerId: req.params.ownerId }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const order = await Order.findOne({ orderId: req.params.orderId });
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        res.status(200).json({ success: true, data: order });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.searchOrders = async (req, res) => {
    try {
        const { query, ownerId } = req.query;
        if (!query) {
             return res.status(400).json({ success: false, message: 'Query string is required' });
        }

        const isObjectId = mongoose.Types.ObjectId.isValid(query);

        let searchConditions = [
            { orderId: { $regex: query, $options: 'i' } }
        ];

        if (isObjectId) {
            searchConditions.push({ petId: query });
            searchConditions.push({ _id: query });
            searchConditions.push({ prescriptionId: query });
        }

        const filter = { $or: searchConditions };
        if (ownerId && mongoose.Types.ObjectId.isValid(ownerId)) {
            filter.ownerId = ownerId;
        }

        const results = await Order.find(filter).sort({ createdAt: -1 });
        
        res.status(200).json({ success: true, data: results });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllOrdersAdmin = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('ownerId', 'phone email')
            .sort({ createdAt: -1 })
            .lean();

        const transformed = orders.map(o => ({
            ...o,
            ownerId: o.ownerId && o.ownerId._id ? o.ownerId._id.toString() : o.ownerId,
            phone: o.ownerId ? o.ownerId.phone : undefined,
            email: o.ownerId ? o.ownerId.email : undefined
        }));

        res.status(200).json({ success: true, data: transformed });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
