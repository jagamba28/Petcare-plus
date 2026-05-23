"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  Pill,
  ShoppingCart,
  Search,
  LogOut,
  Stethoscope,
  PawPrint,
  Settings
} from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const navItems = [
    { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
    { name: "Doctors", path: "/dashboard/doctors", icon: Stethoscope },
    { name: "Bookings", path: "/dashboard/bookings", icon: Calendar },
    { name: "Schedules", path: "/dashboard/schedules", icon: Calendar },
    { name: "History", path: "/dashboard/history", icon: Search },
    { name: "Prescriptions", path: "/dashboard/prescriptions", icon: Pill },
    { name: "Inventory", path: "/dashboard/inventory", icon: Pill },
    { name: "Orders", path: "/dashboard/orders", icon: ShoppingCart },
    { name: "Settings", path: "/dashboard/settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-light">
      {/* Sidebar */}
      <aside className="w-64 bg-white/80 backdrop-blur-2xl border-r border-sky-100 flex flex-col shadow-xl z-10 relative stagger-1">
        <div className="p-6 flex items-center space-x-3 border-b border-sky-100/50">
          <div className="bg-primary p-2 rounded-lg shadow-md shadow-primary/20">
            <PawPrint size={24} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-wide text-slate-800">Admin Panel</span>
        </div>

        <nav className="flex-1 py-6 px-4 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ease-out hover:scale-[1.02] hover:-rotate-1 ${
                  isActive ? "bg-primary text-white shadow-lg shadow-primary/30" : "text-slate-600 hover:bg-sky-50 hover:text-primary hover:translate-x-1"
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sky-100/50">
          <Link
            href="/login"
            className="flex items-center space-x-3 px-4 py-3 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all duration-300 ease-out hover:scale-[1.02] hover:-rotate-1"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-8 shrink-0 shadow-sm stagger-2">
          <h1 className="text-xl font-semibold text-gray-800">
            {navItems.find((i) => i.path === pathname)?.name || "Dashboard"}
          </h1>
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
              A
            </div>
            <span className="text-sm font-medium text-gray-700">Admin User</span>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8">{children}</div>
      </main>
    </div>
  );
}
