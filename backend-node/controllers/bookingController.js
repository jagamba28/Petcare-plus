const Booking = require('../models/Booking');
const User = require('../models/User');
const mongoose = require('mongoose');

// Helper to check 24-hour limit
function isWithin24Hours(dateStr, timeStr) {
    try {
        const [time, modifier] = timeStr.split(' ');
        let [hours, minutes] = time.split(':');
        if (hours === '12') hours = '00';
        if (modifier && modifier.toLowerCase() === 'pm') {
            hours = parseInt(hours, 10) + 12;
        }
        
        const appointmentDate = new Date(`${dateStr}T${hours.toString().padStart(2, '0')}:${minutes}:00`);
        const now = new Date();
        const diff = appointmentDate.getTime() - now.getTime();
        return diff < 86400000; // 24 hours in milliseconds
    } catch(e) {
        return false;
    }
}

// POST /api/bookings
exports.createBooking = async (req, res) => {
    try {
        const {
            ownerId, petId, petName, bookingType,
            doctorId, doctorName, bookingDate, bookingTime,
            symptoms, paymentMethod, paymentStatus, isEmergency,
            latitude, longitude, addressText, phoneNumber,
            houseFlat, area, landmark, city, state, pincode,
            overrideAddress
        } = req.body;

        const existingBooking = await Booking.findOne({
            doctorId,
            bookingDate,
            bookingTime,
            bookingStatus: { $ne: 'Cancelled' }
        });

        if (existingBooking) {
            return res.status(400).json({ success: false, message: 'This time slot is already booked.' });
        }

        // Determine address fields
        let finalAddressText = addressText;
        let finalHouseFlat = houseFlat;
        let finalArea = area;
        let finalLandmark = landmark;
        let finalCity = city;
        let finalState = state;
        let finalPincode = pincode;
        let finalPhoneNumber = phoneNumber;

        // If home visit and no override, auto-fill from user's saved address
        if (bookingType.toLowerCase().includes('home') && !overrideAddress) {
            const user = await User.findById(ownerId);
            if (user) {
                finalAddressText = user.addressText || '';
                finalHouseFlat = user.houseFlat || '';
                finalArea = user.area || '';
                finalLandmark = user.landmark || '';
                finalCity = user.city || '';
                finalState = user.state || '';
                finalPincode = user.pincode || '';
                finalPhoneNumber = user.phone || '';
                if (latitude === undefined) req.body.latitude = user.latitude;
                if (longitude === undefined) req.body.longitude = user.longitude;
            }
        }

        const isPaid = paymentStatus === 'Paid';
        const booking = new Booking({
            ownerId,
            petId,
            petName,
            bookingType,
            doctorId,
            doctorName,
            bookingDate,
            bookingTime,
            symptoms,
            paymentMethod: paymentMethod || 'UPI',
            paymentStatus: paymentStatus || 'Pending',
            bookingStatus: isPaid ? 'Confirmed' : 'Upcoming',
            isEmergency: isEmergency || false,
            latitude: req.body.latitude,
            longitude: req.body.longitude,
            addressText: finalAddressText,
            houseFlat: finalHouseFlat || '',
            area: finalArea || '',
            landmark: finalLandmark || '',
            city: finalCity || '',
            state: finalState || '',
            pincode: finalPincode || '',
            phoneNumber: finalPhoneNumber || ''
        });

        await booking.save();
        res.status(201).json({ success: true, data: booking });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/bookings/:ownerId (Upcoming and confirmed bookings)
exports.getBookingsByOwner = async (req, res) => {
    try {
        const bookings = await Booking.find({ 
            ownerId: req.params.ownerId,
            bookingStatus: { $in: ['Upcoming', 'Confirmed', 'Rescheduled'] }
        })
        .populate('ownerId', 'phone')
        .sort({ createdAt: -1 });
        
        res.status(200).json({ success: true, data: bookings });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/bookings/cancel/:id
exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }

        if (booking.bookingStatus === 'Cancelled') {
            return res.status(400).json({
                success: false,
                message: 'Booking is already cancelled.'
            });
        }

        const within24 = isWithin24Hours(booking.bookingDate, booking.bookingTime);

        booking.bookingStatus = 'Cancelled';
        // Refund Policy: No refund for cancellations within 24 hours
        if (within24) {
             booking.refundStatus = 'None';
        } else {
             booking.refundStatus = booking.paymentStatus === 'Paid' ? 'Processed' : 'None';
        }
        await booking.save();

        res.status(200).json({
            success: true,
            message: booking.refundStatus === 'Processed'
                ? 'Booking cancelled successfully. Refund has been processed.'
                : 'Booking cancelled successfully.',
            data: booking
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/bookings/history/:ownerId (Completed or Cancelled)
exports.getBookingHistory = async (req, res) => {
  try {
    const bookings = await Booking.find({
      ownerId: req.params.ownerId,
      bookingStatus: { $in: ['Completed', 'Cancelled'] }
    })
      .sort({ createdAt: -1 })
      .lean();

    const transformed = bookings.map(b => ({
      ...b,
      ownerId: b.ownerId && b.ownerId._id ? b.ownerId._id.toString() : b.ownerId
    }));

    res.status(200).json({ success: true, data: transformed });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/bookings/search?query=BOOK0001&ownerId=...
exports.searchBookings = async (req, res) => {
    try {
        const { query, ownerId } = req.query;
        if (!query) {
            return res.status(400).json({ success: false, message: 'Query string is required' });
        }

        const searchConditions = [
            { bookingId: { $regex: query, $options: 'i' } }
        ];

        if (mongoose.Types.ObjectId.isValid(query)) {
            searchConditions.push({ _id: query });
        }

        const filter = { $or: searchConditions };
        if (ownerId && mongoose.Types.ObjectId.isValid(ownerId)) {
            filter.ownerId = ownerId;
        }

        const results = await Booking.find(filter)
            .populate('ownerId', 'name email phone addressText houseFlat area landmark city state pincode latitude longitude')
            .populate('petId', 'petId petName breed ageYears ageMonths weight allergies profileImage')
            .sort({ createdAt: -1 })
            .lean();

        const transformed = results.map(b => {
            const owner = b.ownerId && b.ownerId._id ? b.ownerId : null;
            const pet = b.petId && b.petId._id ? b.petId : null;

            return {
                ...b,
                ownerId: owner ? owner._id.toString() : b.ownerId,
                petId: pet ? pet._id.toString() : b.petId,
                owner: owner ? {
                    id: owner._id.toString(),
                    name: owner.name,
                    email: owner.email,
                    phone: owner.phone,
                    addressText: owner.addressText,
                    houseFlat: owner.houseFlat,
                    area: owner.area,
                    landmark: owner.landmark,
                    city: owner.city,
                    state: owner.state,
                    pincode: owner.pincode,
                    latitude: owner.latitude,
                    longitude: owner.longitude
                } : null,
                petProfile: pet ? {
                    id: pet._id.toString(),
                    petId: pet.petId,
                    petName: pet.petName,
                    breed: pet.breed,
                    ageYears: pet.ageYears,
                    ageMonths: pet.ageMonths,
                    weight: pet.weight,
                    allergies: pet.allergies,
                    profileImage: pet.profileImage
                } : null
            };
        });

        res.status(200).json({ success: true, data: transformed });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};



// GET /api/bookings/admin/all
exports.getAllBookings = async (req, res) => {
  try {
    const activeOnly = req.query.active === 'true';
    const filter = {};

    if (activeOnly) {
      const todayString = new Date().toISOString().split('T')[0];
      filter.bookingDate = { $gte: todayString };
      filter.bookingStatus = { $nin: ['Cancelled', 'Completed'] };
    }

    const bookings = await Booking.find(filter)
      .populate('ownerId', 'name email phone addressText houseFlat area landmark city state pincode latitude longitude')
      .populate('petId', 'petId petName breed ageYears ageMonths weight allergies profileImage')
      .sort({ createdAt: -1 })
      .lean();

    const transformed = bookings.map(b => {
      const owner = b.ownerId && b.ownerId._id ? b.ownerId : null;
      const pet = b.petId && b.petId._id ? b.petId : null;

      return {
        ...b,
        ownerId: owner ? owner._id.toString() : b.ownerId,
        petId: pet ? pet._id.toString() : b.petId,
        owner: owner ? {
          id: owner._id.toString(),
          name: owner.name,
          email: owner.email,
          phone: owner.phone,
          addressText: owner.addressText,
          houseFlat: owner.houseFlat,
          area: owner.area,
          landmark: owner.landmark,
          city: owner.city,
          state: owner.state,
          pincode: owner.pincode,
          latitude: owner.latitude,
          longitude: owner.longitude
        } : null,
        petProfile: pet ? {
          id: pet._id.toString(),
          petId: pet.petId,
          petName: pet.petName,
          breed: pet.breed,
          ageYears: pet.ageYears,
          ageMonths: pet.ageMonths,
          weight: pet.weight,
          allergies: pet.allergies,
          profileImage: pet.profileImage
        } : null
      };
    });

    res.status(200).json({ success: true, data: transformed });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const update = { bookingStatus: status };
        if (status === 'Cancelled') {
            const existingBooking = await Booking.findById(req.params.id);
            if (!existingBooking) {
                return res.status(404).json({ success: false, message: 'Booking not found' });
            }
            update.refundStatus = existingBooking.paymentStatus === 'Paid' ? 'Processed' : 'None';
        }

        const booking = await Booking.findByIdAndUpdate(
            req.params.id,
            update,
            { new: true, runValidators: true }
        );

        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }

        res.status(200).json({ success: true, data: booking });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/bookings/booked-slots/:doctorId/:date
exports.getBookedSlotsForDoctor = async (req, res) => {
    try {
        const { doctorId, date } = req.params;
        const bookings = await Booking.find({
            doctorId,
            bookingDate: date,
            bookingStatus: { $ne: 'Cancelled' }
        }).select('bookingTime');
        
        const bookedTimes = bookings.map(b => b.bookingTime);
        res.status(200).json({ success: true, data: bookedTimes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/bookings/admin/reschedule/:id
exports.rescheduleBooking = async (req, res) => {
    try {
        const { bookingDate, bookingTime } = req.body;
        
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }

        // Check if new slot is taken
        const existingBooking = await Booking.findOne({
            doctorId: booking.doctorId,
            bookingDate,
            bookingTime,
            _id: { $ne: booking._id },
            bookingStatus: { $ne: 'Cancelled' }
        });

        if (existingBooking) {
            return res.status(400).json({ success: false, message: 'This time slot is already booked.' });
        }

        booking.bookingDate = bookingDate;
        booking.bookingTime = bookingTime;
        // Keep status as Upcoming so it remains in user's active list
        booking.bookingStatus = 'Upcoming'; 
        
        await booking.save();
        res.status(200).json({ success: true, data: booking });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/bookings/all/:ownerId
exports.getAllUserBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ ownerId: req.params.ownerId })
            .populate('ownerId', 'phone')
            .sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: bookings });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/bookings/reschedule/:id
exports.rescheduleBookingUser = async (req, res) => {
    try {
        const { bookingDate, bookingTime } = req.body;
        
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found' });
        }

        if (isWithin24Hours(booking.bookingDate, booking.bookingTime)) {
            return res.status(400).json({ success: false, message: 'Bookings cannot be rescheduled within 24 hours of the appointment.' });
        }

        const existingBooking = await Booking.findOne({
            doctorId: booking.doctorId,
            bookingDate,
            bookingTime,
            _id: { $ne: booking._id },
            bookingStatus: { $ne: 'Cancelled' }
        });

        if (existingBooking) {
            return res.status(400).json({ success: false, message: 'This time slot is already booked.' });
        }

        booking.bookingDate = bookingDate;
        booking.bookingTime = bookingTime;
        booking.bookingStatus = 'Rescheduled'; 
        
        await booking.save();
        res.status(200).json({ success: true, data: booking });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
