import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/booking_model.dart';
import '../models/doctor_model.dart';
import '../models/prescription_model.dart';
import '../models/reminder_model.dart';
import '../models/order_model.dart';
import '../models/schedule_model.dart';

class ApiService {
  static const String baseUrl = 'http://10.0.2.2:5000/api/auth';
  static const String bookingUrl = 'http://10.0.2.2:5000/api/bookings';
  static const String doctorUrl = 'http://10.0.2.2:5000/api/doctors';
  static const String prescriptionUrl = 'http://10.0.2.2:5000/api/prescriptions';
  static const String reminderUrl = 'http://10.0.2.2:5000/api/reminders';
  static const String orderUrl = 'http://10.0.2.2:5000/api/orders';
  static const String scheduleUrl = 'http://10.0.2.2:5000/api/schedules';
  static const String clinicUrl = 'http://10.0.2.2:5000/api/clinic';

  static Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'email': email, 'password': password}),
      );

      final data = jsonDecode(response.body);

      if (response.statusCode == 200) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('token', data['token']);
        await prefs.setString('userId', data['_id']);
        return {'success': true, 'data': data};
      } else {
        return {'success': false, 'message': data['message'] ?? 'Login failed'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Network error occurred'};
    }
  }

  static Future<Map<String, dynamic>> register(
      String name, String email, String phone, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/register'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'name': name,
          'email': email,
          'phone': phone,
          'password': password,
        }),
      );

      final data = jsonDecode(response.body);

      if (response.statusCode == 201) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('token', data['token']);
        await prefs.setString('userId', data['_id']);
        return {'success': true, 'data': data};
      } else {
        return {'success': false, 'message': data['message'] ?? 'Registration failed'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Network error occurred'};
    }
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    await prefs.remove('userId');
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  static Future<String?> getUserId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('userId');
  }

  static Future<Map<String, dynamic>> getUserProfile() async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No token found'};
      
      final response = await http.get(
        Uri.parse('$baseUrl/profile'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {'success': true, 'data': data};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to get profile'};
    } catch (e) {
      return {'success': false, 'message': 'Network error'};
    }
  }

  static Future<Map<String, dynamic>> updateUserProfile(Map<String, dynamic> profileData) async {
    try {
      final token = await getToken();
      if (token == null) return {'success': false, 'message': 'No token found'};
      
      final response = await http.put(
        Uri.parse('$baseUrl/profile'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
        body: jsonEncode(profileData),
      );

      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {'success': true, 'data': data};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to update profile'};
    } catch (e) {
      return {'success': false, 'message': 'Network error'};
    }
  }

  static Future<Map<String, dynamic>> getClinicLocation() async {
    try {
      final response = await http.get(Uri.parse(clinicUrl));
      if (response.statusCode == 200) {
        return {'success': true, 'data': jsonDecode(response.body)};
      }
      return {'success': false, 'message': 'Failed to get clinic location'};
    } catch (e) {
      return {'success': false, 'message': 'Network error'};
    }
  }

  // --- Booking APIs ---
  static Future<Map<String, dynamic>> createBooking(Booking booking) async {
    try {
      final response = await http.post(
        Uri.parse(bookingUrl),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(booking.toJson()),
      );
      final data = jsonDecode(response.body);
      if (response.statusCode == 201) {
        return {'success': true, 'data': Booking.fromJson(data['data'])};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to book'};
    } catch (e) {
      return {'success': false, 'message': 'Network error occurred'};
    }
  }

  static Future<List<Booking>> getBookings(String ownerId) async {
    final response = await http.get(Uri.parse('$bookingUrl/$ownerId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> bookingsJson = data['data'];
      return bookingsJson.map((json) => Booking.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load bookings');
    }
  }

  static Future<List<Booking>> getBookingHistory(String ownerId) async {
    final response = await http.get(Uri.parse('$bookingUrl/history/$ownerId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> bookingsJson = data['data'];
      return bookingsJson.map((json) => Booking.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load booking history');
    }
  }

  static Future<List<Booking>> getAllUserBookings(String ownerId) async {
    final response = await http.get(Uri.parse('$bookingUrl/all/$ownerId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> bookingsJson = data['data'];
      return bookingsJson.map((json) => Booking.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load all bookings');
    }
  }

  static Future<Map<String, dynamic>> rescheduleUserBooking(String bookingId, String bookingDate, String bookingTime) async {
    try {
      final response = await http.put(
        Uri.parse('$bookingUrl/reschedule/$bookingId'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'bookingDate': bookingDate,
          'bookingTime': bookingTime
        }),
      );
      final data = jsonDecode(response.body);
      return {
        'success': response.statusCode == 200,
        'message': data['message'] ?? 'Failed to reschedule booking'
      };
    } catch (e) {
      return {'success': false, 'message': 'Network error occurred'};
    }
  }

  static Future<List<Booking>> searchBookings(String query, {String? ownerId}) async {
    final params = {
      'query': query,
      if (ownerId != null) 'ownerId': ownerId,
    };
    final uri = Uri.parse('$bookingUrl/search').replace(queryParameters: params);
    final response = await http.get(uri);
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> bookingsJson = data['data'];
      return bookingsJson.map((json) => Booking.fromJson(json)).toList();
    } else {
      throw Exception('Failed to search bookings');
    }
  }

  static Future<Map<String, dynamic>> cancelBooking(String bookingId) async {
    final response = await http.put(Uri.parse('$bookingUrl/cancel/$bookingId'));
    final data = jsonDecode(response.body);
    return {
      'success': response.statusCode == 200,
      'message': data['message'] ?? 'Failed to cancel booking'
    };
  }

  static Future<List<String>> getBookedSlotsForDoctor(String doctorId, String date) async {
    final response = await http.get(Uri.parse('$bookingUrl/booked-slots/$doctorId/$date'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return List<String>.from(data['data'] ?? []);
    }
    return [];
  }

  // --- Admin Booking APIs ---
  static Future<List<Booking>> getAllBookings() async {
    final response = await http.get(Uri.parse('$bookingUrl/admin/all'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> bookingsJson = data['data'];
      return bookingsJson.map((json) => Booking.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load all bookings');
    }
  }

  static Future<bool> updateBookingStatus(String bookingId, String status) async {
    final response = await http.put(
      Uri.parse('$bookingUrl/admin/status/$bookingId'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'status': status}),
    );
    return response.statusCode == 200;
  }

  // --- Doctor APIs ---
  static Future<List<Doctor>> getDoctors() async {
    final response = await http.get(Uri.parse(doctorUrl));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> doctorsJson = data['data'];
      return doctorsJson.map((json) => Doctor.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load doctors');
    }
  }

  // --- Schedule APIs ---
  static Future<List<Schedule>> getSchedulesByDoctor(String doctorId) async {
    final response = await http.get(Uri.parse('$scheduleUrl/$doctorId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> schedulesJson = data['data'];
      return schedulesJson.map((json) => Schedule.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load schedules');
    }
  }

  // --- Prescription APIs ---
  static Future<List<Prescription>> getPrescriptionsByOwner(String ownerId) async {
    final response = await http.get(Uri.parse('$prescriptionUrl/owner/$ownerId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> prescriptionsJson = data['data'];
      return prescriptionsJson.map((json) => Prescription.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load medical history');
    }
  }

  static Future<List<Prescription>> searchHistory(String query, {String? ownerId}) async {
    final params = {
      'query': query,
      if (ownerId != null) 'ownerId': ownerId,
    };
    final uri = Uri.parse('$prescriptionUrl/search').replace(queryParameters: params);
    final response = await http.get(uri);
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> prescriptionsJson = data['data'];
      return prescriptionsJson.map((json) => Prescription.fromJson(json)).toList();
    } else {
      throw Exception('Failed to search history');
    }
  }

  // --- Reminder APIs ---
  static Future<List<Reminder>> getReminders(String ownerId) async {
    final response = await http.get(Uri.parse('$reminderUrl/$ownerId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> remindersJson = data['data'];
      return remindersJson.map((json) => Reminder.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load reminders');
    }
  }

  static Future<bool> markReminderCompleted(String reminderId) async {
    final response = await http.put(Uri.parse('$reminderUrl/complete/$reminderId'));
    return response.statusCode == 200;
  }

  // --- Order APIs ---
  static Future<Map<String, dynamic>> createOrder(Order order) async {
    try {
      final response = await http.post(
        Uri.parse(orderUrl),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(order.toJson()),
      );
      final data = jsonDecode(response.body);
      if (response.statusCode == 201) {
        return {'success': true, 'data': Order.fromJson(data['data'])};
      }
      return {'success': false, 'message': data['message'] ?? 'Failed to place order'};
    } catch (e) {
      return {'success': false, 'message': 'Network error occurred'};
    }
  }

  static Future<List<Order>> getOrders(String ownerId) async {
    final response = await http.get(Uri.parse('$orderUrl/$ownerId'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> ordersJson = data['data'];
      return ordersJson.map((json) => Order.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load orders');
    }
  }

  static Future<List<Order>> searchOrders(String query, {String? ownerId}) async {
    final params = {
      'query': query,
      if (ownerId != null) 'ownerId': ownerId,
    };
    final uri = Uri.parse('$orderUrl/search').replace(queryParameters: params);
    final response = await http.get(uri);
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      List<dynamic> ordersJson = data['data'];
      return ordersJson.map((json) => Order.fromJson(json)).toList();
    } else {
      throw Exception('Failed to search orders');
    }
  }
}
