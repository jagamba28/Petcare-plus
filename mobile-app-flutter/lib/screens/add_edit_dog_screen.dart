import 'package:flutter/material.dart';
import '../models/pet_model.dart';
import '../services/pet_service.dart';

class AddEditDogScreen extends StatefulWidget {
  final Pet? pet;

  const AddEditDogScreen({super.key, this.pet});

  @override
  State<AddEditDogScreen> createState() => _AddEditDogScreenState();
}

class _AddEditDogScreenState extends State<AddEditDogScreen> {
  final _formKey = GlobalKey<FormState>();
  final _petService = PetService();

  late TextEditingController _nameController;
  late TextEditingController _breedController;
  int _ageYears = 0;
  int _ageMonths = 0;
  late TextEditingController _weightController;
  late TextEditingController _allergiesController;

  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.pet?.petName ?? '');
    _breedController = TextEditingController(text: widget.pet?.breed ?? '');
    _ageYears = widget.pet?.ageYears ?? 0;
    _ageMonths = widget.pet?.ageMonths ?? 0;
    _weightController = TextEditingController(text: widget.pet?.weight.toString() ?? '');
    _allergiesController = TextEditingController(text: widget.pet?.allergies == 'None' ? '' : widget.pet?.allergies ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _breedController.dispose();
    _weightController.dispose();
    _allergiesController.dispose();
    super.dispose();
  }

  void _savePet() async {
    if (_formKey.currentState!.validate()) {
      setState(() => _isLoading = true);
      try {
        final newPet = Pet(
          id: widget.pet?.id ?? '',
          petId: widget.pet?.petId ?? '',
          petName: _nameController.text.trim(),
          breed: _breedController.text.trim(),
          ageYears: _ageYears,
          ageMonths: _ageMonths,
          weight: num.tryParse(_weightController.text.trim()) ?? 0,
          allergies: _allergiesController.text.trim().isEmpty ? 'None' : _allergiesController.text.trim(),
        );

        if (widget.pet == null) {
          await _petService.addPet(newPet);
        } else {
          await _petService.updatePet(newPet);
        }
        
        if (mounted) {
          Navigator.pop(context, true);
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
        }
      } finally {
        if (mounted) setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: Text(widget.pet == null ? 'Add Dog' : 'Edit Dog', style: const TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _buildTextField(
                controller: _nameController,
                label: 'Dog Name',
                icon: Icons.pets,
                validator: (value) => value!.isEmpty ? 'Please enter a name' : null,
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _breedController,
                label: 'Breed',
                icon: Icons.category,
                validator: (value) => value!.isEmpty ? 'Please enter a breed' : null,
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _buildDropdownField(
                      label: 'Years',
                      icon: Icons.cake,
                      value: _ageYears,
                      items: List.generate(31, (index) => index),
                      onChanged: (val) => setState(() => _ageYears = val!),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: _buildDropdownField(
                      label: 'Months',
                      icon: Icons.calendar_month,
                      value: _ageMonths,
                      items: List.generate(12, (index) => index),
                      onChanged: (val) => setState(() => _ageMonths = val!),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _weightController,
                label: 'Weight (kg)',
                icon: Icons.scale,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                validator: (value) => value!.isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              _buildTextField(
                controller: _allergiesController,
                label: 'Allergies (Optional)',
                icon: Icons.medical_information,
              ),
              const SizedBox(height: 32),
              ElevatedButton(
                onPressed: _isLoading ? null : _savePet,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF0EA5E9),
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  elevation: 5,
                ),
                child: _isLoading 
                    ? const SizedBox(height: 24, width: 24, child: CircularProgressIndicator(color: Color(0xFFFFFFFF), strokeWidth: 3))
                    : const Text('Save Profile', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFFFFFFFF))),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required IconData icon,
    TextInputType? keyboardType,
    String? Function(String?)? validator,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      validator: validator,
      style: const TextStyle(fontWeight: FontWeight.w500),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: const TextStyle(color: Color(0x8A0F172A)),
        prefixIcon: Icon(icon, color: const Color(0xFF0EA5E9)),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        filled: true,
        fillColor: Color(0xFFFFFFFF),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        errorStyle: const TextStyle(color: Color(0xFFFBBF24)),
      ),
    );
  }

  Widget _buildDropdownField({
    required String label,
    required IconData icon,
    required int value,
    required List<int> items,
    required void Function(int?) onChanged,
  }) {
    return DropdownButtonFormField<int>(
      initialValue: value,
      items: items.map((int item) {
        return DropdownMenuItem<int>(
          value: item,
          child: Text(item.toString()),
        );
      }).toList(),
      onChanged: onChanged,
      style: const TextStyle(fontWeight: FontWeight.w500, color: Color(0xFF0F172A)),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: const TextStyle(color: Color(0x8A0F172A)),
        prefixIcon: Icon(icon, color: const Color(0xFF0EA5E9)),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        filled: true,
        fillColor: Color(0xFFFFFFFF),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      ),
    );
  }
}
