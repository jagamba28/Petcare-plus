"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { X, UserPlus, Stethoscope, Briefcase, DollarSign, Activity, AlertCircle, CheckCircle, Trash2, CalendarOff, Edit } from "lucide-react";

export default function DoctorsManagement() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [selectedDoctorForLeave, setSelectedDoctorForLeave] = useState<any>(null);
  const [leaveDate, setLeaveDate] = useState("");
  
  // Form State
  const [doctorName, setDoctorName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [experience, setExperience] = useState("");
  const [clinicVisitFee, setClinicVisitFee] = useState("");
  const [homeVisitFee, setHomeVisitFee] = useState("");
  const [qualification, setQualification] = useState("");
  const [editingDoctor, setEditingDoctor] = useState<any>(null);
  const [status, setStatus] = useState('Available');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDoctors = async () => {
    try {
      const res = await api.get("/doctors");
      setDoctors(res.data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

    // Open modal for editing a doctor
  const handleEditDoctor = (doctor: any) => {
    setEditingDoctor(doctor);
    setDoctorName(doctor.doctorName);
    setQualification(doctor.qualification || "");
    setSpecialization(doctor.specialization);
    setExperience(doctor.experience);
    setClinicVisitFee(doctor.clinicVisitFee?.toString() || "");
    setHomeVisitFee(doctor.homeVisitFee?.toString() || "");
    setStatus(doctor.status);
    setIsModalOpen(true);
  };

  // Unified submit handler for add & edit
  const handleSubmitDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingDoctor) {
        // Editing existing doctor
        await api.put(`/doctors/${editingDoctor._id}`, {
          doctorName,
          qualification,
          specialization,
          experience,
          clinicVisitFee: Number(clinicVisitFee),
          homeVisitFee: Number(homeVisitFee),
          status,
        });
      } else {
        // Adding new doctor
        await api.post("/doctors", {
          doctorName,
          qualification,
          specialization,
          experience,
          clinicVisitFee: Number(clinicVisitFee),
          homeVisitFee: Number(homeVisitFee),
          status,
          availableDays: [],
          availableTimeSlots: []
        });
      }
      // Reset form & close modal
      setDoctorName("");
      setQualification("");
      setSpecialization("");
      setExperience("");
      setClinicVisitFee("");
      setHomeVisitFee("");
      setStatus("Available");
      setEditingDoctor(null);
      setIsModalOpen(false);
      fetchDoctors();
    } catch (error: any) {
      console.error(error);
      alert("Failed to save doctor: " + (error.response?.data?.message || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteDoctor = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this doctor?")) {
      try {
        await api.delete(`/doctors/${id}`);
        fetchDoctors();
      } catch (error) {
        console.error(error);
      }
    }
  };

  const emergencyDisable = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Available' ? 'Unavailable' : 'Available';
    const msg = newStatus === 'Unavailable' 
      ? "EMERGENCY: Are you sure you want to disable this doctor immediately? This will block all new bookings." 
      : "Re-enable this doctor for bookings?";
      
    if (window.confirm(msg)) {
      try {
        await api.put(`/doctors/${id}`, { status: newStatus });
        fetchDoctors();
      } catch (error) {
        console.error(error);
      }
    }
  };

  const getStatusBadge = (docStatus: string) => {
    switch (docStatus) {
      case 'Available':
        return <span className="bg-green-50 text-green-700 border border-green-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><CheckCircle size={12}/> Available</span>;
      case 'On Leave':
        return <span className="bg-orange-50 text-orange-700 border border-orange-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit">On Leave</span>;
      default:
        return <span className="bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><AlertCircle size={12}/> Unavailable</span>;
    }
  };

  const addLeaveDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate || !selectedDoctorForLeave) return;

    try {
      const updatedDates = [...(selectedDoctorForLeave.unavailableDates || []), leaveDate];
      await api.put(`/doctors/${selectedDoctorForLeave._id}`, { unavailableDates: updatedDates });
      setLeaveDate("");
      fetchDoctors();
      
      // Update local state for modal
      setSelectedDoctorForLeave({ ...selectedDoctorForLeave, unavailableDates: updatedDates });
    } catch (error) {
      console.error(error);
      alert("Failed to add leave date");
    }
  };

  const removeLeaveDate = async (dateToRemove: string) => {
    try {
      const updatedDates = selectedDoctorForLeave.unavailableDates.filter((d: string) => d !== dateToRemove);
      await api.put(`/doctors/${selectedDoctorForLeave._id}`, { unavailableDates: updatedDates });
      fetchDoctors();
      setSelectedDoctorForLeave({ ...selectedDoctorForLeave, unavailableDates: updatedDates });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Doctor Management</h2>
            <p className="text-sm text-slate-600 mt-1">Add and manage veterinary staff availability</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-primary text-white px-5 py-2.5 rounded-xl font-bold hover:bg-opacity-90 transition-all shadow-md shadow-primary/20 flex items-center gap-2"
          >
            <UserPlus size={18} />
            Add Doctor
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-slate-600 text-sm border-b border-gray-100">
                <th className="p-5 font-bold uppercase tracking-wider">Doctor</th>
                <th className="p-5 font-bold uppercase tracking-wider">Specialization</th>
                <th className="p-5 font-bold uppercase tracking-wider">Fees (Clinic/Home)</th>
                <th className="p-5 font-bold uppercase tracking-wider">Status</th>
                <th className="p-5 font-bold uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
                  </td>
                </tr>
              ) : doctors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-slate-600 font-medium">
                    No doctors found. Click Add Doctor to create one.
                  </td>
                </tr>
              ) : (
                doctors.map((d) => (
                  <tr key={d._id} className={`hover:bg-sky-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300 ease-out z-10 relative ${d.status === 'Unavailable' ? 'bg-red-50/30' : ''}`}>
                    <td className="p-5">
                      <p className="font-bold text-gray-800">{d.doctorName}</p>
                      <p className="text-xs text-primary font-mono mt-0.5">{d.doctorId}</p>
                    </td>
                    <td className="p-5">
                      <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-sm font-bold">
                        {d.specialization}
                      </span>
                    </td>
                    <td className="p-5 text-gray-700">
                      <div className="font-bold text-sm">Clinic: ₹{d.clinicVisitFee || d.consultationFee || 500}</div>
                      <div className="font-bold text-sm mt-1">Home: ₹{d.homeVisitFee || 1000}</div>
                    </td>
                    <td className="p-5">
                      {getStatusBadge(d.status || 'Available')}
                    </td>
                    <td className="p-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => { setSelectedDoctorForLeave(d); setIsLeaveModalOpen(true); }}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border shadow-sm flex items-center gap-1 bg-white border-blue-200 text-blue-600 hover:bg-blue-50"
                        >
                          <CalendarOff size={14}/> Leaves
                        </button>
                        <button 
                          onClick={() => emergencyDisable(d._id, d.status || 'Available')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border shadow-sm flex items-center gap-1 ${
                            d.status === 'Unavailable' 
                            ? 'bg-white border-green-200 text-green-600 hover:bg-green-50' 
                            : 'bg-red-500 border-red-600 text-white hover:bg-red-600'
                          }`}
                        >
                          {d.status === 'Unavailable' ? 'Re-enable' : 'Emergency Stop'}
                        </button>
                        <button 
                          onClick={() => handleEditDoctor(d)}
                          className="px-3 py-1.5 bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-bold transition-colors mr-2"
                        >
                          <Edit size={14}/>
                        </button>
                        <button 
                          onClick={() => deleteDoctor(d._id)}
                          className="px-3 py-1.5 bg-gray-100 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-200 text-xs font-bold transition-colors"
                        >
                          <Trash2 size={14}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Doctor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                {editingDoctor ? <Edit size={18} className="text-primary"/> : <UserPlus size={18} className="text-primary"/>}
                {editingDoctor ? "Edit Doctor" : "Add New Doctor"}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-500 hover:text-gray-600 transition-colors p-1"
              >
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmitDoctor} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                  <UserPlus size={16} className="text-slate-500" /> Full Name
                </label>
                <input 
                  type="text" required placeholder="Dr. John Doe"
                  value={doctorName} onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                    <Stethoscope size={16} className="text-slate-500" /> Qualification
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="B.V.Sc & AH"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                    <Stethoscope size={16} className="text-slate-500" /> Specialization
                  </label>
                  <input 
                    type="text" required placeholder="General Vet"
                    value={specialization} onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                    <Briefcase size={16} className="text-slate-500" /> Experience
                  </label>
                  <input 
                    type="text" required placeholder="5 Years"
                    value={experience} onChange={(e) => setExperience(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                    <DollarSign size={16} className="text-slate-500" /> Clinic Visit Fee (₹)
                  </label>
                  <input 
                    type="number" required placeholder="500" min="0"
                    value={clinicVisitFee} onChange={(e) => setClinicVisitFee(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                    <DollarSign size={16} className="text-slate-500" /> Home Visit Fee (₹)
                  </label>
                  <input 
                    type="number" required placeholder="1000" min="0"
                    value={homeVisitFee} onChange={(e) => setHomeVisitFee(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                    <Activity size={16} className="text-slate-500" /> Initial Status
                  </label>
                  <select 
                    value={status} onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gray-50 focus:bg-white font-bold text-gray-700"
                  >
                    <option value="Available">Available</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex gap-3">
                <button 
                  type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" disabled={isSubmitting}
                  className="flex-1 py-3 px-4 bg-primary text-white font-bold rounded-xl hover:bg-opacity-90 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    "Save Doctor"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Manage Leaves Modal */}
      {isLeaveModalOpen && selectedDoctorForLeave && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <CalendarOff className="text-primary" /> Manage Leaves
                </h2>
                <p className="text-sm text-slate-600 mt-1">Block specific dates for {selectedDoctorForLeave.doctorName}</p>
              </div>
              <button onClick={() => setIsLeaveModalOpen(false)} className="text-slate-500 hover:text-gray-600 transition-colors p-1">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6">
              <form onSubmit={addLeaveDate} className="flex gap-3 items-end mb-6">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-1">Select Date</label>
                  <input 
                    type="date" required value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:border-primary"
                  />
                </div>
                <button type="submit" className="bg-primary text-white font-bold py-2 px-6 rounded-lg hover:bg-opacity-90 transition-colors h-[42px]">
                  Block Date
                </button>
              </form>

              <div>
                <h3 className="font-bold text-gray-700 mb-3">Currently Blocked Dates</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                  {(!selectedDoctorForLeave.unavailableDates || selectedDoctorForLeave.unavailableDates.length === 0) ? (
                    <p className="text-sm text-slate-600 italic">No specific leaves added.</p>
                  ) : (
                    selectedDoctorForLeave.unavailableDates.map((d: string) => (
                      <div key={d} className="flex justify-between items-center bg-orange-50 border border-orange-100 p-3 rounded-lg">
                        <span className="font-bold text-orange-800">{d}</span>
                        <button onClick={() => removeLeaveDate(d)} className="text-red-500 hover:text-red-700 bg-white p-1.5 rounded-md shadow-sm border border-red-100">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
