import 'package:flutter/material.dart';
import '../models/booking_model.dart';
import '../services/api_service.dart';

class TodayAppointmentsScreen extends StatefulWidget {
  const TodayAppointmentsScreen({super.key});

  @override
  State<TodayAppointmentsScreen> createState() => _TodayAppointmentsScreenState();
}

class _TodayAppointmentsScreenState extends State<TodayAppointmentsScreen> {
  List<Booking> _todayBookings = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadTodayBookings();
  }

  Future<void> _loadTodayBookings() async {
    setState(() => _isLoading = true);
    try {
      final ownerId = await ApiService.getUserId();
      if (ownerId != null) {
        // Fetch both upcoming and past bookings to ensure we capture all appointments for today
        final upcoming = await ApiService.getBookings(ownerId);
        final history = await ApiService.getBookingHistory(ownerId);
        final allBookings = [...upcoming, ...history];
        final now = DateTime.now();
        final todayList = allBookings.where((b) {
          try {
            final date = DateTime.parse(b.bookingDate);
            return date.year == now.year && date.month == now.month && date.day == now.day;
          } catch (_) {
            return false;
          }
        }).toList();
        setState(() => _todayBookings = todayList);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Failed to load today's appointments")));
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    const Color primaryColor = Color(0xFF0EA5E9);
    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: const Text('Today\'s Appointments', style: TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: primaryColor))
          : RefreshIndicator(
              onRefresh: _loadTodayBookings,
              child: _todayBookings.isEmpty
                  ? ListView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      children: const [
                        SizedBox(height: 200),
                        Icon(Icons.event_busy, size: 80, color: Colors.grey),
                        SizedBox(height: 16),
                        Center(child: Text('No appointments for today', style: TextStyle(fontSize: 18, color: Colors.grey))),
                      ],
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _todayBookings.length,
                      itemBuilder: (context, index) {
                        final booking = _todayBookings[index];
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
                                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                                      decoration: BoxDecoration(color: _getStatusColor(booking.bookingStatus).withOpacity(0.1), borderRadius: BorderRadius.circular(20)),
                                      child: Text(booking.bookingStatus, style: TextStyle(color: _getStatusColor(booking.bookingStatus), fontWeight: FontWeight.bold, fontSize: 12)),
                                    ),
                                    if (booking.isEmergency)
                                      Container(
                                        margin: const EdgeInsets.only(left: 8),
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                        decoration: BoxDecoration(color: Colors.red, borderRadius: BorderRadius.circular(20)),
                                        child: const Text('EMERGENCY', style: TextStyle(color: Color(0xFFFFFFFF), fontWeight: FontWeight.bold, fontSize: 10)),
                                      ),
                                  ],
                                ),
                                const Divider(height: 24),
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(color: Colors.blue.withOpacity(0.1), shape: BoxShape.circle),
                                      child: const Icon(Icons.pets, color: Colors.blue),
                                    ),
                                    const SizedBox(width: 16),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(booking.petName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                                          Text(booking.bookingType, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    const Icon(Icons.person, size: 16, color: Colors.grey),
                                    const SizedBox(width: 8),
                                    Text(booking.doctorName, style: TextStyle(color: Colors.grey.shade800)),
                                    const SizedBox(width: 16),
                                    const Icon(Icons.access_time, size: 16, color: Colors.grey),
                                    const SizedBox(width: 8),
                                    Text('${booking.bookingDate} | ${booking.bookingTime}', style: TextStyle(color: Colors.grey.shade800)),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'Upcoming':
        return Colors.blue;
      case 'Completed':
        return Colors.green;
      case 'Rescheduled':
        return Colors.orange;
      case 'Cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}
