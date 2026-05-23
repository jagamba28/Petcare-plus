import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:geolocator/geolocator.dart';

class LocationService {
  /// Returns a map containing the full address and the pincode (postcode)
  /// using the Nominatim OpenStreetMap reverse‑geocoding API.
  /// Example response keys: 'address' and 'pincode'.
  static Future<Map<String, String>> getAddressFromLatLng(double lat, double lng) async {
    final url = Uri.parse('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=$lat&lon=$lng');
    final response = await http.get(url, headers: {
      'User-Agent': 'PetCarePlusApp/1.0 (your@email.com)',
    });
    if (response.statusCode != 200) {
      throw Exception('Failed to reverse geocode location');
    }
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    final address = data['display_name'] as String? ?? '';
    String pincode = '';
    if (data['address'] != null && data['address'] is Map) {
      final addrMap = data['address'] as Map<String, dynamic>;
      pincode = addrMap['postcode']?.toString() ?? '';
    }
    return {'address': address, 'pincode': pincode};
  }

  /// Obtains the current GPS location, handling permission requests.
  static Future<Position> getCurrentLocation() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      throw Exception('Location services are disabled.');
    }
    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        throw Exception('Location permissions denied.');
      }
    }
    if (permission == LocationPermission.deniedForever) {
      throw Exception('Location permissions are permanently denied.');
    }
    return await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
  }
}
