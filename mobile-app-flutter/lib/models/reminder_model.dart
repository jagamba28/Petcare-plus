class Reminder {
  final String id;
  final String reminderId;
  final String ownerId;
  final String petId;
  final String petName;
  final String prescriptionId;
  final String medicineName;
  final String dosage;
  final String frequency;
  final String date;
  final String time;
  final bool completed;

  Reminder({
    required this.id,
    required this.reminderId,
    required this.ownerId,
    required this.petId,
    required this.petName,
    required this.prescriptionId,
    required this.medicineName,
    required this.dosage,
    required this.frequency,
    required this.date,
    required this.time,
    required this.completed,
  });

  factory Reminder.fromJson(Map<String, dynamic> json) {
    return Reminder(
      id: json['_id'] ?? '',
      reminderId: json['reminderId'] ?? '',
      ownerId: json['ownerId'] ?? '',
      petId: json['petId'] ?? '',
      petName: json['petName'] ?? '',
      prescriptionId: json['prescriptionId'] ?? '',
      medicineName: json['medicineName'] ?? '',
      dosage: json['dosage'] ?? '',
      frequency: json['frequency'] ?? '',
      date: json['date'] ?? '',
      time: json['time'] ?? '',
      completed: json['completed'] ?? false,
    );
  }
}
