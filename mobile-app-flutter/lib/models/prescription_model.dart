class Medicine {
  final String medicineName;
  final String dosage;
  final String frequency;
  final String duration;

  Medicine({required this.medicineName, required this.dosage, required this.frequency, required this.duration});

  factory Medicine.fromJson(Map<String, dynamic> json) {
    return Medicine(
      medicineName: json['medicineName'] ?? '',
      dosage: json['dosage'] ?? '',
      frequency: json['frequency'] ?? '',
      duration: json['duration'] ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'medicineName': medicineName,
      'dosage': dosage,
      'frequency': frequency,
      'duration': duration,
    };
  }
}

class Prescription {
  final String id;
  final String prescriptionId;
  final String bookingId;
  final String petId;
  final String ownerId;
  final String doctorId;
  final String doctorName;
  final String diagnosis;
  final List<Medicine> medicines;
  final String notes;
  final String createdAt;

  Prescription({
    required this.id,
    required this.prescriptionId,
    required this.bookingId,
    required this.petId,
    required this.ownerId,
    required this.doctorId,
    required this.doctorName,
    required this.diagnosis,
    required this.medicines,
    required this.notes,
    required this.createdAt,
  });

  factory Prescription.fromJson(Map<String, dynamic> json) {
    return Prescription(
      id: json['_id'] ?? '',
      prescriptionId: json['prescriptionId'] ?? '',
      bookingId: json['bookingId'] ?? '',
      petId: json['petId'] ?? '',
      ownerId: json['ownerId'] ?? '',
      doctorId: json['doctorId'] ?? '',
      doctorName: json['doctorName'] ?? '',
      diagnosis: json['diagnosis'] ?? '',
      medicines: (json['medicines'] as List<dynamic>?)?.map((m) => Medicine.fromJson(m)).toList() ?? [],
      notes: json['notes'] ?? '',
      createdAt: json['createdAt'] ?? '',
    );
  }
}
