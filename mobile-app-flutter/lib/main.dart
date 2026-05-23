import 'package:flutter/material.dart';
import 'screens/login_screen.dart';

import 'package:google_fonts/google_fonts.dart';
import 'package:animations/animations.dart';

import 'services/notification_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NotificationService().init();
  runApp(const PetCareApp());
}

class PetCareApp extends StatelessWidget {
  const PetCareApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Pet Care Plus',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        colorScheme: ColorScheme.fromSeed(
          brightness: Brightness.light,
          seedColor: const Color(0xFF0EA5E9), // Friendly Medical Blue
          primary: const Color(0xFF0EA5E9),
          secondary: const Color(0xFF2DD4BF), // Soft Mint Green
          tertiary: const Color(0xFFFBBF24), // Warm Sun
          background: const Color(0xFFF0F9FF), // Sterile Sky
          surface: const Color(0xFFFFFFFF), // Clean White
        ),
        textTheme: GoogleFonts.robotoTextTheme(
          Theme.of(context).textTheme,
        ).apply(
          bodyColor: const Color(0xFF0F172A), // Deep Charcoal
          displayColor: const Color(0xFF0F172A),
        ),
        scaffoldBackgroundColor: const Color(0xFFF0F9FF),
        pageTransitionsTheme: const PageTransitionsTheme(
          builders: {
            TargetPlatform.android: SharedAxisPageTransitionsBuilder(
              transitionType: SharedAxisTransitionType.scaled,
            ),
            TargetPlatform.iOS: SharedAxisPageTransitionsBuilder(
              transitionType: SharedAxisTransitionType.scaled,
            ),
          },
        ),
        cardTheme: CardThemeData(
          elevation: 2,
          shadowColor: const Color(0xFF0EA5E9).withOpacity(0.15),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
          color: const Color(0xFFFFFFFF),
          surfaceTintColor: Colors.transparent,
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            elevation: 3,
            shadowColor: const Color(0xFF0EA5E9).withOpacity(0.4),
            backgroundColor: const Color(0xFF0EA5E9),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
          ),
        ),
      ),
      home: const LoginScreen(),
    );
  }
}
