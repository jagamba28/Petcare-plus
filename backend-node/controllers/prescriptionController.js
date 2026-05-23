const Prescription = require('../models/Prescription');
const Reminder = require('../models/Reminder');
const Pet = require('../models/Pet');
const Medicine = require('../models/Medicine');
const mongoose = require('mongoose');

exports.createPrescription = async (req, res) => {
    try {
        const { medicines } = req.body;
        
        // Stock Validation & Deduction
        if (medicines && medicines.length > 0) {
            // 1. Verify all stock before making changes
            for (const med of medicines) {
                if (med.medicineId) {
                    const medicineDoc = await Medicine.findById(med.medicineId);
                    if (!medicineDoc) {
                        return res.status(404).json({ success: false, message: `Medicine not found in inventory` });
                    }
                    if (medicineDoc.stock < (med.quantity || 1)) {
                        return res.status(400).json({ success: false, message: `Insufficient stock for ${medicineDoc.name}. Available: ${medicineDoc.stock}` });
                    }
                }
            }

            // 2. Deduct stock safely
            for (const med of medicines) {
                if (med.medicineId) {
                    await Medicine.findByIdAndUpdate(med.medicineId, {
                        $inc: { stock: -(med.quantity || 1) }
                    });
                }
            }
        }

        const prescription = new Prescription(req.body);
        await prescription.save();

        // Automated Medicine Reminder Generation
        if (medicines && medicines.length > 0) {
            let petName = 'Your Pet';
            try {
                const pet = await Pet.findById(req.body.petId);
                if (pet) petName = pet.petName;
            } catch (err) {}

            for (const med of medicines) {
                // Parse duration
                let numDays = 1;
                const durationMatch = med.duration.match(/\d+/);
                if (durationMatch) {
                    numDays = parseInt(durationMatch[0], 10);
                }

                // Parse frequency
                const freqLower = med.frequency.toLowerCase();
                let times = ['09:00 AM']; // Default
                if (freqLower.includes('twice') || freqLower.includes('1-0-1')) {
                    times = ['09:00 AM', '09:00 PM'];
                } else if (freqLower.includes('thrice') || freqLower.includes('1-1-1')) {
                    times = ['09:00 AM', '02:00 PM', '09:00 PM'];
                } else if (freqLower.includes('night') || freqLower.includes('0-0-1') || freqLower.includes('bedtime')) {
                    times = ['09:00 PM'];
                } else if (freqLower.includes('evening')) {
                    times = ['06:00 PM'];
                }

                // Generate Reminder records
                for (let i = 0; i < numDays; i++) {
                    const dateObj = new Date();
                    dateObj.setDate(dateObj.getDate() + i);
                    const dateStr = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
                    
                    for (const timeStr of times) {
                        const reminder = new Reminder({
                            ownerId: req.body.ownerId,
                            petId: req.body.petId,
                            petName: petName,
                            prescriptionId: prescription._id,
                            medicineName: med.medicineName,
                            dosage: med.dosage,
                            frequency: med.frequency,
                            date: dateStr,
                            time: timeStr
                        });
                        await reminder.save();
                    }
                }
            }
        }

        res.status(201).json({ success: true, data: prescription });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getPrescriptionsByPetId = async (req, res) => {
    try {
        const prescriptions = await Prescription.find({ petId: req.params.petId }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: prescriptions });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getPrescriptionsByOwnerId = async (req, res) => {
    try {
        const prescriptions = await Prescription.find({ ownerId: req.params.ownerId }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: prescriptions });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getPrescriptionByBookingId = async (req, res) => {
    try {
        const prescription = await Prescription.findOne({ bookingId: req.params.bookingId });
        if (!prescription) return res.status(404).json({ success: false, message: 'Prescription not found' });
        res.status(200).json({ success: true, data: prescription });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getPrescriptionById = async (req, res) => {
    try {
        const prescription = await Prescription.findById(req.params.prescriptionId);
        if (!prescription) return res.status(404).json({ success: false, message: 'Prescription not found' });
        res.status(200).json({ success: true, data: prescription });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// History Search API
exports.searchHistory = async (req, res) => {
    try {
        const { query, ownerId } = req.query;
        if (!query) {
             return res.status(400).json({ success: false, message: 'Query string is required' });
        }

        const isObjectId = mongoose.Types.ObjectId.isValid(query);

        let searchConditions = [
            { prescriptionId: { $regex: query, $options: 'i' } }
        ];

        if (isObjectId) {
            searchConditions.push({ petId: query });
            searchConditions.push({ bookingId: query });
            searchConditions.push({ _id: query });
        }

        const filter = { $or: searchConditions };
        if (ownerId && mongoose.Types.ObjectId.isValid(ownerId)) {
            filter.ownerId = ownerId;
        }

        const results = await Prescription.find(filter).sort({ createdAt: -1 });
        
        res.status(200).json({ success: true, data: results });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
