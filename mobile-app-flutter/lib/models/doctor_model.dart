class Doctor {
  final String id;
  final String doctorId;
  final String doctorName;
  final String specialization;
  final String experience;
  final List<String> availableDays;
  final List<String> availableTimeSlots;
  final List<String> unavailableDates;
  final num consultationFee;
  final num clinicVisitFee;
  final num homeVisitFee;
  final String status;

  Doctor({
    required this.id,
    required this.doctorId,
    required this.doctorName,
    required this.specialization,
    required this.experience,
    required this.availableDays,
    required this.availableTimeSlots,
    required this.unavailableDates,
    required this.consultationFee,
    required this.clinicVisitFee,
    required this.homeVisitFee,
    required this.status,
  });

  factory Doctor.fromJson(Map<String, dynamic> json) {
    return Doctor(
      id: json['_id'] ?? '',
      doctorId: json['doctorId'] ?? '',
      doctorName: json['doctorName'] ?? '',
      specialization: json['specialization'] ?? '',
      experience: json['experience'] ?? '',
      availableDays: List<String>.from(json['availableDays'] ?? []),
      availableTimeSlots: List<String>.from(json['availableTimeSlots'] ?? []),
      unavailableDates: List<String>.from(json['unavailableDates'] ?? []),
      consultationFee: json['consultationFee'] ?? 500,
      clinicVisitFee: json['clinicVisitFee'] ?? json['consultationFee'] ?? 500,
      homeVisitFee: json['homeVisitFee'] ?? json['consultationFee'] ?? 1000,
      status: json['status'] ?? 'Available',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      '_id': id,
      'doctorId': doctorId,
      'doctorName': doctorName,
      'specialization': specialization,
      'experience': experience,
      'availableDays': availableDays,
      'availableTimeSlots': availableTimeSlots,
      'unavailableDates': unavailableDates,
      'consultationFee': consultationFee,
      'clinicVisitFee': clinicVisitFee,
      'homeVisitFee': homeVisitFee,
      'status': status,
    };
  }
}
