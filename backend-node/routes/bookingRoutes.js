const express = require('express');
const router = express.Router();
const { 
    createBooking, 
    getBookingsByOwner, 
    cancelBooking, 
    getBookingHistory,
    searchBookings,
    getAllBookings,
    updateBookingStatus,
    rescheduleBooking,
    getAllUserBookings,
    rescheduleBookingUser
} = require('../controllers/bookingController');

// POST /api/bookings
router.post('/', createBooking);

// GET /api/bookings/search?query=BOOK0001
router.get('/search', searchBookings);

// GET /api/bookings/all/:ownerId
router.get('/all/:ownerId', getAllUserBookings);

// GET /api/bookings/:ownerId
router.get('/:ownerId', getBookingsByOwner);

// GET /api/bookings/booked-slots/:doctorId/:date
router.get('/booked-slots/:doctorId/:date', require('../controllers/bookingController').getBookedSlotsForDoctor);

// PUT /api/bookings/cancel/:id
router.put('/cancel/:id', cancelBooking);

// PUT /api/bookings/reschedule/:id
router.put('/reschedule/:id', rescheduleBookingUser);

// GET /api/bookings/history/:ownerId
router.get('/history/:ownerId', getBookingHistory);

// Admin Routes
router.get('/admin/all', getAllBookings);
router.put('/admin/status/:id', updateBookingStatus);
router.put('/admin/reschedule/:id', rescheduleBooking);

module.exports = router;
