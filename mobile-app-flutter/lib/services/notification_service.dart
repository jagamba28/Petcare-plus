
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/data/latest.dart' as tz;
import 'package:timezone/timezone.dart' as tz;
import '../models/reminder_model.dart';
import 'api_service.dart';

@pragma('vm:entry-point')
void notificationTapBackground(NotificationResponse notificationResponse) {
  if (notificationResponse.actionId == 'taken_action' && notificationResponse.payload != null) {
    // In a real isolated background task, you'd need to re-initialize dependencies.
    // For simplicity in this demo, we'll assume the app wakes up or it's handled foreground.
    ApiService.markReminderCompleted(notificationResponse.payload!);
  }
}

class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  final FlutterLocalNotificationsPlugin flutterLocalNotificationsPlugin = FlutterLocalNotificationsPlugin();

  Future<void> init() async {
    tz.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation('Asia/Kolkata')); // Set to local timezone or read from system

    const AndroidInitializationSettings initializationSettingsAndroid = AndroidInitializationSettings('@mipmap/ic_launcher');
    const DarwinInitializationSettings initializationSettingsIOS = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );
    const InitializationSettings initializationSettings = InitializationSettings(
      android: initializationSettingsAndroid,
      iOS: initializationSettingsIOS,
    );

    await flutterLocalNotificationsPlugin.initialize(
      settings: initializationSettings,
      onDidReceiveNotificationResponse: (NotificationResponse response) {
        if (response.actionId == 'taken_action' && response.payload != null) {
          ApiService.markReminderCompleted(response.payload!);
        }
      },
      onDidReceiveBackgroundNotificationResponse: notificationTapBackground,
    );
  }

  Future<void> scheduleReminders(List<Reminder> reminders) async {
    await flutterLocalNotificationsPlugin.cancelAll();

    int id = 0;
    for (final reminder in reminders) {
      if (reminder.completed) continue;

      try {
        final timeParts = reminder.time.split(' ');
        final hm = timeParts[0].split(':');
        int hours = int.parse(hm[0]);
        int minutes = int.parse(hm[1]);
        if (timeParts[1] == 'PM' && hours < 12) hours += 12;
        if (timeParts[1] == 'AM' && hours == 12) hours = 0;

        final dateParts = reminder.date.split('-');
        final scheduledTime = tz.TZDateTime(
          tz.local,
          int.parse(dateParts[0]),
          int.parse(dateParts[1]),
          int.parse(dateParts[2]),
          hours,
          minutes,
        );

        if (scheduledTime.isBefore(tz.TZDateTime.now(tz.local))) continue;

        await flutterLocalNotificationsPlugin.zonedSchedule(
          id: id++,
          title: 'Medicine Reminder: ${reminder.petName}',
          body: 'Time to give ${reminder.medicineName} (${reminder.dosage})',
          scheduledDate: scheduledTime,
          notificationDetails: const NotificationDetails(
            android: AndroidNotificationDetails(
              'medicine_reminders',
              'Medicine Reminders',
              channelDescription: 'Alarm style medicine reminders for your pets',
              importance: Importance.max,
              priority: Priority.high,
              sound: RawResourceAndroidNotificationSound('alarm_sound'),
              playSound: true,
              enableVibration: true,
              fullScreenIntent: true,
              actions: [
                AndroidNotificationAction('taken_action', 'Mark as Taken'),
                AndroidNotificationAction('skip_action', 'Skip'),
              ],
            ),
            iOS: DarwinNotificationDetails(
              sound: 'alarm.aiff',
              presentAlert: true,
              presentBadge: true,
              presentSound: true,
            ),
          ),
          androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
          payload: reminder.id,
        );
      } catch (e) {
        // Skip invalid date parsing
      }
    }
  }
}
