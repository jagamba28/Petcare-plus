const express = require('express');
const router = express.Router();
const clinicController = require('../controllers/clinicController');

router.get('/', clinicController.getClinicLocation);
router.put('/', clinicController.updateClinicLocation);

module.exports = router;
