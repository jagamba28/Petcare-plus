class Booking {
  final String id;
  final String bookingId;
  final String ownerId;
  final String petId;
  final String petName;
  final String bookingType;
  final String doctorId;
  final String doctorName;
  final String bookingDate;
  final String bookingTime;
  final String symptoms;
  final String paymentStatus;
  final String bookingStatus;
  final bool isEmergency;
  final String refundStatus;
  final String paymentMethod; // New field for payment method
  // Geographic coordinates
  final double? latitude;
  final double? longitude;
  // Manual address fields
  final String houseFlat;
  final String area;
  final String city;
  final String state;
  final String pincode;
  final String landmark;
  final String addressText; // fallback full address
  final String phoneNumber;


  Booking({
    this.id = '',
    this.bookingId = '',
    required this.ownerId,
    required this.petId,
    required this.petName,
    required this.bookingType,
    required this.doctorId,
    required this.doctorName,
    required this.bookingDate,
    required this.bookingTime,
    required this.symptoms,
    this.paymentMethod = '',
    this.paymentStatus = 'Pending',
    this.bookingStatus = 'Upcoming',
    this.isEmergency = false,
    this.refundStatus = 'None',
    this.latitude,
    this.longitude,
    this.houseFlat = '',
    this.area = '',
    this.city = '',
    this.state = '',
    this.pincode = '',
    this.landmark = '',
    this.addressText = '',
    this.phoneNumber = '',
  });

  factory Booking.fromJson(Map<String, dynamic> json) {
    return Booking(
      id: json['_id'] ?? '',
      bookingId: json['bookingId'] ?? '',
      ownerId: json['ownerId'] is Map ? (json['ownerId']['_id'] ?? json['ownerId'].toString()) : (json['ownerId'] ?? ''),
      petId: json['petId'] is Map ? (json['petId']['_id'] ?? json['petId'].toString()) : (json['petId'] ?? ''),
      petName: json['petName'] ?? '',
      bookingType: json['bookingType'] ?? '',
      doctorId: json['doctorId'] ?? '',
      doctorName: json['doctorName'] ?? '',
      bookingDate: json['bookingDate'] ?? '',
      bookingTime: json['bookingTime'] ?? '',
      symptoms: json['symptoms'] ?? '',
      houseFlat: json['houseFlat'] ?? '',
      city: json['city'] ?? '',
      state: json['state'] ?? '',
      pincode: json['pincode'] ?? '',
      landmark: json['landmark'] ?? '',
      addressText: json['addressText'] ?? '',
      phoneNumber: json['phoneNumber'] ?? '',
      paymentMethod: json['paymentMethod'] ?? '',
      paymentStatus: json['paymentStatus'] ?? 'Pending',
      bookingStatus: json['bookingStatus'] ?? 'Upcoming',
      isEmergency: json['isEmergency'] ?? false,
      refundStatus: json['refundStatus'] ?? 'None',
      latitude: json['latitude'] != null ? (json['latitude'] as num).toDouble() : null,
      longitude: json['longitude'] != null ? (json['longitude'] as num).toDouble() : null,
      area: json['area'] ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'ownerId': ownerId,
      'petId': petId,
      'petName': petName,
      'bookingType': bookingType,
      'doctorId': doctorId,
      'doctorName': doctorName,
      'bookingDate': bookingDate,
      'bookingTime': bookingTime,
      'symptoms': symptoms,
      'paymentMethod': paymentMethod,
      'houseFlat': houseFlat,
      'area': area,
      'city': city,
      'state': state,
      'pincode': pincode,
      'landmark': landmark,
      'addressText': addressText,
      'phoneNumber': phoneNumber,
      'paymentStatus': paymentStatus,
      'bookingStatus': bookingStatus,
      'isEmergency': isEmergency,
      'refundStatus': refundStatus,
      if (latitude != null) 'latitude': latitude,
      if (longitude != null) 'longitude': longitude,
    };
  }
}
