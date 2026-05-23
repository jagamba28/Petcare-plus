const express = require('express');
const router = express.Router();
const { getPets, addPet, updatePet, deletePet, getPetByIdAdmin } = require('../controllers/petController');
const { protect } = require('../middleware/authMiddleware');

// Mount routes based on user requirements
router.post('/', protect, addPet);
router.get('/admin/:id', getPetByIdAdmin); // Admin route
router.get('/:ownerId', protect, getPets);
router.put('/:id', protect, updatePet);
router.delete('/:id', protect, deletePet);

module.exports = router;
