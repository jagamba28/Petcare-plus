"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Clock, Plus, XCircle, Trash2, Edit, AlertCircle } from "lucide-react";

export default function ScheduleManagement() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  

  

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  // editingContext: { doctor, existingSchedule, existingBlock, blockIndex }
  // if existingBlock is null, we are ADDING a new block to this doctor.
  const [editingContext, setEditingContext] = useState<any>(null); 
  
  // Form State inside Modal
  const [formStartTime, setFormStartTime] = useState("10:00 AM");
  const [formEndTime, setFormEndTime] = useState("1:00 PM");
  const [formBookingType, setFormBookingType] = useState("Clinic Visit");
  const [formIsAvailable, setFormIsAvailable] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [docsRes, schedsRes] = await Promise.all([
        api.get("/doctors"),
        api.get("/schedules/all")
      ]);
      setDoctors(docsRes.data.data);
      setSchedules(schedsRes.data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleDoctorDayOff = async (doctor: any) => {
    try {
      const existingSchedule = schedules.find(s => s.doctorId === doctor._id);
      if (existingSchedule) {
        await api.put(`/schedules/${existingSchedule._id}`, { isDoctorAvailable: !existingSchedule.isDoctorAvailable });
      } else {
        await api.post("/schedules", {
          doctorId: doctor._id,
          doctorName: doctor.doctorName,
          isDoctorAvailable: false,
          scheduleBlocks: []
        });
      }
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Failed to toggle doctor availability");
    }
  };

  const openAddModal = (doctor: any, existingSchedule: any) => {
    setEditingContext({ doctor, existingSchedule, existingBlock: null, blockIndex: -1 });
    setFormStartTime("9:00 AM");
    setFormEndTime("12:00 PM");
    setFormBookingType("Clinic Visit");
    setFormIsAvailable(true);
    setIsModalOpen(true);
  };

// Placeholder for Override modal (future implementation)
const openOverrideModal = (doctor: any, existingSchedule: any) => {
  alert(`Override functionality not implemented yet for ${doctor.doctorName}`);
};
  const openEditModal = (doctor: any, existingSchedule: any, block: any, index: number) => {
    setEditingContext({ doctor, existingSchedule, existingBlock: block, blockIndex: index });
    setFormStartTime(block.startTime);
    setFormEndTime(block.endTime);
    setFormBookingType(block.bookingType);
    setFormIsAvailable(block.isAvailable);
    setIsModalOpen(true);
  };

  const saveBlock = async () => {
    try {
      if (!formStartTime || !formEndTime) {
        return alert("Start time and End time are required");
      }

      const { doctor, existingSchedule, blockIndex } = editingContext;

      if (existingSchedule) {
        const newBlocks = [...existingSchedule.scheduleBlocks];
        if (blockIndex !== -1) {
          // Edit existing block
          newBlocks[blockIndex] = {
            ...newBlocks[blockIndex],
            startTime: formStartTime,
            endTime: formEndTime,
            bookingType: formBookingType,
            isAvailable: formIsAvailable
          };
        } else {
          // Add new block
          newBlocks.push({
            startTime: formStartTime,
            endTime: formEndTime,
            bookingType: formBookingType,
            isAvailable: formIsAvailable
          });
        }
        await api.put(`/schedules/${existingSchedule._id}`, { scheduleBlocks: newBlocks, isDoctorAvailable: true });
      } else {
        // Create new schedule document
        await api.post("/schedules", {
          doctorId: doctor._id,
          doctorName: doctor.doctorName,
          isDoctorAvailable: true,
          scheduleBlocks: [{
            startTime: formStartTime,
            endTime: formEndTime,
            bookingType: formBookingType,
            isAvailable: formIsAvailable
          }]
        });
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      console.error(error);
      alert(error.response?.data?.message || "Failed to save block");
    }
  };

  const deleteBlock = async () => {
    try {
      const { existingSchedule, blockIndex } = editingContext;
      if (existingSchedule && blockIndex !== -1) {
        const newBlocks = existingSchedule.scheduleBlocks.filter((_: any, i: number) => i !== blockIndex);
        await api.put(`/schedules/${existingSchedule._id}`, { scheduleBlocks: newBlocks });
        setIsModalOpen(false);
        fetchData();
      }
    } catch (error) {
      console.error(error);
      alert("Failed to delete block");
    }
  };

  if (loading) return <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mt-20" />;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col lg:flex-row justify-between items-center bg-gray-50 gap-4">
          <h2 className="text-xl font-bold text-gray-800">Clinic-Wide Schedule</h2>
          {/* Weekday tabs removed */}
        </div>
        
        
        <div className="divide-y divide-gray-100">
          {doctors.map(doc => {
            const sched = schedules.find(s => s.doctorId === doc._id);
            const isOff = sched && !sched.isDoctorAvailable;
            const blocks = sched?.scheduleBlocks || [];

            return (
              <div key={doc._id} className={`p-6 flex flex-col md:flex-row gap-6 transition-colors ${isOff ? 'bg-gray-50/50' : 'hover:bg-sky-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300 ease-out z-10 relative/30'}`}>
                {/* Left Side: Doctor Info */}
                <div className="md:w-64 flex-shrink-0 flex flex-col gap-2">
                  <h3 className="font-bold text-lg text-gray-800">{doc.doctorName}</h3>
                  <p className="text-sm text-slate-600">{doc.specialization}</p>
                  
                  <button 
                    onClick={() => toggleDoctorDayOff(doc)}
                    className={`mt-2 w-fit text-xs px-3 py-1.5 rounded-full uppercase tracking-wider font-bold border transition-colors ${
                      isOff 
                        ? 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200' 
                        : 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200'
                    }`}
                  >
                    {isOff ? 'Mark Available' : 'Mark Off Day'}
                  </button>
                </div>

                {/* Right Side: Flexible Time Blocks */}
                <div className="flex-1 flex flex-wrap gap-3 items-start">
                  {isOff ? (
                    <div className="flex items-center gap-2 text-red-500 bg-red-50 px-4 py-3 rounded-xl border border-red-100 w-full md:w-auto h-full">
                      <AlertCircle size={20} />
                      <span className="font-bold">Doctor is unavailable.</span>
                    </div>
                  ) : (
                    <>
                      {blocks.map((block: any, idx: number) => (
                        <div 
                          key={block.blockId || idx}
                          onClick={() => openEditModal(doc, sched, block, idx)}
                          className={`cursor-pointer group relative overflow-hidden rounded-xl border-2 transition-all p-3 min-w-[200px] ${
                            block.isAvailable 
                              ? 'bg-white border-blue-100 hover:border-blue-400 shadow-sm' 
                              : 'bg-gray-50 border-gray-200 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-1.5">
                              <Clock size={16} className={block.isAvailable ? "text-blue-500" : "text-slate-500"} />
                              <span className={`font-bold ${block.isAvailable ? "text-gray-800" : "text-slate-600 line-through"}`}>
                                {block.startTime}
                              </span>
                            </div>
                            <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md ${
                              block.bookingType === 'Home Visit' 
                                ? 'bg-purple-100 text-purple-700' 
                                : 'bg-indigo-100 text-indigo-700'
                            }`}>
                              {block.bookingType.split(' ')[0]}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-1.5 mb-1 text-sm">
                            <span className="w-4"></span>
                            <span className={`font-bold ${block.isAvailable ? "text-gray-800" : "text-slate-600 line-through"}`}>
                              {block.endTime}
                            </span>
                          </div>
                          
                          {!block.isAvailable && (
                            <div className="mt-2 text-xs font-bold text-red-500 flex items-center gap-1">
                              <XCircle size={12}/> Unavailable
                            </div>
                          )}

                          {/* Hover Edit Overlay */}
                          <div className="absolute inset-0 bg-blue-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                            <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1">
                              <Edit size={14}/> Edit Slot
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Add New Block Buttons */}
                      <div className="flex gap-2">
                        <button 
                          onClick={() => openAddModal(doc, sched)}
                          className="h-[88px] min-w-[120px] rounded-xl border-2 border-dashed border-gray-300 hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-1 text-slate-600 hover:text-primary transition-all"
                        >
                          <Plus size={24} />
                          <span className="text-xs font-bold uppercase tracking-wider">Add Slot</span>
                        </button>
                        <button 
                          onClick={() => openOverrideModal(doc, sched)}
                          className="h-[88px] min-w-[120px] rounded-xl border-2 border-dashed border-gray-300 hover:border-primary hover:bg-primary/5 flex flex-col items-center justify-center gap-1 text-slate-600 hover:text-primary transition-all"
                        >
                          <AlertCircle size={24} />
                          <span className="text-xs font-bold uppercase tracking-wider">Add Override</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isModalOpen && editingContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gradient-to-r from-primary to-teal-500 flex justify-between items-center text-white">
              <h2 className="text-xl font-bold flex items-center gap-2">
                {editingContext.existingBlock ? <Edit size={20} /> : <Plus size={20} />}
                {editingContext.existingBlock ? 'Edit Time Slot' : 'Add Time Slot'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white transition-colors">
                <XCircle size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Doctor</p>
                    <p className="font-bold text-gray-800 text-lg">{editingContext.doctor.doctorName}</p>
                  </div>
                </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Start Time</label>
                  <input 
                    type="text" 
                    value={formStartTime} 
                    onChange={(e) => setFormStartTime(e.target.value)}
                    placeholder="e.g. 9:00 AM"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold text-gray-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">End Time</label>
                  <input 
                    type="text" 
                    value={formEndTime} 
                    onChange={(e) => setFormEndTime(e.target.value)}
                    placeholder="e.g. 12:00 PM"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold text-gray-800 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Visit Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => setFormBookingType("Clinic Visit")}
                    className={`py-3 rounded-xl font-bold border-2 transition-all ${
                      formBookingType === "Clinic Visit" 
                        ? "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm" 
                        : "bg-white border-gray-200 text-slate-600 hover:border-gray-300"
                    }`}
                  >
                    Clinic Visit
                  </button>
                  <button 
                    onClick={() => setFormBookingType("Home Visit")}
                    className={`py-3 rounded-xl font-bold border-2 transition-all ${
                      formBookingType === "Home Visit" 
                        ? "bg-purple-50 border-purple-500 text-purple-700 shadow-sm" 
                        : "bg-white border-gray-200 text-slate-600 hover:border-gray-300"
                    }`}
                  >
                    Home Visit
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Slot Availability</label>
                <div className="flex items-center p-2 bg-gray-50 rounded-xl border border-gray-200 gap-2">
                  <button
                    onClick={() => setFormIsAvailable(true)}
                    className={`flex-1 py-2 rounded-lg font-bold transition-all text-sm ${
                      formIsAvailable ? "bg-green-500 text-white shadow-sm" : "text-slate-600 hover:bg-gray-200"
                    }`}
                  >
                    Available
                  </button>
                  <button
                    onClick={() => setFormIsAvailable(false)}
                    className={`flex-1 py-2 rounded-lg font-bold transition-all text-sm ${
                      !formIsAvailable ? "bg-red-500 text-white shadow-sm" : "text-slate-600 hover:bg-gray-200"
                    }`}
                  >
                    Unavailable
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100">
                {editingContext.existingBlock && (
                  <button onClick={deleteBlock} className="px-4 py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-2">
                    <Trash2 size={18}/>
                  </button>
                )}
                <button onClick={saveBlock} className="flex-1 px-4 py-3 bg-primary text-white rounded-xl font-bold hover:bg-opacity-90 transition-all shadow-md">
                  {editingContext.existingBlock ? 'Save Changes' : 'Create Slot'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
