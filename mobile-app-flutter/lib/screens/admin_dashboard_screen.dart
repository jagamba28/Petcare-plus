import 'package:flutter/material.dart';
import 'login_screen.dart';
import '../services/api_service.dart';
import 'admin_bookings_screen.dart';
import 'admin_inventory_screen.dart';

class AdminDashboardScreen extends StatelessWidget {
  const AdminDashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const Color primaryColor = Color(0xFF0EA5E9);
    const Color secondaryColor = Color(0xFF0F172A);

    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Text(
          'Admin Dashboard',
          style: TextStyle(color: secondaryColor, fontWeight: FontWeight.bold, fontSize: 22),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout, color: Colors.red),
            onPressed: () async {
              await ApiService.logout();
              if (context.mounted) {
                Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(builder: (context) => const LoginScreen()),
                  (route) => false,
                );
              }
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Welcome, Clinic Admin 🩺',
              style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: secondaryColor),
            ),
            const SizedBox(height: 8),
            const Text(
              'Manage clinic operations centrally.',
              style: TextStyle(fontSize: 16, color: Color(0x8A0F172A), fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 32),
            GridView.count(
              crossAxisCount: 2,
              crossAxisSpacing: 16,
              mainAxisSpacing: 16,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              children: [
                _buildAdminCard(
                  title: 'Manage\nBookings',
                  icon: Icons.calendar_today,
                  color: const Color(0xFF2DD4BF),
                  onTap: () {
                    Navigator.push(context, MaterialPageRoute(builder: (context) => const AdminBookingsScreen()));
                  },
                ),
                _buildAdminCard(
                  title: 'Inventory',
                  icon: Icons.medical_services,
                  color: primaryColor,
                  onTap: () {
                    Navigator.push(context, MaterialPageRoute(builder: (context) => const AdminInventoryScreen()));
                  },
                ),
                _buildAdminCard(
                  title: 'Manage\nDoctors',
                  icon: Icons.people,
                  color: const Color(0xFFFBBF24),
                  onTap: () {
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Doctor Management Coming Soon')));
                  },
                ),
                _buildAdminCard(
                  title: 'System\nSettings',
                  icon: Icons.settings,
                  color: secondaryColor,
                  onTap: () {
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Settings Coming Soon')));
                  },
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAdminCard({required String title, required IconData icon, required Color color, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: Color(0xFFFFFFFF),
          borderRadius: BorderRadius.circular(24),
          boxShadow: [
            BoxShadow(color: color.withOpacity(0.15), blurRadius: 20, offset: const Offset(0, 10)),
          ],
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: color.withOpacity(0.15), shape: BoxShape.circle),
              child: Icon(icon, size: 40, color: color),
            ),
            const SizedBox(height: 16),
            Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A))),
          ],
        ),
      ),
    );
  }
}
