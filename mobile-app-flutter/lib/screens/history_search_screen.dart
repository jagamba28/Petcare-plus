import 'package:flutter/material.dart';
import '../models/booking_model.dart';
import '../models/prescription_model.dart';
import '../models/order_model.dart';
import '../services/api_service.dart';
import 'prescription_screen.dart';

class HistorySearchScreen extends StatefulWidget {
  const HistorySearchScreen({super.key});

  @override
  State<HistorySearchScreen> createState() => _HistorySearchScreenState();
}

class _HistorySearchScreenState extends State<HistorySearchScreen> with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  final _searchController = TextEditingController();
  List<Booking> _bookingResults = [];
  List<Prescription> _prescriptionResults = [];
  List<Order> _orderResults = [];
  bool _isLoading = false;
  bool _hasSearched = false;

  Future<void> _performSearch() async {
    final query = _searchController.text.trim();
    if (query.isEmpty) return;

    setState(() {
      _isLoading = true;
      _hasSearched = true;
    });

    try {
      final ownerId = await ApiService.getUserId();
      final bResults = await ApiService.searchBookings(query, ownerId: ownerId);
      final pResults = await ApiService.searchHistory(query, ownerId: ownerId);
      final oResults = await ApiService.searchOrders(query, ownerId: ownerId);
      setState(() {
        _bookingResults = bResults;
        _prescriptionResults = pResults;
        _orderResults = oResults;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Search failed')));
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    const Color primaryColor = Color(0xFF0EA5E9);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: const Text('History', style: TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Search Booking ID, Prescription ID, or Order ID',
                filled: true,
                fillColor: Color(0xFFFFFFFF),
                prefixIcon: const Icon(Icons.search),
                suffixIcon: IconButton(
                  icon: const Icon(Icons.clear),
                  onPressed: () {
                    _searchController.clear();
                    setState(() {
                      _bookingResults = [];
                      _prescriptionResults = [];
                      _orderResults = [];
                      _hasSearched = false;
                    });
                  },
                ),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: BorderSide.none,
                ),
              ),
              onSubmitted: (_) => _performSearch(),
            ),
            const SizedBox(height: 16),
            Expanded(
              child: _isLoading
                  ? const Center(child: CircularProgressIndicator(color: primaryColor))
                  : _hasSearched && _bookingResults.isEmpty && _prescriptionResults.isEmpty && _orderResults.isEmpty
                      ? const Center(child: Text('No results found'))
                      : ListView(
                          children: [
                            if (_bookingResults.isNotEmpty) ...[
                              const Padding(
                                padding: EdgeInsets.symmetric(vertical: 8.0),
                                child: Text('Bookings', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                              ),
                              ..._bookingResults.map((b) => _buildBookingCard(b)),
                            ],
                            if (_prescriptionResults.isNotEmpty) ...[
                              const Padding(
                                padding: EdgeInsets.symmetric(vertical: 8.0),
                                child: Text('Prescriptions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                              ),
                              ..._prescriptionResults.map((p) => _buildPrescriptionCard(p)),
                            ],
                            if (_orderResults.isNotEmpty) ...[
                              const Padding(
                                padding: EdgeInsets.symmetric(vertical: 8.0),
                                child: Text('Orders', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                              ),
                              ..._orderResults.map((o) => _buildOrderCard(o)),
                            ],
                          ],
                        ),
            )
          ],
        ),
      ),
    );
  }

  Widget _buildBookingCard(Booking booking) {
    final statusColor = _getBookingStatusColor(booking.bookingStatus);
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(booking.bookingId, style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0EA5E9))),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: statusColor.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    booking.bookingStatus,
                    style: TextStyle(color: statusColor, fontWeight: FontWeight.bold, fontSize: 12),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text('${booking.petName} - ${booking.bookingType}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text('Doctor: ${booking.doctorName}', style: TextStyle(color: Colors.grey.shade700)),
            const SizedBox(height: 4),
            Text('${booking.bookingDate} | ${booking.bookingTime}', style: TextStyle(color: Colors.grey.shade700)),
            if (booking.bookingStatus == 'Cancelled') ...[
              const SizedBox(height: 8),
              Text('Refund: ${booking.refundStatus}', style: const TextStyle(color: Colors.green, fontWeight: FontWeight.bold)),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildPrescriptionCard(Prescription prescription) {
    return GestureDetector(
      onTap: () {
        Navigator.push(context, MaterialPageRoute(builder: (context) => PrescriptionScreen(prescription: prescription)));
      },
      child: Card(
        margin: const EdgeInsets.only(bottom: 16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        elevation: 2,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(prescription.prescriptionId, style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0EA5E9))),
              const SizedBox(height: 8),
              Text(prescription.diagnosis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              const SizedBox(height: 4),
              Text(prescription.doctorName, style: TextStyle(color: Colors.grey.shade600)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildOrderCard(Order order) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(order.orderId, style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFFFBBF24))),
            const SizedBox(height: 8),
            Text('${order.medicines.length} Items - \$${order.totalPrice}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text('Delivery: ${order.deliveryStatus}', style: TextStyle(color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }

  Color _getBookingStatusColor(String status) {
    switch (status) {
      case 'Upcoming':
        return Colors.blue;
      case 'Completed':
        return Colors.green;
      case 'Cancelled':
        return Colors.red;
      case 'Rescheduled':
        return Colors.orange;
      default:
        return Colors.grey;
    }
  }
}
