const Pet = require('../models/Pet');

// @desc    Add a pet
// @route   POST /api/pets
// @access  Private
const addPet = async (req, res) => {
    try {
        const { petName, breed, ageYears, ageMonths, weight, allergies, profileImage } = req.body;

        if (!petName || !breed || ageYears === undefined || ageMonths === undefined || !weight) {
            return res.status(400).json({ message: 'Please add all required fields' });
        }

        // Generate petId (e.g., PET0001)
        const lastPet = await Pet.findOne().sort({ petId: -1 });
        let nextIdNumber = 1;
        
        if (lastPet && lastPet.petId && lastPet.petId.startsWith('PET')) {
            const lastIdStr = lastPet.petId.replace('PET', '');
            const lastIdNum = parseInt(lastIdStr, 10);
            if (!isNaN(lastIdNum)) {
                nextIdNumber = lastIdNum + 1;
            }
        }
        
        const petId = `PET${nextIdNumber.toString().padStart(4, '0')}`;

        const pet = await Pet.create({
            petId,
            ownerId: req.user.id,
            petName,
            breed,
            ageYears,
            ageMonths,
            weight,
            allergies,
            profileImage
        });

        res.status(201).json(pet);
    } catch (error) {
        res.status(500).json({ message: error.message || 'Error adding pet' });
    }
};

// @desc    Get pets for logged in user
// @route   GET /api/pets/:ownerId
// @access  Private
const getPets = async (req, res) => {
    try {
        const ownerId = req.params.ownerId;
        
        if (!ownerId) {
            return res.status(400).json({ message: 'Owner ID is required' });
        }

        // Secure the route: only allow fetching if ownerId matches logged in user
        if (ownerId !== req.user.id && ownerId !== req.user._id.toString()) {
            return res.status(401).json({ message: 'User not authorized to view these pets' });
        }

        const pets = await Pet.find({ ownerId });
        
        // Return proper JSON list
        res.status(200).json(pets);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching pets', error: error.message });
    }
};

// @desc    Update a pet
// @route   PUT /api/pets/:id
// @access  Private
const updatePet = async (req, res) => {
    try {
        const pet = await Pet.findById(req.params.id);

        if (!pet) {
            return res.status(404).json({ message: 'Pet not found' });
        }

        // Ensure user owns the pet
        if (pet.ownerId.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        const updatedPet = await Pet.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        res.status(200).json(updatedPet);
    } catch (error) {
        res.status(500).json({ message: 'Error updating pet' });
    }
};

// @desc    Delete a pet
// @route   DELETE /api/pets/:id
// @access  Private
const deletePet = async (req, res) => {
    try {
        const pet = await Pet.findById(req.params.id);

        if (!pet) {
            return res.status(404).json({ message: 'Pet not found' });
        }

        if (pet.ownerId.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        await pet.deleteOne();

        res.status(200).json({ id: req.params.id });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting pet' });
    }
};

// @desc    Get a pet by ID (for Admin)
// @route   GET /api/pets/admin/:id
// @access  Public (for admin dashboard)
const getPetByIdAdmin = async (req, res) => {
    try {
        const pet = await Pet.findById(req.params.id);
        if (!pet) {
            return res.status(404).json({ message: 'Pet not found' });
        }
        res.status(200).json(pet);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching pet details', error: error.message });
    }
};

module.exports = {
    getPets,
    addPet,
    updatePet,
    deletePet,
    getPetByIdAdmin,
};
