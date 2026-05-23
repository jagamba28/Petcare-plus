import 'package:flutter/material.dart';
import '../models/reminder_model.dart';
import '../services/api_service.dart';

class RemindersScreen extends StatefulWidget {
  const RemindersScreen({super.key});

  @override
  State<RemindersScreen> createState() => _RemindersScreenState();
}

class _RemindersScreenState extends State<RemindersScreen> {
  List<Reminder> _reminders = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadReminders();
  }

  Future<void> _loadReminders() async {
    setState(() => _isLoading = true);
    try {
      final ownerId = await ApiService.getUserId();
      if (ownerId != null) {
        final reminders = await ApiService.getReminders(ownerId);
        setState(() => _reminders = reminders);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to load reminders')));
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _markCompleted(String id) async {
    final success = await ApiService.markReminderCompleted(id);
    if (success) {
      _loadReminders();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF0F9FF),
      appBar: AppBar(
        title: const Text('All Reminders', style: TextStyle(color: Color(0xFF0F172A), fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Color(0xFF0F172A)),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _reminders.isEmpty
              ? const Center(child: Text('No reminders found'))
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _reminders.length,
                  itemBuilder: (context, index) {
                    final task = _reminders[index];
                    final isOverdue = DateTime.parse(task.date).isBefore(DateTime(DateTime.now().year, DateTime.now().month, DateTime.now().day)) && !task.completed;
                    
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      child: ListTile(
                        leading: Icon(Icons.medication, color: task.completed ? Colors.green : (isOverdue ? Colors.red : Colors.orange)),
                        title: Text(task.medicineName, style: TextStyle(fontWeight: FontWeight.bold, color: isOverdue ? Colors.red : Color(0xDD0F172A))),
                        subtitle: Text('${task.date} - ${task.time} (${task.petName})'),
                        trailing: task.completed
                            ? const Icon(Icons.check_circle, color: Colors.green)
                            : IconButton(
                                icon: Icon(Icons.radio_button_unchecked, color: isOverdue ? Colors.red : Colors.grey),
                                onPressed: () => _markCompleted(task.id),
                              ),
                      ),
                    );
                  },
                ),
    );
  }
}
