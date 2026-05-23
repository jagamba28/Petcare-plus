"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Calendar, FileText, PackageSearch, Search } from "lucide-react";

export default function AdminHistorySearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const performSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    try {
      setLoading(true);
      setHasSearched(true);
      const [bookingRes, prescriptionRes, orderRes] = await Promise.all([
        api.get("/bookings/search", { params: { query: trimmed } }),
        api.get("/prescriptions/search", { params: { query: trimmed } }),
        api.get("/orders/search", { params: { query: trimmed } }),
      ]);
      setBookings(bookingRes.data.data || []);
      setPrescriptions(prescriptionRes.data.data || []);
      setOrders(orderRes.data.data || []);
    } catch (error) {
      console.error("History search failed", error);
      setBookings([]);
      setPrescriptions([]);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setHasSearched(false);
    setBookings([]);
    setPrescriptions([]);
    setOrders([]);
  };

  const hasResults = bookings.length > 0 || prescriptions.length > 0 || orders.length > 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">History Search</h2>
            <p className="text-sm text-slate-600 mt-1">Search clinic records by Booking ID, Prescription ID, or Order ID.</p>
          </div>
          <Search className="text-primary" size={28} />
        </div>

        <form onSubmit={performSearch} className="flex flex-col md:flex-row gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="BOOK0001, PRES0001, or ORD0001"
            className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-primary font-medium"
          />
          <button type="submit" className="px-5 py-3 bg-primary text-white rounded-lg font-bold hover:opacity-90">
            Search
          </button>
          {hasSearched && (
            <button type="button" onClick={clearSearch} className="px-5 py-3 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200">
              Clear
            </button>
          )}
        </form>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center text-slate-600">Searching...</div>
      ) : hasSearched && !hasResults ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center text-slate-600">No matching records found.</div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <HistoryColumn title="Bookings" icon={<Calendar size={18} />} count={bookings.length}>
            {bookings.map((booking) => (
              <RecordCard key={booking._id} tone="primary">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-primary">{booking.bookingId}</p>
                  <StatusPill value={booking.bookingStatus} />
                </div>
                <p className="mt-2 font-semibold text-gray-800">{booking.petProfile?.petName || booking.petName} - {booking.bookingType}</p>
                <p className="text-xs text-slate-600">
                  {booking.petProfile?.breed || "Breed N/A"} • {formatPetAge(booking.petProfile)} • {booking.petProfile?.weight ? `${booking.petProfile.weight} kg` : "Weight N/A"}
                </p>
                <p className="text-sm text-gray-600">Dr. {booking.doctorName}</p>
                <p className="text-sm text-gray-600">{booking.bookingDate} | {booking.bookingTime}</p>
                <p className="mt-2 text-xs text-gray-600">{booking.owner?.name || "User"} • {booking.owner?.phone || booking.phoneNumber || "No phone"}</p>
                <p className="text-xs text-slate-600">{formatBookingAddress(booking)}</p>
                <p className="mt-2 text-xs font-bold text-slate-600">Payment: {booking.paymentStatus || "Pending"} | Refund: {booking.refundStatus || "None"}</p>
              </RecordCard>
            ))}
          </HistoryColumn>

          <HistoryColumn title="Prescriptions" icon={<FileText size={18} />} count={prescriptions.length}>
            {prescriptions.map((prescription) => (
              <RecordCard key={prescription._id} tone="green">
                <p className="font-bold text-green-700">{prescription.prescriptionId}</p>
                <p className="mt-2 font-semibold text-gray-800">{prescription.diagnosis}</p>
                <p className="text-sm text-gray-600">Dr. {prescription.doctorName}</p>
                <p className="mt-2 text-xs text-slate-600">Booking Ref: {formatLinkedId(prescription.bookingId)}</p>
              </RecordCard>
            ))}
          </HistoryColumn>

          <HistoryColumn title="Orders" icon={<PackageSearch size={18} />} count={orders.length}>
            {orders.map((order) => (
              <RecordCard key={order._id} tone="orange">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-orange-700">{order.orderId}</p>
                  <StatusPill value={order.deliveryStatus} />
                </div>
                <p className="mt-2 font-semibold text-gray-800">{order.medicines?.length || 0} items</p>
                <p className="text-sm text-gray-600">Total: ${Number(order.totalPrice || 0).toFixed(2)}</p>
                <p className="mt-2 text-xs font-bold text-slate-600">Payment: {order.paymentStatus || "Pending"}</p>
              </RecordCard>
            ))}
          </HistoryColumn>
        </div>
      )}
    </div>
  );
}

function HistoryColumn({ title, icon, count, children }: { title: string; icon: React.ReactNode; count: number; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-bold text-gray-800 flex items-center gap-2">{icon}{title}</h3>
        <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{count}</span>
      </div>
      <div className="p-4 space-y-3 min-h-[120px]">
        {count === 0 ? <p className="text-sm text-slate-500">No results.</p> : children}
      </div>
    </section>
  );
}

function RecordCard({ children, tone }: { children: React.ReactNode; tone: "primary" | "green" | "orange" }) {
  const toneClass = tone === "green" ? "border-green-100 bg-green-50/40" : tone === "orange" ? "border-orange-100 bg-orange-50/40" : "border-primary/10 bg-primary/5";
  return <div className={`rounded-lg border p-4 ${toneClass}`}>{children}</div>;
}

function StatusPill({ value }: { value: string }) {
  const color =
    value === "Completed" || value === "Delivered" ? "bg-green-100 text-green-700" :
    value === "Cancelled" ? "bg-red-100 text-red-700" :
    value === "Shipped" || value === "Rescheduled" ? "bg-orange-100 text-orange-700" :
    "bg-blue-100 text-blue-700";

  return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${color}`}>{value || "Pending"}</span>;
}

function formatLinkedId(value: any) {
  if (!value) return "N/A";
  if (typeof value === "string") return value;
  return value.bookingId || value._id || "N/A";
}

function formatPetAge(pet: any) {
  if (!pet) return "Age N/A";
  const years = pet.ageYears ? `${pet.ageYears}y` : "";
  const months = pet.ageMonths ? `${pet.ageMonths}m` : "";
  return [years, months].filter(Boolean).join(" ") || "Age N/A";
}

function formatBookingAddress(booking: any) {
  return booking.addressText ||
    booking.owner?.addressText ||
    [booking.houseFlat, booking.area, booking.landmark, booking.city, booking.state, booking.pincode]
      .filter(Boolean)
      .join(", ") ||
    [booking.owner?.houseFlat, booking.owner?.area, booking.owner?.landmark, booking.owner?.city, booking.owner?.state, booking.owner?.pincode]
      .filter(Boolean)
      .join(", ") ||
    "Clinic visit / address not required";
}
