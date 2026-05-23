"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function BookingsManagement() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = async () => {
    try {
      const res = await api.get("/bookings/admin/all?active=true");
      setBookings(res.data.data);
    } catch (error) {
      console.error("Failed to fetch bookings", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    const interval = window.setInterval(fetchBookings, 10000);
    return () => window.clearInterval(interval);
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/bookings/admin/status/${id}`, { status });
      fetchBookings();
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  if (loading) return <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mt-20" />;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Booking Management</h2>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-slate-600 text-sm">
              <th className="p-4 font-medium">ID</th>
              <th className="p-4 font-medium">Pet Profile</th>
              <th className="p-4 font-medium">Owner Contact</th>
              <th className="p-4 font-medium">Doctor</th>
              <th className="p-4 font-medium">Date & Time</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Payment / Refund</th>
              <th className="p-4 font-medium">Address</th>
              <th className="p-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {bookings.map((b) => {
              const pet = b.petProfile;
              const owner = b.owner;
              return (
              <tr key={b._id} className="hover:bg-sky-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300 ease-out z-10 relative align-top">
                <td className="p-4 font-medium text-primary">{b.bookingId}</td>
                <td className="p-4">
                  <div className="flex items-start gap-3">
                    {pet?.profileImage ? (
                      <img src={pet.profileImage} alt={pet.petName} className="w-12 h-12 rounded-lg object-cover border border-gray-200" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                        {(pet?.petName || b.petName || "P").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-gray-800 flex items-center gap-2">
                        {pet?.petName || b.petName}
                        {b.isEmergency && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wider animate-pulse">Emergency</span>}
                      </p>
                      <p className="text-xs text-slate-600">{pet?.petId || b.petId}</p>
                      <p className="text-xs text-gray-600">{pet?.breed || 'Breed N/A'} • {formatAge(pet)} • {pet?.weight ? `${pet.weight} kg` : 'Weight N/A'}</p>
                      <p className="text-xs text-red-600 font-medium">Allergies: {pet?.allergies || 'None'}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-gray-700">
                  <p className="font-bold text-gray-800">{owner?.name || 'User'}</p>
                  <p className="text-sm">{owner?.phone || b.phoneNumber || 'N/A'}</p>
                  <p className="text-xs text-slate-600">{owner?.email || 'No email'}</p>
                </td>
                <td className="p-4 text-gray-700">{b.doctorName}</td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 border border-primary/20 text-primary rounded-xl p-2 text-center min-w-[64px] shadow-sm">
                      <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">{new Date(b.bookingDate).toLocaleDateString('en-US', { month: 'short' })}</div>
                      <div className="text-xl font-black leading-none my-1">{new Date(b.bookingDate).getDate()}</div>
                      <div className="text-[10px] font-bold opacity-80">{new Date(b.bookingDate).getFullYear()}</div>
                    </div>
                    <div>
                      <div className="font-bold text-gray-800 bg-gray-100 px-2 py-1 rounded-md text-xs inline-flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        {b.bookingTime}
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${b.bookingType === 'Home Visit' ? 'bg-purple-500' : 'bg-blue-500'}`}></span>
                        <span className="text-xs font-bold text-gray-600">{b.bookingType}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    b.bookingStatus === 'Completed' ? 'bg-green-100 text-green-700' :
                    b.bookingStatus === 'Cancelled' ? 'bg-red-100 text-red-700' :
                    b.bookingStatus === 'Rescheduled' ? 'bg-orange-100 text-orange-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {b.bookingStatus}
                  </span>
                </td>
                <td className="p-4">
                  <div className="text-xs font-bold text-gray-700">{b.paymentStatus || 'Pending'}</div>
                  <div className={`mt-1 inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    b.refundStatus === 'Processed' ? 'bg-green-100 text-green-700' :
                    b.refundStatus === 'Pending' ? 'bg-orange-100 text-orange-700' :
                    'bg-gray-100 text-slate-600'
                  }`}>
                    Refund: {b.refundStatus || 'None'}
                  </div>
                </td>
                <td className="p-4 text-sm text-gray-600">
                  <div>{formatAddress(b)}</div>
                  {b.latitude && b.longitude && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${b.latitude},${b.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex text-xs font-bold text-primary hover:underline"
                    >
                      View Map
                    </a>
                  )}
                </td>
                <td className="p-4">
                  {['Upcoming', 'Confirmed', 'Rescheduled'].includes(b.bookingStatus) && (
                    <div className="flex space-x-2">
                      <button onClick={() => updateStatus(b._id, 'Completed')} className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-xs font-medium">Complete</button>
                      <button onClick={() => updateStatus(b._id, 'Rescheduled')} className="px-3 py-1 bg-orange-500 text-white rounded hover:bg-orange-600 text-xs font-medium">Reschedule</button>
                      <button onClick={() => updateStatus(b._id, 'Cancelled')} className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-xs font-medium">Cancel & Refund</button>
                    </div>
                  )}
                </td>
              </tr>
            )})}
            {bookings.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-600">No bookings found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatAge(pet: any) {
  if (!pet) return "Age N/A";
  const years = pet.ageYears ? `${pet.ageYears}y` : "";
  const months = pet.ageMonths ? `${pet.ageMonths}m` : "";
  return [years, months].filter(Boolean).join(" ") || "Age N/A";
}

function formatAddress(booking: any) {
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
