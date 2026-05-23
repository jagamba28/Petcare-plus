import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/pet_model.dart';
import 'api_service.dart';

class PetService {
  // Update to your backend URL (use 10.0.2.2 for Android emulator or your local IP for physical device)
  static const String baseUrl = 'http://10.0.2.2:5000/api/pets';

  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  Future<List<Pet>> getPets() async {
    final token = await _getToken();
    final userId = await ApiService.getUserId();
    
    if (token == null || userId == null) throw Exception('No token or userId found');

    final response = await http.get(
      Uri.parse('$baseUrl/$userId'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );

    if (response.statusCode == 200) {
      final List<dynamic> jsonList = json.decode(response.body);
      return jsonList.map((json) => Pet.fromJson(json)).toList();
    } else {
      throw Exception('Failed to load pets');
    }
  }

  Future<Pet> addPet(Pet pet) async {
    final token = await _getToken();
    if (token == null) throw Exception('No token found');

    final response = await http.post(
      Uri.parse(baseUrl),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
      body: json.encode(pet.toJson()),
    );

    if (response.statusCode == 201) {
      return Pet.fromJson(json.decode(response.body));
    } else {
      throw Exception('Failed to add pet: ${response.body}');
    }
  }

  Future<Pet> updatePet(Pet pet) async {
    final token = await _getToken();
    if (token == null) throw Exception('No token found');

    final response = await http.put(
      Uri.parse('$baseUrl/${pet.id}'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
      body: json.encode(pet.toJson()),
    );

    if (response.statusCode == 200) {
      return Pet.fromJson(json.decode(response.body));
    } else {
      throw Exception('Failed to update pet');
    }
  }

  Future<void> deletePet(String id) async {
    final token = await _getToken();
    if (token == null) throw Exception('No token found');

    final response = await http.delete(
      Uri.parse('$baseUrl/$id'),
      headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json',
      },
    );

    if (response.statusCode != 200) {
      throw Exception('Failed to delete pet');
    }
  }
}
