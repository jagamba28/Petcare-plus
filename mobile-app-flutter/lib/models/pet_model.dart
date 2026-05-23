class Pet {
  final String id;
  final String petId;
  final String petName;
  final String breed;
  final int ageYears;
  final int ageMonths;
  final num weight;
  final String allergies;
  final String profileImage;

  Pet({
    required this.id,
    required this.petId,
    required this.petName,
    required this.breed,
    required this.ageYears,
    required this.ageMonths,
    required this.weight,
    required this.allergies,
    this.profileImage = '',
  });

  factory Pet.fromJson(Map<String, dynamic> json) {
    return Pet(
      id: json['_id'],
      petId: json['petId'] ?? '',
      petName: json['petName'],
      breed: json['breed'],
      ageYears: json['ageYears'] is int ? json['ageYears'] : int.tryParse(json['ageYears']?.toString() ?? '0') ?? 0,
      ageMonths: json['ageMonths'] is int ? json['ageMonths'] : int.tryParse(json['ageMonths']?.toString() ?? '0') ?? 0,
      weight: json['weight'] is num ? json['weight'] : num.tryParse(json['weight'].toString()) ?? 0,
      allergies: json['allergies'] ?? 'None',
      profileImage: json['profileImage'] ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'petName': petName,
      'breed': breed,
      'ageYears': ageYears,
      'ageMonths': ageMonths,
      'weight': weight,
      'allergies': allergies,
      'profileImage': profileImage,
    };
  }
}
