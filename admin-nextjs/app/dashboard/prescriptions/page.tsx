"use client";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";

export default function PrescriptionsManagement() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [petProfile, setPetProfile] = useState<any>(null);
  
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [medicines, setMedicines] = useState([{ medicineId: "", medicineName: "", dosage: "", frequency: "", duration: "", quantity: 1, maxStock: 0 }]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    fetchBookings();
    fetchInventory();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await api.get("/bookings/admin/all");
      if (res.data.success) {
        setBookings(res.data.data);
      }
    } catch (error) {
      console.error("Failed to fetch bookings", error);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await api.get("/medicines");
      if (res.data.success) {
        setInventory(res.data.data);
      }
    } catch (error) {
      console.error("Failed to fetch inventory", error);
    }
  };

  const handleBookingChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const bookingId = e.target.value;
    setSelectedBookingId(bookingId);
    
    if (!bookingId) {
      setSelectedBooking(null);
      setPetProfile(null);
      return;
    }

    const booking = bookings.find((b) => b._id === bookingId);
    setSelectedBooking(booking);

    if (booking && booking.petId) {
      try {
        const res = await api.get(`/pets/admin/${booking.petId}`);
        setPetProfile(res.data);
      } catch (error) {
        console.error("Failed to fetch pet", error);
        setPetProfile(null);
      }
    }
  };

  const handleMedicineChange = (index: number, field: string, value: string | number) => {
    const updated = [...medicines];
    
    if (field === 'medicineId') {
      const selectedMed = inventory.find(m => m._id === value);
      if (selectedMed) {
        updated[index] = { 
          ...updated[index], 
          medicineId: selectedMed._id, 
          medicineName: selectedMed.name,
          maxStock: selectedMed.stock
        };
      } else {
        updated[index] = { ...updated[index], medicineId: "", medicineName: "", maxStock: 0 };
      }
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    
    setMedicines(updated);
  };

  const addMedicineRow = () => {
    setMedicines([...medicines, { medicineId: "", medicineName: "", dosage: "", frequency: "", duration: "", quantity: 1, maxStock: 0 }]);
  };

  const removeMedicineRow = (index: number) => {
    const updated = medicines.filter((_, i) => i !== index);
    setMedicines(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) {
      setMessage({ type: "error", text: "Please select a booking first." });
      return;
    }
    
    const validMedicines = medicines.filter(m => m.medicineId && m.dosage);
    if (validMedicines.length === 0) {
      setMessage({ type: "error", text: "Please add at least one valid medicine." });
      return;
    }

    // Client-side stock validation
    for (const med of validMedicines) {
      if (med.quantity > med.maxStock) {
        setMessage({ type: "error", text: `Quantity for ${med.medicineName} exceeds available stock (${med.maxStock}).` });
        return;
      }
    }

    setIsSubmitting(true);
    setMessage({ type: "", text: "" });

    const payload = {
      bookingId: selectedBooking._id,
      petId: selectedBooking.petId,
      ownerId: selectedBooking.ownerId,
      doctorId: selectedBooking.doctorId,
      doctorName: selectedBooking.doctorName,
      diagnosis,
      medicines: validMedicines.map(m => ({
        medicineId: m.medicineId,
        medicineName: m.medicineName,
        dosage: m.dosage,
        frequency: m.frequency,
        duration: m.duration,
        quantity: m.quantity
      })),
      notes
    };

    try {
      const res = await api.post("/prescriptions", payload);
      if (res.data.success) {
        setMessage({ type: "success", text: "Prescription generated successfully! Stock deducted." });
        setDiagnosis("");
        setNotes("");
        setMedicines([{ medicineId: "", medicineName: "", dosage: "", frequency: "", duration: "", quantity: 1, maxStock: 0 }]);
        setSelectedBookingId("");
        setSelectedBooking(null);
        setPetProfile(null);
        // Refresh inventory to show updated stock
        fetchInventory();
      } else {
        setMessage({ type: "error", text: res.data.message || "Failed to generate prescription" });
      }
    } catch (error: any) {
      console.error("Submission error", error);
      setMessage({ type: "error", text: error.response?.data?.message || "An error occurred during submission." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex justify-between items-center bg-gradient-to-r from-blue-50 to-white">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Prescribe Medicine</h2>
          <p className="text-slate-600 text-sm mt-1">Select patient and prescribe from available inventory.</p>
        </div>
      </div>
      
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Form Section */}
        <div className="flex-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          {message.text && (
            <div className={`p-4 mb-6 rounded-xl flex items-start gap-3 ${message.type === 'success' ? "bg-green-50 text-green-800 border border-green-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
              {message.type === 'success' ? (
                <svg className="w-5 h-5 text-green-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              ) : (
                <svg className="w-5 h-5 text-red-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              )}
              <span className="font-medium">{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="bg-gray-50 p-5 rounded-xl border border-gray-100">
              <label className="block text-sm font-bold text-gray-700 mb-2">Select Booking / Patient</label>
              <select 
                value={selectedBookingId} 
                onChange={handleBookingChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none bg-white text-gray-800 font-medium"
                required
              >
                <option value="">-- Select an Appointment --</option>
                {bookings.map(b => (
                  <option key={b._id} value={b._id}>
                    {b.bookingId} - {b.petName} (Dr. {b.doctorName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Diagnosis</label>
              <textarea 
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none resize-y" 
                rows={3} 
                placeholder="Enter patient diagnosis here..."
              />
            </div>

            <div className="border-t border-gray-200 pt-8">
              <div className="flex justify-between items-center mb-4">
                <label className="block text-lg font-bold text-gray-800">Prescribed Medicines</label>
                <button type="button" onClick={addMedicineRow} className="flex items-center gap-1 text-sm bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg font-bold hover:bg-blue-100 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Add Row
                </button>
              </div>

              <div className="space-y-4">
                {medicines.map((med, index) => (
                  <div key={index} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm relative group">
                    {medicines.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeMedicineRow(index)} 
                        className="absolute -top-3 -right-3 bg-red-100 text-red-600 p-1.5 rounded-full hover:bg-red-200 transition-colors opacity-0 group-hover:opacity-100 shadow-sm"
                        title="Remove Medicine"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                      </button>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="md:col-span-1">
                        <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Select Medicine from Inventory</label>
                        <select
                          value={med.medicineId}
                          onChange={(e) => handleMedicineChange(index, 'medicineId', e.target.value)}
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none font-medium"
                          required
                        >
                          <option value="">-- Choose Medicine --</option>
                          {inventory.map(invMed => (
                            <option key={invMed._id} value={invMed._id} disabled={invMed.stock === 0}>
                              {invMed.name} ({invMed.unit}) - {invMed.stock > 0 ? `${invMed.stock} in stock` : 'Out of Stock'} - ₹{invMed.price}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-1">
                        <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Quantity to Dispense</label>
                        <div className="relative">
                          <input 
                            type="number" 
                            min="1"
                            max={med.maxStock > 0 ? med.maxStock : undefined}
                            placeholder="Qty" 
                            value={med.quantity || ''}
                            onChange={(e) => handleMedicineChange(index, 'quantity', parseInt(e.target.value) || 0)}
                            className={`w-full px-3 py-2.5 border rounded-lg outline-none font-medium ${med.quantity > med.maxStock ? 'border-red-500 bg-red-50 focus:ring-red-500' : 'border-gray-300 focus:ring-2 focus:ring-primary focus:border-primary'}`} 
                            required
                          />
                          {med.medicineId && (
                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-xs font-bold text-slate-500">
                              / {med.maxStock} max
                            </div>
                          )}
                        </div>
                        {med.quantity > med.maxStock && (
                          <p className="text-red-500 text-xs mt-1 font-semibold">Exceeds available stock!</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <input 
                          type="text" 
                          placeholder="Dosage (e.g., 10mg / 1 tablet)" 
                          value={med.dosage}
                          onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)}
                          className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:ring-2 focus:ring-primary transition-all" 
                          required
                        />
                      </div>
                      <div>
                        <input 
                          type="text" 
                          placeholder="Frequency (e.g., Twice daily)" 
                          value={med.frequency}
                          onChange={(e) => handleMedicineChange(index, 'frequency', e.target.value)}
                          className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:ring-2 focus:ring-primary transition-all" 
                          required
                        />
                      </div>
                      <div>
                        <input 
                          type="text" 
                          placeholder="Duration (e.g., 5 days)" 
                          value={med.duration}
                          onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)}
                          className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:ring-2 focus:ring-primary transition-all" 
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Additional Instructions / Notes</label>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none" 
                rows={2} 
                placeholder="Any special diet or care instructions..."
              />
            </div>
            
            <button 
              type="submit" 
              disabled={isSubmitting}
              className={`w-full bg-primary text-white font-bold py-4 px-6 rounded-xl hover:bg-opacity-90 shadow-lg shadow-primary/30 transition-all flex items-center justify-center gap-2 ${isSubmitting ? "opacity-70 cursor-not-allowed" : ""}`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Processing...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Save & Generate Prescription
                </>
              )}
            </button>
          </form>
        </div>

        {/* Pet Profile Sidebar */}
        <div className="w-full lg:w-80">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
            <div className="bg-blue-600 p-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd" />
                </svg>
                Patient Medical Profile
              </h3>
            </div>
            
            <div className="p-6">
              {petProfile ? (
                <div className="space-y-4">
                  <div className="flex flex-col items-center text-center pb-4 border-b border-gray-100">
                    {petProfile.profileImage ? (
                      <img src={petProfile.profileImage} alt={petProfile.petName} className="w-24 h-24 rounded-full object-cover border-4 border-blue-50 shadow-md mb-3" />
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-blue-700 font-bold text-3xl border-4 border-white shadow-md mb-3">
                        {petProfile.petName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <h4 className="font-bold text-gray-900 text-xl">{petProfile.petName}</h4>
                    <p className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full mt-2">{petProfile.breed}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-center">
                      <p className="text-xs text-slate-600 uppercase font-bold tracking-wider mb-1">Age</p>
                      <p className="font-bold text-gray-800">{petProfile.ageYears}y {petProfile.ageMonths}m</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-center">
                      <p className="text-xs text-slate-600 uppercase font-bold tracking-wider mb-1">Weight</p>
                      <p className="font-bold text-gray-800">{petProfile.weight} kg</p>
                    </div>
                  </div>
                  
                  {petProfile.allergies && (
                    <div className="mt-4 bg-red-50 p-4 rounded-xl border border-red-200 shadow-inner">
                      <p className="text-xs text-red-600 uppercase font-bold tracking-wider mb-1.5 flex items-center gap-1.5">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        Allergies Alert
                      </p>
                      <p className="text-sm text-red-900 font-bold">{petProfile.allergies}</p>
                    </div>
                  )}
                  
                  <div className="bg-blue-50/50 rounded-lg p-3 mt-4 border border-blue-100 text-center">
                    <p className="text-xs text-blue-800 font-medium">Use weight & age to calculate precise medication dosages.</p>
                  </div>
                </div>
              ) : selectedBookingId ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                  <p className="text-sm font-medium text-slate-600">Loading patient profile...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-slate-600">Select an appointment to view the patient's medical history and vitals.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
