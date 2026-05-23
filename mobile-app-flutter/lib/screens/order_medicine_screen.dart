import 'package:flutter/material.dart';
import '../models/order_model.dart';
import '../models/prescription_model.dart';
import '../services/api_service.dart';

class OrderMedicineScreen extends StatefulWidget {
  final Prescription? initialPrescription;

  const OrderMedicineScreen({super.key, this.initialPrescription});

  @override
  State<OrderMedicineScreen> createState() => _OrderMedicineScreenState();
}

class _OrderMedicineScreenState extends State<OrderMedicineScreen> {
  Prescription? _selectedPrescription;
  List<Prescription> _prescriptions = [];
  bool _isLoading = true;
  bool _isSubmitting = false;
  
  List<OrderedMedicine> _cart = [];
  String _paymentMethod = 'Online Payment';

  @override
  void initState() {
    super.initState();
    if (widget.initialPrescription != null) {
      _selectedPrescription = widget.initialPrescription;
      _populateCartFromPrescription();
      _isLoading = false;
    } else {
      _loadPrescriptions();
    }
  }

  void _populateCartFromPrescription() {
    if (_selectedPrescription == null) return;
    _cart = _selectedPrescription!.medicines.map((med) => OrderedMedicine(
      medicineName: med.medicineName,
      quantity: 1,
      price: 15.0, // Mock fixed price per medicine for UI purposes
    )).toList();
  }

  Future<void> _loadPrescriptions() async {
    setState(() => _isLoading = true);
    try {
      final ownerId = await ApiService.getUserId();
      if (ownerId != null) {
        final history = await ApiService.getPrescriptionsByOwner(ownerId);
        setState(() {
          _prescriptions = history;
          if (_prescriptions.isNotEmpty) {
            _selectedPrescription = _prescriptions.first;
            _populateCartFromPrescription();
          }
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to load prescriptions')));
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  num get _totalPrice {
    return _cart.fold(0, (sum, item) => sum + (item.price * item.quantity));
  }

  void _updateQuantity(int index, int delta) {
    setState(() {
      int newQty = _cart[index].quantity + delta;
      if (newQty > 0) {
        _cart[index] = OrderedMedicine(
          medicineName: _cart[index].medicineName,
          quantity: newQty,
          price: _cart[index].price,
        );
      }
    });
  }

  void _placeOrder() async {
    if (_cart.isEmpty || _selectedPrescription == null) return;

    setState(() => _isSubmitting = true);

    final ownerId = await ApiService.getUserId();
    if (ownerId == null) return;

    final order = Order(
      id: '',
      orderId: '',
      ownerId: ownerId,
      petId: _selectedPrescription!.petId,
      prescriptionId: _selectedPrescription!.id,
      medicines: _cart,
      totalPrice: _totalPrice,
      paymentMethod: _paymentMethod,
      paymentStatus: _paymentMethod == 'Online Payment' ? 'Paid' : 'Pending',
      deliveryStatus: 'Processing',
      orderDate: DateTime.now().toIso8601String(),
    );

    final result = await ApiService.createOrder(order);
    
    if (mounted) {
      setState(() => _isSubmitting = false);
      if (result['success']) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Order placed successfully!'), backgroundColor: Colors.green));
        Navigator.pop(context);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(result['message']), backgroundColor: Colors.red));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    const Color primaryColor = Color(0xFF0EA5E9);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: const Text('Order Medicines', style: TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: primaryColor))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(24.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (widget.initialPrescription == null) ...[
                    const Text('Select Prescription', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                    const SizedBox(height: 8),
                    _buildDropdown(),
                    const SizedBox(height: 24),
                  ],
                  if (_cart.isNotEmpty) ...[
                    const Text('Order Items', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                    const SizedBox(height: 16),
                    ..._cart.asMap().entries.map((entry) => _buildCartItem(entry.key, entry.value)),
                    const SizedBox(height: 24),
                    const Text('Payment Method', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                    const SizedBox(height: 16),
                    _buildPaymentOption('Online Payment', Icons.credit_card),
                    const SizedBox(height: 12),
                    _buildPaymentOption('Cash On Delivery', Icons.money),
                    const SizedBox(height: 32),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Color(0xFFFFFFFF),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: Colors.grey.shade300),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Total Price', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                          Text('\$${_totalPrice.toStringAsFixed(2)}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Color(0xFFFBBF24))),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: double.infinity,
                      height: 56,
                      child: ElevatedButton(
                        onPressed: _isSubmitting ? null : _placeOrder,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: primaryColor,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        ),
                        child: _isSubmitting
                            ? const CircularProgressIndicator(color: Color(0xFFFFFFFF))
                            : const Text('Place Order', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFFFFFFFF))),
                      ),
                    )
                  ] else ...[
                    const Center(child: Text('No medicines found in this prescription.', style: TextStyle(fontSize: 16, color: Colors.grey))),
                  ]
                ],
              ),
            ),
    );
  }

  Widget _buildDropdown() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      decoration: BoxDecoration(
        color: Color(0xFFFFFFFF),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade300),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<Prescription>(
          value: _selectedPrescription,
          isExpanded: true,
          hint: const Text('Select Prescription'),
          items: _prescriptions.map((Prescription p) {
            return DropdownMenuItem<Prescription>(
              value: p,
              child: Text('${p.prescriptionId} - ${p.diagnosis}'),
            );
          }).toList(),
          onChanged: (Prescription? newValue) {
            setState(() {
              _selectedPrescription = newValue;
              _populateCartFromPrescription();
            });
          },
        ),
      ),
    );
  }

  Widget _buildCartItem(int index, OrderedMedicine item) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: Colors.blue.withOpacity(0.1), shape: BoxShape.circle),
              child: const Icon(Icons.medication, color: Colors.blue),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.medicineName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                  const SizedBox(height: 4),
                  Text('\$${item.price.toStringAsFixed(2)} / ea', style: TextStyle(color: Colors.grey.shade600)),
                ],
              ),
            ),
            Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.remove_circle_outline, color: Colors.grey),
                  onPressed: () => _updateQuantity(index, -1),
                ),
                Text('${item.quantity}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                IconButton(
                  icon: const Icon(Icons.add_circle_outline, color: Color(0xFF0EA5E9)),
                  onPressed: () => _updateQuantity(index, 1),
                ),
              ],
            )
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentOption(String title, IconData icon) {
    final isSelected = _paymentMethod == title;
    return GestureDetector(
      onTap: () => setState(() => _paymentMethod = title),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isSelected ? const Color(0xFF0EA5E9).withOpacity(0.1) : Color(0xFFFFFFFF),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: isSelected ? const Color(0xFF0EA5E9) : Colors.grey.shade300),
        ),
        child: Row(
          children: [
            Icon(icon, color: isSelected ? const Color(0xFF0EA5E9) : Colors.grey),
            const SizedBox(width: 16),
            Text(title, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: isSelected ? const Color(0xFF0F172A) : Color(0xDD0F172A))),
            const Spacer(),
            if (isSelected) const Icon(Icons.check_circle, color: Color(0xFF0EA5E9)),
          ],
        ),
      ),
    );
  }
}
