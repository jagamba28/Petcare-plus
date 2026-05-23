import 'package:flutter/material.dart';
import 'dart:async';
import 'package:intl/intl.dart';
import 'package:geolocator/geolocator.dart';
import '../services/location_service.dart';
import '../models/pet_model.dart';
import '../models/booking_model.dart';
import '../models/doctor_model.dart';
import '../models/schedule_model.dart';
import '../services/pet_service.dart';
import '../services/api_service.dart';
import 'my_appointments_screen.dart';

class AppointmentScreen extends StatefulWidget {
  const AppointmentScreen({super.key});

  @override
  State<AppointmentScreen> createState() => _AppointmentScreenState();
}

class _AppointmentScreenState extends State<AppointmentScreen> {
  final _formKey = GlobalKey<FormState>();
  final PetService _petService = PetService();
  
  List<Pet> _pets = [];
  List<Doctor> _doctors = [];
  bool _isLoading = true;
  bool _isSubmitting = false;
  bool _isEmergency = false;
  String _paymentMethod = 'UPI';
  final List<String> _paymentMethods = ['UPI', 'Net Banking', 'Card'];

  Pet? _selectedPet;
  Doctor? _selectedDoctor;
  String _bookingType = 'Clinic Visit';
  List<String> _bookingTypes = ['Clinic Visit', 'Home Visit'];

  DateTime? _selectedDate;
  String? _selectedTime;
  List<String> _timeSlots = [];
  List<Schedule> _doctorSchedules = [];

  final _symptomsController = TextEditingController();
  final TextEditingController _houseController = TextEditingController();
  final TextEditingController _areaController = TextEditingController();
  final TextEditingController _landmarkController = TextEditingController();
  final TextEditingController _cityController = TextEditingController();
  final TextEditingController _stateController = TextEditingController();
  final TextEditingController _pincodeController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();


  
  double? _latitude;
  double? _longitude;
  bool _isGettingLocation = false;
  String _locationStatus = '';
  StreamSubscription<Position>? _positionStream;
  String _address = '';
  String _pincode = '';

  bool _useDefaultAddress = true;
  bool _saveAsDefaultAddress = false;
  Map<String, dynamic>? _userProfile;


  @override
  void initState() {
    super.initState();
    _loadData();
    // Initialize manual location flag
    // Manual location flag removed as GPS is not required
  }

  @override
  void dispose() {
    _symptomsController.dispose();
    _houseController.dispose();
    _areaController.dispose();
    _landmarkController.dispose();
    _cityController.dispose();
    _stateController.dispose();
    _pincodeController.dispose();
    _phoneController.dispose();
    _positionStream?.cancel();
    super.dispose();
  }

  Future<void> _loadData() async {
    try {
      final pets = await _petService.getPets();
      final doctors = await ApiService.getDoctors();
      
      final profileRes = await ApiService.getUserProfile();
      
      setState(() {
        _pets = pets;
        if (_pets.isNotEmpty) {
          _selectedPet = _pets.first;
        }
        _doctors = doctors;
        if (_doctors.isNotEmpty) {
          _selectedDoctor = _doctors.first;
          _updateDoctorDependencies();
        }
        
        if (profileRes['success'] == true) {
          _userProfile = profileRes['data'];
          _phoneController.text = _userProfile?['phone'] ?? '';
          _fillAddressFromProfile();
        }
        
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to load data')),
        );
      }
    }
  }

  void _fillAddressFromProfile() {
    if (_userProfile != null && _useDefaultAddress) {
      _houseController.text = _userProfile!['houseFlat'] ?? '';
      _areaController.text = _userProfile!['area'] ?? '';
      _landmarkController.text = _userProfile!['landmark'] ?? '';
      _cityController.text = _userProfile!['city'] ?? '';
      _stateController.text = _userProfile!['state'] ?? '';
      _pincodeController.text = _userProfile!['pincode'] ?? '';
    } else if (!_useDefaultAddress) {
      _houseController.clear();
      _areaController.clear();
      _landmarkController.clear();
      _cityController.clear();
      _stateController.clear();
      _pincodeController.clear();
    }
  }

  Future<void> _updateDoctorDependencies() async {
    if (_selectedDoctor != null) {
      _bookingTypes = ['Clinic Visit', 'Home Visit'];
      if (!_bookingTypes.contains(_bookingType)) {
        _bookingType = 'Clinic Visit';
      }
      await _updateAvailableTimeSlots();
    }
  }

  Future<void> _updateAvailableTimeSlots() async {
    if (_selectedDoctor == null || _selectedDate == null) {
      setState(() {
        _doctorSchedules = [];
        _timeSlots = [];
        _selectedTime = null;
      });
      return;
    }

    if (_selectedDoctor!.status != 'Available') {
      setState(() {
        _doctorSchedules = [];
        _timeSlots = [];
        _selectedTime = null;
      });
      return;
    }

    final dateString = DateFormat('yyyy-MM-dd').format(_selectedDate!);
    if (_selectedDoctor!.unavailableDates.contains(dateString)) {
      setState(() {
        _doctorSchedules = [];
        _timeSlots = [];
        _selectedTime = null;
      });
      return;
    }

    setState(() => _isLoading = true);
    try {
      final weekday = DateFormat('EEEE').format(_selectedDate!);
      
      final schedules = await ApiService.getSchedulesByDoctor(_selectedDoctor!.id);
      final bookedSlots = await ApiService.getBookedSlotsForDoctor(_selectedDoctor!.doctorId, dateString);

      List<String> availableSlots = [];
      
      // Filter schedules to find the Standard Daily Schedule
      final matchingSchedules = schedules.where((s) => s.day == 'Everyday').toList();

      if (matchingSchedules.isNotEmpty) {
        final schedule = matchingSchedules.first;
        
        if (schedule.isDoctorAvailable) {
          for (var block in schedule.scheduleBlocks) {
            // Only show blocks matching the selected booking type
            if (block.bookingType == _bookingType) {
              final timeString = '${block.startTime} - ${block.endTime}';
              if (block.isAvailable && !bookedSlots.contains(timeString)) {
                availableSlots.add(timeString);
              }
            }
          }
        }
      }

      setState(() {
        _doctorSchedules = matchingSchedules;
        _timeSlots = availableSlots;
        if (!_timeSlots.contains(_selectedTime)) {
          _selectedTime = null;
        }
      });
    } catch (e) {
      setState(() {
        _doctorSchedules = [];
        _timeSlots = [];
        _selectedTime = null;
      });
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _selectDate(BuildContext context) async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: DateTime.now().add(const Duration(days: 1)),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 30)),
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF0EA5E9),
              onPrimary: Color(0xFFFFFFFF),
              onSurface: Color(0xFF0F172A),
            ),
          ),
          child: child!,
        );
      },
    );
    if (picked != null && picked != _selectedDate) {
      setState(() {
        _selectedDate = picked;
      });
      await _updateAvailableTimeSlots();
    }
  }

  Future<void> _getCurrentLocation() async {
    setState(() {
      _isGettingLocation = true;
      _locationStatus = 'Requesting permissions...';
    });

    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() {
          _locationStatus = 'Location services are disabled.';
          _isGettingLocation = false;
        });
        return;
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          setState(() {
            _locationStatus = 'Location permissions denied.';
            _isGettingLocation = false;
          });
          return;
        }
      }

      if (permission == LocationPermission.deniedForever) {
        setState(() {
          _locationStatus = 'Location permissions are permanently denied.';
          _isGettingLocation = false;
        });
        return;
      }

      setState(() => _locationStatus = 'Acquiring GPS signal...');

      Position position = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );

      // Reverse geocode to get address and pincode
      final result = await LocationService.getAddressFromLatLng(
          position.latitude, position.longitude);

      setState(() {
        _latitude = position.latitude;
        _longitude = position.longitude;
        _address = result['address'] ?? '';
        _pincode = result['pincode'] ?? '';
        _locationStatus = 'Location captured successfully!';
        _isGettingLocation = false;
      });
    } catch (e) {
      setState(() {
        _locationStatus = 'Error getting location: ${e.toString()}';
        _isGettingLocation = false;
      });
    }
  }

  void _submitBooking() async {
    if (_formKey.currentState!.validate()) {
      if (_selectedDate == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please select a date')),
        );
        return;
      }
      if (_selectedTime == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please select a time')),
        );
        return;
      }
      if (_selectedPet == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please add a pet first')),
        );
        return;
      }
      if (_selectedDoctor == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please select a doctor')),
        );
        return;
      }
       if (_bookingType == 'Home Visit') {
         // Require at least one address component for Home Visit
         final addressFilled = [_houseController.text, _areaController.text, _cityController.text, _stateController.text, _pincodeController.text]
             .any((e) => e.isNotEmpty);
         if (!addressFilled && _latitude == null) {
           ScaffoldMessenger.of(context).showSnackBar(
             const SnackBar(content: Text('Please provide an address or capture GPS location for Home Visit')),
           );
           return;
         }
       }
      
      // Simulate Payment Dialog
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (BuildContext context) {
          return AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            title: Text(_paymentMethod == 'UPI' ? 'Scan to Pay' : 'Processing Payment', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.bold)),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_paymentMethod == 'UPI') ...[
                  const Icon(Icons.qr_code_scanner, size: 150, color: Color(0xDD0F172A)),
                  const SizedBox(height: 16),
                  Text('Amount: ₹${_selectedDoctor?.consultationFee ?? 0}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 20, color: Color(0xFF0EA5E9))),
                  const SizedBox(height: 16),
                  const CircularProgressIndicator(color: Color(0xFF0EA5E9)),
                  const SizedBox(height: 12),
                  const Text('Waiting for payment confirmation...', style: TextStyle(color: Colors.grey)),
                ] else ...[
                  Row(
                    children: [
                      const CircularProgressIndicator(color: Color(0xFF0EA5E9)),
                      const SizedBox(width: 20),
                      Expanded(child: Text('Amount: ₹${_selectedDoctor?.consultationFee ?? 0}\nProcessing...', style: const TextStyle(fontSize: 16))),
                    ],
                  ),
                ],
              ],
            ),
          );
        },
      );

      // Simulate network/payment delay
      await Future.delayed(const Duration(seconds: 2));

      if (mounted) {
        Navigator.of(context).pop(); // dismiss dialog
      }

      setState(() => _isSubmitting = true);
      final ownerId = await ApiService.getUserId();

      if (_saveAsDefaultAddress) {
        await ApiService.updateUserProfile({
          'houseFlat': _houseController.text,
          'area': _areaController.text,
          'landmark': _landmarkController.text,
          'city': _cityController.text,
          'state': _stateController.text,
          'pincode': _pincodeController.text,
          'addressText': [_houseController.text, _areaController.text, _landmarkController.text, _cityController.text, _stateController.text, _pincodeController.text]
             .where((e) => e.isNotEmpty)
             .join(', ')
        });
      }

      final booking = Booking(
        ownerId: ownerId ?? '',
        petId: _selectedPet!.id,
        petName: _selectedPet!.petName,
        bookingType: _bookingType,
        doctorId: _selectedDoctor!.doctorId,
        doctorName: _selectedDoctor!.doctorName,
        bookingDate: DateFormat('yyyy-MM-dd').format(_selectedDate!),
        bookingTime: _selectedTime!,
        symptoms: _symptomsController.text,
        // Address fields (optional)
         houseFlat: _houseController.text,
         addressText: [_houseController.text, _areaController.text, _landmarkController.text, _cityController.text, _stateController.text, _pincodeController.text]
             .where((e) => e.isNotEmpty)
             .join(', '),
         // Contact phone
         phoneNumber: _phoneController.text,
         isEmergency: _isEmergency,
         paymentMethod: _paymentMethod,
         paymentStatus: 'Paid',
         // Use GPS location if captured, otherwise keep null (address is stored separately)
         latitude: _latitude,
         longitude: _longitude,
      );
      final result = await ApiService.createBooking(booking);
      setState(() => _isSubmitting = false);
      if (result['success']) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Appointment Booked Successfully!'), backgroundColor: Colors.green),
          );
          Navigator.pop(context);
        }
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(result['message']), backgroundColor: Colors.red),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    const Color primaryColor = Color(0xFF0EA5E9);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: const Text('Book Appointment', style: TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
        actions: [
          IconButton(
            icon: const Icon(Icons.history, color: Color(0xFF0EA5E9)),
            tooltip: 'View My Appointments',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const MyAppointmentsScreen()),
              );
            },
          ),
        ],
      ),
      body: _isLoading 
          ? const Center(child: CircularProgressIndicator(color: primaryColor))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(24.0),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildSectionTitle('Select Pet'),
                    _buildDropdown(
                      value: _selectedPet,
                      items: _pets.map((Pet pet) {
                        return DropdownMenuItem<Pet>(
                          value: pet,
                          child: Text(pet.petName),
                        );
                      }).toList(),
                      onChanged: (Pet? newValue) {
                        setState(() => _selectedPet = newValue);
                      },
                      hint: 'Choose your pet',
                    ),
                    const SizedBox(height: 20),

                    _buildSectionTitle('Appointment Type'),
                    Row(
                      children: _bookingTypes.map((type) {
                        final isSelected = _bookingType == type;
                        return Expanded(
                          child: GestureDetector(
                            onTap: () {
                              setState(() => _bookingType = type);
                              _updateAvailableTimeSlots();
                            },
                            child: Container(
                              margin: const EdgeInsets.only(right: 8.0),
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              decoration: BoxDecoration(
                                color: isSelected ? primaryColor : Color(0xFFFFFFFF),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: isSelected ? primaryColor : Colors.grey.shade300),
                                boxShadow: isSelected 
                                    ? [BoxShadow(color: primaryColor.withOpacity(0.3), blurRadius: 8, offset: const Offset(0, 4))] 
                                    : [],
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                type,
                                style: TextStyle(
                                  color: isSelected ? Color(0xFFFFFFFF) : Color(0xDD0F172A),
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 20),

                    _buildSectionTitle('Select Doctor'),
                    _buildDropdown<Doctor>(
                      value: _selectedDoctor,
                      items: _doctors.map((doc) => DropdownMenuItem(value: doc, child: Text('${doc.doctorName} - ${doc.specialization}'))).toList(),
                      onChanged: (Doctor? val) {
                        setState(() {
                          _selectedDoctor = val!;
                          _updateDoctorDependencies();
                        });
                      },
                      hint: 'Select Doctor',
                    ),
                    const SizedBox(height: 20),

                    _buildSectionTitle('Date & Time'),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                      decoration: BoxDecoration(
                        color: Color(0xFFFFFFFF),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.grey.shade300),
                      ),
                      child: InkWell(
                        onTap: () => _selectDate(context),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              _selectedDate == null ? 'Select Date' : DateFormat('MMM dd, yyyy').format(_selectedDate!),
                              style: TextStyle(color: _selectedDate == null ? Colors.grey.shade600 : Color(0xDD0F172A), fontSize: 16),
                            ),
                            Icon(Icons.calendar_today, color: Colors.grey.shade600, size: 20),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    if (_selectedDate != null && _selectedDoctor != null) ...[
                      _buildSectionTitle('Available Slots'),
                      (_selectedDoctor!.status != 'Available')
                          ? Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.red.shade200)),
                              child: Text('Doctor is currently ${_selectedDoctor!.status}', style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
                            )
                          : (_selectedDoctor!.unavailableDates.contains(DateFormat('yyyy-MM-dd').format(_selectedDate!)))
                              ? Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(16),
                                  decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.orange.shade200)),
                                  child: const Text('Doctor is on leave on this specific date', style: TextStyle(color: Colors.orange, fontWeight: FontWeight.bold)),
                                )
                              : (_doctorSchedules.isNotEmpty && !_doctorSchedules.first.isDoctorAvailable)
                                  ? Container(
                                      width: double.infinity,
                                      padding: const EdgeInsets.all(16),
                                      decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.red.shade200)),
                                      child: const Text('Doctor unavailable for selected day', style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
                                    )
                                  : _timeSlots.isEmpty
                              ? Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(16),
                                  decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.orange.shade200)),
                                  child: const Text('No available slots for this date and type.', style: TextStyle(color: Colors.orange)),
                                )
                              : Wrap(
                                  spacing: 12,
                                  runSpacing: 12,
                                  children: _timeSlots.map((slot) {
                                    final isSelected = _selectedTime == slot;
                                    return GestureDetector(
                                      onTap: () => setState(() => _selectedTime = slot),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                                        decoration: BoxDecoration(
                                          color: isSelected ? primaryColor : Color(0xFFFFFFFF),
                                          borderRadius: BorderRadius.circular(12),
                                          border: Border.all(color: isSelected ? primaryColor : Colors.grey.shade300),
                                          boxShadow: isSelected ? [BoxShadow(color: primaryColor.withOpacity(0.3), blurRadius: 8, offset: const Offset(0, 4))] : [],
                                        ),
                                        child: Column(
                                          children: [
                                            Text(
                                              slot,
                                              style: TextStyle(
                                                color: isSelected ? Color(0xFFFFFFFF) : Color(0xDD0F172A),
                                                fontWeight: FontWeight.bold,
                                                fontSize: 16
                                              ),
                                            ),
                                            const SizedBox(height: 4),
                                            Text(
                                              _bookingType,
                                              style: TextStyle(
                                                color: isSelected ? Color(0xB3FFFFFF) : Colors.grey.shade600,
                                                fontWeight: FontWeight.w500,
                                                fontSize: 12
                                              ),
                                            )
                                          ]
                                        ),
                                      ),
                                    );
                                  }).toList(),
                                ),
                      const SizedBox(height: 20),
                    ],

                    _buildSectionTitle('Emergency Booking'),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      decoration: BoxDecoration(
                        color: _isEmergency ? Colors.red.shade50 : Color(0xFFFFFFFF),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _isEmergency ? Colors.red.shade300 : Colors.grey.shade300),
                      ),
                      child: SwitchListTile(
                        title: Text('High Priority Emergency', style: TextStyle(fontWeight: FontWeight.bold, color: _isEmergency ? Colors.red.shade700 : Color(0xDD0F172A))),
                        subtitle: const Text('Check this if your pet requires immediate attention', style: TextStyle(fontSize: 12)),
                        value: _isEmergency,
                        activeThumbColor: Colors.red,
                        onChanged: (bool value) {
                          setState(() {
                            _isEmergency = value;
                          });
                        },
                        contentPadding: EdgeInsets.zero,
                      ),
                    ),
                    const SizedBox(height: 20),

                    if (_bookingType == 'Home Visit') ...[
                      _buildSectionTitle('Current Location'),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Color(0xFFFFFFFF),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.grey.shade300),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Provide your exact location for the vet. This is highly recommended for Home Visits.',
                            style: TextStyle(fontSize: 13, color: Color(0xDD0F172A)),
                          ),
                          const SizedBox(height: 12),
                          if (_latitude != null && _longitude != null)
                            Container(
                              padding: const EdgeInsets.all(12),
                              margin: const EdgeInsets.only(bottom: 12),
                              decoration: BoxDecoration(
                                color: Colors.green.shade50,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: Colors.green.shade200),
                              ),
                              child: Row(
                                children: [
                                  Icon(Icons.check_circle, color: Colors.green.shade600, size: 20),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      'Lat: ${_latitude!.toStringAsFixed(4)}, Lng: ${_longitude!.toStringAsFixed(4)}',
                                      style: TextStyle(fontWeight: FontWeight.bold, color: Colors.green.shade800, fontSize: 13),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton.icon(
                              onPressed: _isGettingLocation ? null : _getCurrentLocation,
                              icon: _isGettingLocation 
                                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                                  : const Icon(Icons.my_location, size: 18),
                              label: Text(_isGettingLocation ? 'Locating...' : 'Capture GPS Location'),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: _latitude != null ? Colors.green.shade600 : primaryColor,
                                foregroundColor: Color(0xFFFFFFFF),
                                elevation: 0,
                                padding: const EdgeInsets.symmetric(vertical: 12),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          // Manual location dialog button removed
                          if (_locationStatus.isNotEmpty && !_locationStatus.contains('successfully'))
                            Padding(
                              padding: const EdgeInsets.only(top: 8.0),
                              child: Text(_locationStatus, style: TextStyle(color: _locationStatus.contains('Error') ? Colors.red : Colors.grey.shade600, fontSize: 12)),
                            ),
                        ],
                      ),
                    ),
                    ],
                    const SizedBox(height: 20),

                    _buildSectionTitle('Symptoms / Notes'),
                    TextFormField(
                      controller: _symptomsController,
                      maxLines: 4,
                      decoration: InputDecoration(
                        hintText: 'Describe your pet\'s symptoms...',
                        filled: true,
                        fillColor: Color(0xFFFFFFFF),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: BorderSide(color: Colors.grey.shade300),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: BorderSide(color: Colors.grey.shade300),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: const BorderSide(color: primaryColor, width: 2),
                        ),
                      ),
                      validator: (value) => value == null || value.isEmpty ? 'Please enter symptoms' : null,
                    ),
                    
                    if (_bookingType == 'Home Visit') ...[
                      const SizedBox(height: 20),
                      _buildSectionTitle('Service Address'),
                      if (_userProfile != null && (_userProfile!['houseFlat'] != null && _userProfile!['houseFlat'].toString().isNotEmpty))
                        Container(
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: Colors.blue.shade50, 
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: Colors.blue.shade200)
                          ),
                          child: SwitchListTile(
                            title: const Text('Use Saved Profile Address', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            subtitle: const Text('Toggle off to use a different address for this booking', style: TextStyle(fontSize: 12)),
                            value: _useDefaultAddress,
                            activeThumbColor: primaryColor,
                            onChanged: (val) {
                              setState(() {
                                _useDefaultAddress = val;
                                _fillAddressFromProfile();
                              });
                            },
                          ),
                        ),
                      
                      if (!_useDefaultAddress || _userProfile == null || (_userProfile!['houseFlat'] == null || _userProfile!['houseFlat'].toString().isEmpty))
                        Container(
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: Colors.green.shade50, 
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: Colors.green.shade200)
                          ),
                          child: SwitchListTile(
                            title: const Text('Save as Permanent Address', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            subtitle: const Text('Update your profile with this new address', style: TextStyle(fontSize: 12)),
                            value: _saveAsDefaultAddress,
                            activeThumbColor: Colors.green,
                            onChanged: (val) => setState(() => _saveAsDefaultAddress = val),
                          ),
                        ),
                    ],

                    if (_bookingType == 'Home Visit')
                      Column(
                        children: [
                          TextFormField(
              controller: _houseController,
              decoration: const InputDecoration(labelText: 'House/Flat', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _areaController,
              decoration: const InputDecoration(labelText: 'Area', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _landmarkController,
              decoration: const InputDecoration(labelText: 'Landmark', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _cityController,
              decoration: const InputDecoration(labelText: 'City', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _stateController,
              decoration: const InputDecoration(labelText: 'State', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _pincodeController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Pincode', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
                          const SizedBox(height: 12),
                        ],
                      ),
                    
                    const SizedBox(height: 20),
                    TextFormField(
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(labelText: 'Phone Number', border: OutlineInputBorder()),
                    ),
                    const SizedBox(height: 32),

                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildSectionTitle('Payment Method'),
                        if (_selectedDoctor != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8.0),
                            child: Text(
                              'Total: ₹${_bookingType == 'Clinic Visit' ? _selectedDoctor!.clinicVisitFee : _selectedDoctor!.homeVisitFee}',
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: primaryColor,
                              ),
                            ),
                          ),
                      ],
                    ),
                    Row(
                      children: _paymentMethods.map((method) {
                        final isSelected = _paymentMethod == method;
                        return Expanded(
                          child: GestureDetector(
                            onTap: () {
                              setState(() => _paymentMethod = method);
                            },
                            child: Container(
                              margin: const EdgeInsets.only(right: 8.0),
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              decoration: BoxDecoration(
                                color: isSelected ? primaryColor : Color(0xFFFFFFFF),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: isSelected ? primaryColor : Colors.grey.shade300),
                                boxShadow: isSelected 
                                    ? [BoxShadow(color: primaryColor.withOpacity(0.3), blurRadius: 8, offset: const Offset(0, 4))] 
                                    : [],
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                method,
                                style: TextStyle(
                                  color: isSelected ? Color(0xFFFFFFFF) : Color(0xDD0F172A),
                                  fontWeight: FontWeight.bold,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 32),

                    SizedBox(
                      width: double.infinity,
                      height: 56,
                      child: ElevatedButton(
                        onPressed: _isSubmitting ? null : _submitBooking,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: primaryColor,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          elevation: 2,
                        ),
                        child: _isSubmitting 
                            ? const CircularProgressIndicator(color: Color(0xFFFFFFFF))
                            : const Text('Book Appointment', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFFFFFFFF))),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8.0),
      child: Text(
        title,
        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
      ),
    );
  }

  Widget _buildDropdown<T>({
    required T? value,
    required List<DropdownMenuItem<T>> items,
    required void Function(T?) onChanged,
    required String hint,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      decoration: BoxDecoration(
        color: Color(0xFFFFFFFF),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade300),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<T>(
          value: value,
          isExpanded: true,
          hint: Text(hint, style: TextStyle(color: Colors.grey.shade600)),
          items: items,
          onChanged: onChanged,
        ),
      ),
    );
  }
}
