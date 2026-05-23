import 'package:flutter/material.dart';
import '../models/pet_model.dart';
import '../services/pet_service.dart';
import 'package:shimmer/shimmer.dart';
import 'add_edit_dog_screen.dart';

class MyDogsScreen extends StatefulWidget {
  const MyDogsScreen({super.key});

  @override
  State<MyDogsScreen> createState() => _MyDogsScreenState();
}

class _MyDogsScreenState extends State<MyDogsScreen> {
  final PetService _petService = PetService();
  List<Pet> _pets = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchPets();
  }

  Future<void> _fetchPets() async {
    setState(() => _isLoading = true);
    try {
      final pets = await _petService.getPets();
      setState(() {
        _pets = pets;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: ${e.toString()}')));
      }
    }
  }

  Future<void> _deletePet(String id) async {
    try {
      await _petService.deletePet(id);
      _fetchPets();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Delete Error: ${e.toString()}')));
      }
    }
  }

  void _showDeleteConfirm(String id, String name) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Pet'),
        content: Text('Are you sure you want to delete $name?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              _deletePet(id);
            },
            child: const Text('Delete', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const Color primaryColor = Color(0xFF0EA5E9);
    const Color secondaryColor = Color(0xFF0F172A);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: Text('My Dogs', style: TextStyle(color: secondaryColor, fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: IconThemeData(color: secondaryColor),
      ),
      body: _isLoading
          ? _buildShimmerLoading()
          : _pets.isEmpty
              ? _buildEmptyState(primaryColor)
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _pets.length,
                  itemBuilder: (context, index) {
                    final pet = _pets[index];
                    return _buildPetCard(pet, primaryColor, secondaryColor);
                  },
                ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: primaryColor,
        onPressed: () async {
          final result = await Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const AddEditDogScreen()),
          );
          if (result == true) {
            _fetchPets();
          }
        },
        icon: const Icon(Icons.add, color: Color(0xFFFFFFFF)),
        label: const Text('Add Dog', style: TextStyle(color: Color(0xFFFFFFFF), fontWeight: FontWeight.bold)),
      ),
    );
  }

  Widget _buildShimmerLoading() {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: 4,
      itemBuilder: (context, index) {
        return Shimmer.fromColors(
          baseColor: Colors.grey.shade200,
          highlightColor: Colors.grey.shade50,
          child: Container(
            margin: const EdgeInsets.only(bottom: 16),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Row(
              children: [
                Container(width: 70, height: 70, decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle)),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(width: 120, height: 20, color: Colors.white),
                      const SizedBox(height: 8),
                      Container(width: double.infinity, height: 16, color: Colors.white),
                      const SizedBox(height: 4),
                      Container(width: 80, height: 16, color: Colors.white),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildEmptyState(Color primaryColor) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.pets, size: 80, color: Colors.grey.shade300),
          const SizedBox(height: 16),
          const Text('No dogs added yet', style: TextStyle(fontSize: 20, color: Colors.grey, fontWeight: FontWeight.w500)),
          const SizedBox(height: 8),
          const Text('Add your furry friend to get started!', style: TextStyle(color: Colors.grey)),
        ],
      ),
    );
  }

  String _formatAge(int years, int months) {
    if (years == 0 && months == 0) return 'Newborn';
    if (years == 0) return '$months month${months == 1 ? '' : 's'}';
    if (months == 0) return '$years year${years == 1 ? '' : 's'}';
    return '$years year${years == 1 ? '' : 's'} $months month${months == 1 ? '' : 's'}';
  }

  Widget _buildPetCard(Pet pet, Color primaryColor, Color secondaryColor) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Color(0xFFFFFFFF),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Color(0xFF0F172A).withOpacity(0.05),
            blurRadius: 15,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () async {
            final result = await Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => AddEditDogScreen(pet: pet)),
            );
            if (result == true) {
              _fetchPets();
            }
          },
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Hero(
                  tag: 'pet_avatar_${pet.id}',
                  child: CircleAvatar(
                    radius: 35,
                    backgroundColor: primaryColor.withOpacity(0.2),
                    child: Text(
                      pet.petName.substring(0, 1).toUpperCase(),
                      style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: primaryColor),
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            pet.petName,
                            style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: secondaryColor),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFBBF24).withOpacity(0.2),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              pet.petId,
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFFFBBF24)),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${pet.breed} • ${_formatAge(pet.ageYears, pet.ageMonths)} • ${pet.weight} kg',
                        style: const TextStyle(color: Colors.grey, fontWeight: FontWeight.w500),
                      ),
                      const SizedBox(height: 4),
                      if (pet.allergies.isNotEmpty && pet.allergies != 'None')
                        Row(
                          children: [
                            const Icon(Icons.warning_amber_rounded, size: 14, color: Color(0xFFFBBF24)),
                            const SizedBox(width: 4),
                            Text(
                              pet.allergies,
                              style: const TextStyle(fontSize: 12, color: Color(0xFFFBBF24), fontWeight: FontWeight.w500),
                            ),
                          ],
                        ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline, color: Colors.redAccent),
                  onPressed: () => _showDeleteConfirm(pet.id, pet.petName),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
