const ClinicLocation = require('../models/ClinicLocation');

exports.getClinicLocation = async (req, res) => {
    try {
        let clinic = await ClinicLocation.findOne();
        if (!clinic) {
            clinic = new ClinicLocation({
                clinicName: 'Pet Care Plus',
                address: '123 Vet Street, City Center',
                pincode: '123456',
                latitude: 26.1445,
                longitude: 91.7362
            });
            await clinic.save();
        }
        res.status(200).json(clinic);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateClinicLocation = async (req, res) => {
    try {
        const { clinicName, address, pincode, latitude, longitude } = req.body;
        let clinic = await ClinicLocation.findOne();
        
        if (!clinic) {
            clinic = new ClinicLocation({
                clinicName,
                address,
                pincode,
                latitude,
                longitude
            });
        } else {
            clinic.clinicName = clinicName;
            clinic.address = address;
            clinic.pincode = pincode;
            clinic.latitude = latitude;
            clinic.longitude = longitude;
            clinic.updatedAt = Date.now();
        }
        
        await clinic.save();
        res.status(200).json({ message: 'Clinic location updated successfully', data: clinic });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
