class ScheduleBlock {
  final String blockId;
  final String startTime;
  final String endTime;
  final String bookingType;
  final bool isAvailable;
  final bool isBooked;

  ScheduleBlock({
    required this.blockId,
    required this.startTime,
    required this.endTime,
    required this.bookingType,
    required this.isAvailable,
    required this.isBooked,
  });

  factory ScheduleBlock.fromJson(Map<String, dynamic> json) {
    return ScheduleBlock(
      blockId: json['blockId'] ?? '',
      startTime: json['startTime'] ?? '',
      endTime: json['endTime'] ?? '',
      bookingType: json['bookingType'] ?? '',
      isAvailable: json['isAvailable'] ?? true,
      isBooked: json['isBooked'] ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'blockId': blockId,
      'startTime': startTime,
      'endTime': endTime,
      'bookingType': bookingType,
      'isAvailable': isAvailable,
      'isBooked': isBooked,
    };
  }
}

class Schedule {
  final String id;
  final String scheduleId;
  final String doctorId;
  final String doctorName;
  final String day;
  final bool isDoctorAvailable;
  final List<ScheduleBlock> scheduleBlocks;

  Schedule({
    required this.id,
    required this.scheduleId,
    required this.doctorId,
    required this.doctorName,
    required this.day,
    required this.isDoctorAvailable,
    required this.scheduleBlocks,
  });

  factory Schedule.fromJson(Map<String, dynamic> json) {
    var list = json['scheduleBlocks'] as List? ?? [];
    List<ScheduleBlock> blocksList = list.map((i) => ScheduleBlock.fromJson(i)).toList();

    return Schedule(
      id: json['_id'] ?? '',
      scheduleId: json['scheduleId'] ?? '',
      doctorId: json['doctorId'] ?? '',
      doctorName: json['doctorName'] ?? '',
      day: json['day'] ?? '',
      isDoctorAvailable: json['isDoctorAvailable'] ?? true,
      scheduleBlocks: blocksList,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'doctorId': doctorId,
      'doctorName': doctorName,
      'day': day,
      'isDoctorAvailable': isDoctorAvailable,
      'scheduleBlocks': scheduleBlocks.map((s) => s.toJson()).toList(),
    };
  }
}
