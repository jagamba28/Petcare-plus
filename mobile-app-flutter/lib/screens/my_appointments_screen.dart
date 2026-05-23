import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shimmer/shimmer.dart';
import '../models/booking_model.dart';
import '../services/api_service.dart';

class MyBookingsScreen extends StatefulWidget {
  const MyBookingsScreen({super.key});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class MyAppointmentsScreen extends MyBookingsScreen {
  const MyAppointmentsScreen({super.key});
}

class _MyBookingsScreenState extends State<MyBookingsScreen> with SingleTickerProviderStateMixin, AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  late TabController _tabController;
  
  List<Booking> _upcomingBookings = [];
  List<Booking> _completedBookings = [];
  List<Booking> _rescheduledBookings = [];
  List<Booking> _cancelledBookings = [];
  
  Map<String, dynamic>? _clinicLocation;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _loadBookings();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadBookings() async {
    setState(() => _isLoading = true);
    try {
      final ownerId = await ApiService.getUserId();
      if (ownerId != null) {
        final allBookings = await ApiService.getAllUserBookings(ownerId);
        final clinicRes = await ApiService.getClinicLocation();
        
        setState(() {
          _upcomingBookings = allBookings.where((b) => b.bookingStatus == 'Upcoming' || b.bookingStatus == 'Confirmed').toList();
          _completedBookings = allBookings.where((b) => b.bookingStatus == 'Completed').toList();
          _rescheduledBookings = allBookings.where((b) => b.bookingStatus == 'Rescheduled').toList();
          _cancelledBookings = allBookings.where((b) => b.bookingStatus == 'Cancelled').toList();
          
          if (clinicRes['success']) {
            _clinicLocation = clinicRes['data'];
          }
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to load bookings')));
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  bool _isMoreThan24Hours(String dateStr, String timeStr) {
    try {
      // Parse time manually: "09:30 AM" -> hours, minutes
      final parts = timeStr.split(' ');
      if (parts.length != 2) return false;
      
      final timeParts = parts[0].split(':');
      if (timeParts.length != 2) return false;
      
      int hours = int.parse(timeParts[0]);
      final int minutes = int.parse(timeParts[1]);
      
      if (hours == 12) {
        hours = parts[1].toUpperCase() == 'AM' ? 0 : 12;
      } else if (parts[1].toUpperCase() == 'PM') {
        hours += 12;
      }
      
      final dateParts = dateStr.split('-');
      if (dateParts.length != 3) return false;
      
      final appointmentDate = DateTime(
        int.parse(dateParts[0]), 
        int.parse(dateParts[1]), 
        int.parse(dateParts[2]),
        hours,
        minutes
      );
      
      final now = DateTime.now();
      final difference = appointmentDate.difference(now);
      
      return difference.inHours >= 24;
    } catch (e) {
      return false;
    }
  }

  Future<void> _cancelBooking(String id, bool within24Hours) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cancel Booking'),
        content: Text(within24Hours 
          ? 'Are you sure you want to cancel this booking?\n\nWARNING: Cancellations within 24 hours of the appointment are NON-REFUNDABLE.'
          : 'Are you sure you want to cancel this booking?\n\nIf payment was completed, your refund will be processed back to you automatically.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('No')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Yes', style: TextStyle(color: Colors.red))),
        ],
      ),
    );

    if (confirm == true) {
      final result = await ApiService.cancelBooking(id);
      if (result['success']) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(result['message'] ?? 'Booking cancelled. Refund processed.'),
              backgroundColor: Colors.green,
            ),
          );
          _loadBookings();
        }
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(result['message'] ?? 'Failed to cancel booking'), backgroundColor: Colors.red));
        }
      }
    }
  }

  Future<void> _showRescheduleDialog(Booking booking) async {
    DateTime? selectedDate = DateTime.now().add(const Duration(days: 1));
    String? selectedTime;
    List<String> bookedSlots = [];
    bool isLoadingSlots = false;

    // Generate slots from 09:00 AM to 06:00 PM
    List<String> generateTimeSlots() {
      List<String> slots = [];
      for (int i = 9; i <= 18; i++) {
        String hour = (i > 12 ? i - 12 : i).toString().padLeft(2, '0');
        String ampm = i >= 12 ? 'PM' : 'AM';
        if (i == 12) hour = '12';
        slots.add('$hour:00 $ampm');
        if (i != 18) slots.add('$hour:30 $ampm');
      }
      return slots;
    }

    final allSlots = generateTimeSlots();

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (BuildContext context) {
        return StatefulBuilder(
          builder: (BuildContext context, StateSetter setModalState) {
            
            Future<void> fetchSlots(DateTime date) async {
              setModalState(() => isLoadingSlots = true);
              final dateStr = DateFormat('yyyy-MM-dd').format(date);
              final slots = await ApiService.getBookedSlotsForDoctor(booking.doctorId, dateStr);
              setModalState(() {
                bookedSlots = slots;
                isLoadingSlots = false;
                selectedTime = null;
              });
            }

            return Padding(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom,
                left: 20, right: 20, top: 20,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Reschedule Booking', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                      IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
                    ],
                  ),
                  const SizedBox(height: 10),
                  const Text('Select New Date', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  InkWell(
                    onTap: () async {
                      final picked = await showDatePicker(
                        context: context,
                        initialDate: selectedDate ?? DateTime.now().add(const Duration(days: 1)),
                        firstDate: DateTime.now().add(const Duration(days: 1)),
                        lastDate: DateTime.now().add(const Duration(days: 90)),
                      );
                      if (picked != null) {
                        setModalState(() => selectedDate = picked);
                        await fetchSlots(picked);
                      }
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      decoration: BoxDecoration(
                        border: Border.all(color: Colors.grey.shade300),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(selectedDate != null ? DateFormat('yyyy-MM-dd').format(selectedDate!) : 'Choose Date'),
                          const Icon(Icons.calendar_today, color: Color(0xFF0EA5E9)),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  const Text('Select Available Time', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  
                  if (selectedDate == null)
                    const Padding(
                      padding: EdgeInsets.all(16.0),
                      child: Text('Please select a date first', style: TextStyle(color: Colors.grey)),
                    )
                  else if (isLoadingSlots)
                    const Padding(
                      padding: EdgeInsets.all(20.0),
                      child: Center(child: CircularProgressIndicator()),
                    )
                  else
                    SizedBox(
                      height: 200,
                      child: GridView.builder(
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 3,
                          childAspectRatio: 2.5,
                          crossAxisSpacing: 10,
                          mainAxisSpacing: 10,
                        ),
                        itemCount: allSlots.length,
                        itemBuilder: (context, index) {
                          final slot = allSlots[index];
                          final isBooked = bookedSlots.contains(slot) && !(booking.bookingDate == DateFormat('yyyy-MM-dd').format(selectedDate!) && booking.bookingTime == slot);
                          
                          return InkWell(
                            onTap: isBooked ? null : () {
                              setModalState(() => selectedTime = slot);
                            },
                            child: Container(
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: isBooked 
                                    ? Colors.grey.shade200 
                                    : selectedTime == slot 
                                        ? const Color(0xFF0EA5E9) 
                                        : Color(0xFFFFFFFF),
                                border: Border.all(
                                  color: isBooked 
                                      ? Colors.transparent 
                                      : selectedTime == slot 
                                          ? const Color(0xFF0EA5E9) 
                                          : Colors.grey.shade300
                                ),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                slot,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: isBooked 
                                      ? Colors.grey.shade400 
                                      : selectedTime == slot 
                                          ? Color(0xFFFFFFFF) 
                                          : Color(0xDD0F172A),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: (selectedDate != null && selectedTime != null) ? () async {
                        final dateStr = DateFormat('yyyy-MM-dd').format(selectedDate!);
                        Navigator.pop(context); // Close modal
                        
                        setState(() => _isLoading = true);
                        final result = await ApiService.rescheduleUserBooking(booking.id, dateStr, selectedTime!);
                        
                        if (result['success']) {
                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Booking rescheduled successfully'), backgroundColor: Colors.green),
                            );
                            _loadBookings();
                          }
                        } else {
                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text(result['message'] ?? 'Failed to reschedule'), backgroundColor: Colors.red),
                            );
                            setState(() => _isLoading = false);
                          }
                        }
                      } : null,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0EA5E9),
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: const Text('Confirm Reschedule', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    ),
                  ),
                  const SizedBox(height: 20),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    const Color primaryColor = Color(0xFF0EA5E9);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: const Text('My Bookings', style: TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Color(0xFFFFFFFF),
        elevation: 1,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
        bottom: TabBar(
          controller: _tabController,
          labelColor: primaryColor,
          unselectedLabelColor: Colors.grey,
          indicatorColor: primaryColor,
          labelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
          isScrollable: true,
          tabs: const [
            Tab(text: 'Upcoming'),
            Tab(text: 'Completed'),
            Tab(text: 'Rescheduled'),
            Tab(text: 'Cancelled'),
          ],
        ),
      ),
      body: _isLoading
          ? _buildShimmerLoading()
          : TabBarView(
              controller: _tabController,
              children: [
                _buildBookingList(_upcomingBookings, "Upcoming"),
                _buildBookingList(_completedBookings, "Completed"),
                _buildBookingList(_rescheduledBookings, "Rescheduled"),
                _buildBookingList(_cancelledBookings, "Cancelled"),
              ],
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
          child: Card(
            margin: const EdgeInsets.only(bottom: 16),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(width: 100, height: 20, color: Colors.white),
                      Container(width: 80, height: 24, decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20))),
                    ],
                  ),
                  const Padding(padding: EdgeInsets.symmetric(vertical: 12.0), child: Divider(height: 1)),
                  Row(
                    children: [
                      Container(width: 48, height: 48, decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle)),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(width: double.infinity, height: 20, color: Colors.white),
                            const SizedBox(height: 8),
                            Container(width: 150, height: 16, color: Colors.white),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Container(width: double.infinity, height: 40, decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8))),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildBookingList(List<Booking> bookings, String type) {
    if (bookings.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.event_busy, size: 64, color: Colors.grey.shade300),
            const SizedBox(height: 16),
            Text('No $type bookings', style: TextStyle(fontSize: 18, color: Colors.grey.shade500, fontWeight: FontWeight.w500)),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: bookings.length,
      itemBuilder: (context, index) {
        final booking = bookings[index];
        final bool canModify = _isMoreThan24Hours(booking.bookingDate, booking.bookingTime);
        final bool isUpcomingTab = type == "Upcoming" || type == "Rescheduled";

        return Card(
          margin: const EdgeInsets.only(bottom: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          elevation: 2,
          color: Color(0xFFFFFFFF),
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      booking.bookingId,
                      style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0EA5E9)),
                    ),
                    Row(
                      children: [
                        if (booking.isEmergency)
                          Container(
                            margin: const EdgeInsets.only(right: 8),
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.red.shade50,
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: Colors.red.shade200),
                            ),
                            child: const Text('EMERGENCY', style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold, fontSize: 10)),
                          ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                          decoration: BoxDecoration(
                            color: _getStatusColor(booking.bookingStatus).withOpacity(0.1),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            booking.bookingStatus,
                            style: TextStyle(color: _getStatusColor(booking.bookingStatus), fontWeight: FontWeight.bold, fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 12.0),
                  child: Divider(height: 1),
                ),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(color: Colors.blue.withOpacity(0.05), shape: BoxShape.circle, border: Border.all(color: Colors.blue.withOpacity(0.1))),
                      child: const Icon(Icons.pets, color: Colors.blue),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(booking.petName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(color: Colors.grey.shade100, borderRadius: BorderRadius.circular(4)),
                                child: Text(booking.bookingType, style: TextStyle(color: Colors.grey.shade700, fontSize: 12, fontWeight: FontWeight.w600)),
                              ),
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(color: _getPaymentStatusColor(booking.paymentStatus).withOpacity(0.1), borderRadius: BorderRadius.circular(4)),
                                child: Text('Payment: ${booking.paymentStatus}', style: TextStyle(color: _getPaymentStatusColor(booking.paymentStatus), fontSize: 12, fontWeight: FontWeight.w600)),
                              ),
                            ],
                          )
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(8)),
                  child: Row(
                    children: [
                      Expanded(
                        child: Row(
                          children: [
                            Icon(Icons.person, size: 18, color: Colors.grey.shade500),
                            const SizedBox(width: 8),
                            Expanded(child: Text('Dr. ${booking.doctorName}', style: const TextStyle(fontWeight: FontWeight.w600), overflow: TextOverflow.ellipsis)),
                          ],
                        ),
                      ),
                      Container(width: 1, height: 20, color: Colors.grey.shade300, margin: const EdgeInsets.symmetric(horizontal: 12)),
                      Expanded(
                        child: Row(
                          children: [
                            Icon(Icons.calendar_month, size: 18, color: Colors.grey.shade500),
                            const SizedBox(width: 8),
                            Expanded(child: Text('${booking.bookingDate}', style: const TextStyle(fontWeight: FontWeight.w600))),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(8)),
                  child: Row(
                    children: [
                      Icon(Icons.access_time_filled, size: 18, color: Colors.grey.shade500),
                      const SizedBox(width: 8),
                      Text('Time: ${booking.bookingTime}', style: const TextStyle(fontWeight: FontWeight.w600)),
                    ],
                  ),
                ),
                
                if (booking.bookingType == 'Clinic Visit' && _clinicLocation != null) ...[
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.teal.shade50, borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.teal.shade200)),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(Icons.location_on, size: 18, color: Colors.teal.shade700),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${_clinicLocation!['clinicName']}', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.teal.shade900)),
                              const SizedBox(height: 2),
                              Text('${_clinicLocation!['address']} - ${_clinicLocation!['pincode']}', style: TextStyle(fontSize: 12, color: Colors.teal.shade800)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                
                if (booking.bookingStatus == 'Cancelled') ...[
                  const SizedBox(height: 16),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: _getRefundStatusColor(booking.refundStatus).withOpacity(0.05),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: _getRefundStatusColor(booking.refundStatus).withOpacity(0.3)),
                    ),
                    child: Row(
                      children: [
                        Icon(booking.refundStatus == 'Processed' ? Icons.check_circle : Icons.info, size: 18, color: _getRefundStatusColor(booking.refundStatus)),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            booking.refundStatus == 'Processed'
                                ? 'Refund successfully processed back to your payment method'
                                : 'Refund Status: ${booking.refundStatus}',
                            style: TextStyle(
                              color: _getRefundStatusColor(booking.refundStatus),
                              fontWeight: FontWeight.bold,
                              fontSize: 13
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                
                if (isUpcomingTab) ...[
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => _cancelBooking(booking.id, !canModify),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.red,
                            side: BorderSide(color: Colors.red.shade200),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                          child: const Text('Cancel', style: TextStyle(fontWeight: FontWeight.bold)),
                        ),
                      ),
                      if (canModify) ...[
                        const SizedBox(width: 12),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () => _showRescheduleDialog(booking),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF0EA5E9),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                              padding: const EdgeInsets.symmetric(vertical: 12),
                              elevation: 0,
                            ),
                            child: const Text('Reschedule', style: TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),
                      ],
                    ],
                  ),
                  if (!canModify) ...[
                    const SizedBox(height: 16),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Colors.orange.shade50,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.orange.shade200),
                      ),
                      child: const Text(
                        'Rescheduling not permitted within 24 hours.\nCancellations are non-refundable.',
                        style: TextStyle(color: Colors.orange, fontSize: 12, fontWeight: FontWeight.bold),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ]
                ]
              ],
            ),
          ),
        );
      },
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'Upcoming': return Colors.blue;
      case 'Confirmed': return Colors.blue.shade700;
      case 'Completed': return Colors.green;
      case 'Rescheduled': return Colors.orange;
      case 'Cancelled': return Colors.red;
      default: return Colors.grey;
    }
  }

  Color _getPaymentStatusColor(String status) {
    switch (status) {
      case 'Paid': return Colors.green;
      case 'Pending': return Colors.orange;
      case 'Failed': return Colors.red;
      default: return Colors.grey;
    }
  }

  Color _getRefundStatusColor(String status) {
    switch (status) {
      case 'Processed': return Colors.green;
      case 'Pending': return Colors.orange;
      case 'None': return Colors.grey;
      default: return Colors.grey;
    }
  }
}
