const express = require('express');
const router = express.Router();
const { 
    createPrescription, 
    getPrescriptionsByPetId, 
    getPrescriptionsByOwnerId,
    getPrescriptionByBookingId, 
    getPrescriptionById,
    searchHistory
} = require('../controllers/prescriptionController');

router.post('/', createPrescription);
router.get('/search', searchHistory);
router.get('/pet/:petId', getPrescriptionsByPetId);
router.get('/owner/:ownerId', getPrescriptionsByOwnerId);
router.get('/booking/:bookingId', getPrescriptionByBookingId);
router.get('/:prescriptionId', getPrescriptionById);

module.exports = router;
