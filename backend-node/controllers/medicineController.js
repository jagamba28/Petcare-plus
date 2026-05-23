const Medicine = require('../models/Medicine');

exports.getAllMedicines = async (req, res) => {
    try {
        const medicines = await Medicine.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: medicines });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createMedicine = async (req, res) => {
    try {
        const medicine = new Medicine(req.body);
        await medicine.save();
        res.status(201).json({ success: true, data: medicine });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateMedicineStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { stock, price } = req.body;
        const medicine = await Medicine.findByIdAndUpdate(id, { stock, price }, { new: true });
        res.status(200).json({ success: true, data: medicine });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.quickAddStock = async (req, res) => {
    try {
        const { medicineId, quantityToAdd } = req.body;
        if (!medicineId || quantityToAdd === undefined) {
            return res.status(400).json({ success: false, message: 'Medicine ID and quantity to add are required' });
        }
        const medicine = await Medicine.findOneAndUpdate(
            { medicineId: medicineId },
            { $inc: { stock: Number(quantityToAdd) } },
            { new: true }
        );
        if (!medicine) {
            return res.status(404).json({ success: false, message: 'Medicine not found' });
        }
        res.status(200).json({ success: true, data: medicine });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateMedicine = async (req, res) => {
    try {
        const { id } = req.params;
        const medicine = await Medicine.findByIdAndUpdate(id, req.body, { new: true });
        if (!medicine) {
            return res.status(404).json({ success: false, message: 'Medicine not found' });
        }
        res.status(200).json({ success: true, data: medicine });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteMedicine = async (req, res) => {
    try {
        const { id } = req.params;
        const medicine = await Medicine.findByIdAndDelete(id);
        if (!medicine) {
            return res.status(404).json({ success: false, message: 'Medicine not found' });
        }
        res.status(200).json({ success: true, message: 'Medicine deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
