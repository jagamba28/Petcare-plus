const express = require('express');
const router = express.Router();
const { getAllMedicines, createMedicine, updateMedicineStock, quickAddStock, updateMedicine, deleteMedicine } = require('../controllers/medicineController');

router.get('/', getAllMedicines);
router.post('/', createMedicine);
router.post('/quick-add', quickAddStock);
router.put('/:id', updateMedicine); // Using updateMedicine for full object updates instead of just stock/price
router.delete('/:id', deleteMedicine);

module.exports = router;
