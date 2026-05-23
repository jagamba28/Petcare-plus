"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { MapPin, Calendar, Clock, Edit2, AlertCircle, Plus, X, Stethoscope, Trash2, CheckCircle, Navigation, TrendingUp, Users, DollarSign } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AppointmentDashboard() {
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const selectedDay = "Everyday";

  // Modals
  const [rescheduleModal, setRescheduleModal] = useState<{isOpen: boolean, booking: any}>({ isOpen: false, booking: null });
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

  const [slotModal, setSlotModal] = useState<{
    isOpen: boolean, 
    doctor: any, 
    timeKey: string,
    existingBlock: any,
    existingSchedule: any
  }>({ isOpen: false, doctor: null, timeKey: "", existingBlock: null, existingSchedule: null });
  
  const [slotForm, setSlotForm] = useState({
    startTime: "",
    endTime: "",
    bookingType: "Clinic Visit",
    isAvailable: true
  });

  const fetchData = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const [bookRes, docRes, schedRes] = await Promise.all([
        api.get("/bookings/admin/all"),
        api.get("/doctors"),
        api.get("/schedules/all")
      ]);
      setBookings(bookRes.data.data || []);
      setDoctors(docRes.data.data || []);
      setSchedules(schedRes.data.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(true);
    const interval = window.setInterval(() => fetchData(false), 10000);
    return () => window.clearInterval(interval);
  }, []);

  // --- Derived Data ---
  const todayString = new Date().toISOString().split('T')[0];
  const todayTasks = bookings.filter(b => b.bookingDate === todayString && ['Upcoming', 'Confirmed', 'Rescheduled'].includes(b.bookingStatus));
  
  const schedulesForDay = schedules.filter(s => s.day === selectedDay);
  
  // Extract unique timeslots
  const allTimeBlocks: string[] = [];
  schedulesForDay.forEach(s => {
      s.scheduleBlocks.forEach((b: any) => {
          const timeKey = `${b.startTime} - ${b.endTime}`;
          if (!allTimeBlocks.includes(timeKey)) {
              allTimeBlocks.push(timeKey);
          }
      });
  });

  const timeToMinutes = (timeStr: string) => {
      if (!timeStr) return 0;
      const parts = timeStr.split(' ');
      if (parts.length < 2) return 0;
      let [hours, minutes] = parts[0].split(':');
      const modifier = parts[1];
      let h = parseInt(hours, 10);
      const m = parseInt(minutes, 10) || 0;
      if (h === 12) h = modifier === 'AM' ? 0 : 12;
      else if (modifier === 'PM') h += 12;
      return h * 60 + m;
  };
  
  allTimeBlocks.sort((a, b) => timeToMinutes(a.split(' - ')[0]) - timeToMinutes(b.split(' - ')[0]));

  // --- Actions ---
  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put(`/bookings/admin/reschedule/${rescheduleModal.booking._id}`, {
        bookingDate: rescheduleDate,
        bookingTime: rescheduleTime
      });
      setRescheduleModal({ isOpen: false, booking: null });
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to reschedule");
    }
  };

  const openSlotModal = (doctor: any, timeKey: string, existingBlock: any, existingSchedule: any) => {
    let st = "", et = "";
    if (timeKey) {
      [st, et] = timeKey.split(' - ');
    }
    
    setSlotForm({
      startTime: existingBlock ? existingBlock.startTime : st,
      endTime: existingBlock ? existingBlock.endTime : et,
      bookingType: existingBlock ? existingBlock.bookingType : "Clinic Visit",
      isAvailable: existingBlock ? existingBlock.isAvailable : true
    });

    setSlotModal({
      isOpen: true,
      doctor,
      timeKey,
      existingBlock,
      existingSchedule
    });
  };

  const handleSlotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { doctor, existingSchedule, existingBlock } = slotModal;
      
      let blocks = existingSchedule ? [...existingSchedule.scheduleBlocks] : [];
      
      if (existingBlock) {
        // Edit existing
        const index = blocks.findIndex((b: any) => b.blockId === existingBlock.blockId);
        if (index !== -1) {
          blocks[index] = { ...blocks[index], ...slotForm };
        }
      } else {
        // Add new
        blocks.push(slotForm);
      }

      if (existingSchedule) {
        await api.put(`/schedules/${existingSchedule._id}`, { scheduleBlocks: blocks, isDoctorAvailable: true });
      } else {
        await api.post("/schedules", {
          doctorId: doctor._id,
          doctorName: doctor.doctorName,
          day: "Everyday",
          isDoctorAvailable: true,
          scheduleBlocks: [slotForm]
        });
      }

      setSlotModal({ isOpen: false, doctor: null, timeKey: "", existingBlock: null, existingSchedule: null });
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to save slot");
    }
  };

  const handleSlotDelete = async () => {
    try {
      const { existingSchedule, existingBlock } = slotModal;
      if (existingSchedule && existingBlock) {
        const blocks = existingSchedule.scheduleBlocks.filter((b: any) => b.blockId !== existingBlock.blockId);
        await api.put(`/schedules/${existingSchedule._id}`, { scheduleBlocks: blocks });
        setSlotModal({ isOpen: false, doctor: null, timeKey: "", existingBlock: null, existingSchedule: null });
        fetchData();
      }
    } catch (error) {
      alert("Failed to delete slot");
    }
  };

  const toggleDoctorOverride = async (doctor: any, currentSchedule: any) => {
    try {
      if (currentSchedule) {
        await api.put(`/schedules/${currentSchedule._id}`, { isDoctorAvailable: !currentSchedule.isDoctorAvailable });
      } else {
        await api.post("/schedules", {
          doctorId: doctor._id,
          doctorName: doctor.doctorName,
          day: "Everyday",
          isDoctorAvailable: false,
          scheduleBlocks: []
        });
      }
      fetchData();
    } catch (error) {
      alert("Failed to toggle availability");
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  // Smart Metrics Logic
  const totalBookings = bookings.length;
  const completedBookings = bookings.filter(b => b.bookingStatus === 'Completed').length;
  const upcomingBookings = bookings.filter(b => b.bookingStatus === 'Upcoming').length;
  
  // Dummy chart data for automation visuals
  const chartData = [
    { name: "Mon", bookings: 12 },
    { name: "Tue", bookings: 19 },
    { name: "Wed", bookings: 15 },
    { name: "Thu", bookings: 22 },
    { name: "Fri", bookings: 28 },
    { name: "Sat", bookings: 35 },
    { name: "Sun", bookings: 20 },
  ];

  return (
    <div className="space-y-8 pb-12 max-w-full">
      {/* Smart Automation Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card-cinematic p-6 bg-gradient-to-br from-primary/20 to-white flex items-center justify-between">
          <div>
            <p className="text-sm font-black text-dark uppercase tracking-wider mb-1">Total Bookings</p>
            <h3 className="text-4xl font-black text-dark">{totalBookings}</h3>
          </div>
          <div className="p-4 bg-primary rounded-xl border-2 border-dark shadow-[2px_2px_0px_0px_rgba(43,45,66,1)]">
            <Calendar className="text-white" size={32} />
          </div>
        </div>
        
        <div className="card-cinematic p-6 bg-gradient-to-br from-secondary/20 to-white flex items-center justify-between">
          <div>
            <p className="text-sm font-black text-dark uppercase tracking-wider mb-1">Upcoming</p>
            <h3 className="text-4xl font-black text-dark">{upcomingBookings}</h3>
          </div>
          <div className="p-4 bg-secondary rounded-xl border-2 border-dark shadow-[2px_2px_0px_0px_rgba(43,45,66,1)]">
            <Clock className="text-white" size={32} />
          </div>
        </div>

        <div className="card-cinematic p-6 bg-gradient-to-br from-accent/20 to-white flex items-center justify-between">
          <div>
            <p className="text-sm font-black text-dark uppercase tracking-wider mb-1">Completed</p>
            <h3 className="text-4xl font-black text-dark">{completedBookings}</h3>
          </div>
          <div className="p-4 bg-accent rounded-xl border-2 border-dark shadow-[2px_2px_0px_0px_rgba(43,45,66,1)]">
            <CheckCircle className="text-dark" size={32} />
          </div>
        </div>
      </div>

      {/* Booking Trends Chart */}
      <section className="card-cinematic overflow-hidden p-6 mb-8">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="text-primary" size={28} />
          <h2 className="text-2xl font-black text-dark tracking-wide">BOOKING TRENDS</h2>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" stroke="#2B2D42" fontWeight="bold" />
              <YAxis stroke="#2B2D42" fontWeight="bold" />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: '3px solid #2B2D42', boxShadow: '4px 4px 0px 0px rgba(43,45,66,1)', fontWeight: 'bold' }} 
              />
              <Area type="monotone" dataKey="bookings" stroke="#2B2D42" strokeWidth={3} fillOpacity={1} fill="url(#colorBookings)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 1. Today's Task */}
      <section className="card-cinematic overflow-hidden">
        <div className="bg-primary/20 p-5 border-b-4 border-dark flex items-center justify-between">
          <h2 className="text-2xl font-black text-dark tracking-wide flex items-center gap-2">
            <CheckCircle className="text-primary" size={28} /> TODAY'S TASK
          </h2>
          <div className="text-sm font-black text-dark bg-accent px-4 py-2 rounded-xl shadow-[2px_2px_0px_0px_rgba(43,45,66,1)] border-2 border-dark">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-slate-600 uppercase tracking-wider font-bold">
              <tr>
                <th className="p-4">Time</th>
                <th className="p-4">Booking ID</th>
                <th className="p-4">Doctor</th>
                <th className="p-4">Type</th>
                <th className="p-4">Pet ID</th>
                <th className="p-4">Address</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {todayTasks.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-600">No tasks scheduled for today.</td></tr>
              ) : (
                todayTasks.sort((a,b) => timeToMinutes(a.bookingTime) - timeToMinutes(b.bookingTime)).map(task => (
                  <tr key={task._id} className="hover:bg-sky-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300 ease-out z-10 relative">
                    <td className="p-4 font-bold text-gray-800">{task.bookingTime}</td>
                    <td className="p-4 font-bold text-primary">{task.bookingId}</td>
                    <td className="p-4 font-medium text-gray-700">{task.doctorName}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                        task.bookingType.toLowerCase().includes('home') ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {task.bookingType}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-gray-800">{task.petProfile?.petName || task.petName}</div>
                      <div className="text-xs text-slate-600">{task.petProfile?.breed || task.petProfile?.petId || task.petId?.substring(0, 8)}</div>
                    </td>
                    <td className="p-4">
                      {task.bookingType.toLowerCase().includes('home') ? (
                        task.latitude && task.longitude ? (
                          <a 
                            href={`https://www.google.com/maps/search/?api=1&query=${task.latitude},${task.longitude}`} 
                            target="_blank" 
                            rel="noreferrer"
                            className="flex items-center gap-1 text-purple-600 hover:underline"
                          >
                            <MapPin size={14} /> View Map
                          </a>
                        ) : (
                          <div className="max-w-xs text-purple-700">
                            <div className="flex items-center gap-1 font-bold"><MapPin size={14} /> Address</div>
                            <div className="text-xs text-gray-600">{formatBookingAddress(task)}</div>
                          </div>
                        )
                      ) : (
                        <span className="text-slate-500 italic">Clinic</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md text-xs font-bold flex items-center w-fit gap-1">
                        <Clock size={12}/> {task.bookingStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Standard Daily Schedule Table */}
      <section className="card-cinematic overflow-hidden">
        <div className="bg-secondary p-5 border-b-4 border-dark flex flex-col md:flex-row justify-between items-center gap-4">
          <h2 className="text-2xl font-black text-dark tracking-wide flex items-center gap-2">
            <Calendar className="text-dark" size={28} /> DAILY SCHEDULE
          </h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr>
                <th className="p-4 border-b border-r border-gray-200 bg-gray-50 font-black text-gray-700 w-40 sticky left-0 z-10">TIME SLOT</th>
                {doctors.map(d => (
                  <th key={d._id} className="p-4 border-b border-r border-gray-200 bg-gray-50 min-w-[140px]">
                    <div className="font-bold text-gray-800">{d.doctorName}</div>
                    <div className="text-xs text-slate-600 font-medium">{d.specialization}</div>
                  </th>
                ))}
              </tr>
              {/* Doctor Override Row */}
              <tr>
                <td className="p-2 border-b border-r border-gray-200 bg-gray-100 text-xs font-bold text-slate-600 sticky left-0 z-10">STATUS OVERRIDE</td>
                {doctors.map(d => {
                  const docSched = schedulesForDay.find(s => s.doctorId === d._id);
                  const isAvailable = !docSched || docSched.isDoctorAvailable !== false;
                  return (
                    <td key={`override-${d._id}`} className="p-2 border-b border-r border-gray-200 bg-gray-50">
                      <button 
                        onClick={() => toggleDoctorOverride(d, docSched)}
                        className={`text-xs font-bold px-3 py-1 rounded-full w-full transition-colors ${
                          isAvailable ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-500 text-white shadow-inner'
                        }`}
                      >
                        {isAvailable ? 'Available' : 'UNAVAILABLE'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {allTimeBlocks.length === 0 ? (
                <tr>
                  <td colSpan={doctors.length + 1} className="p-12 text-slate-600">No time slots found. Click a cell below to add one to the standard schedule.</td>
                </tr>
              ) : (
                allTimeBlocks.map(timeStr => {
                  const [start, end] = timeStr.split(' - ');
                  return (
                    <tr key={timeStr} className="hover:bg-blue-50/30 group">
                      <td className="p-3 border-b border-r border-gray-200 font-bold text-sm text-gray-700 bg-white sticky left-0 z-10 group-hover:bg-blue-50/50">
                        {timeStr}
                      </td>
                      {doctors.map(d => {
                        const docSched = schedulesForDay.find(s => s.doctorId === d._id);
                        const isDocOff = docSched && docSched.isDoctorAvailable === false;
                        
                        if (isDocOff) {
                          return (
                            <td key={`${d._id}-${timeStr}`} className="p-0 border-b border-r border-gray-200 bg-red-50/40 relative">
                              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-red-300 transform -rotate-12 pointer-events-none">OFF</div>
                            </td>
                          );
                        }

                        const block = docSched?.scheduleBlocks?.find((b:any) => b.startTime === start && b.endTime === end);
                        
                        if (block) {
                          return (
                            <td key={`${d._id}-${timeStr}`} className="p-2 border-b border-r border-gray-200 bg-white">
                              <div 
                                onClick={() => openSlotModal(d, timeStr, block, docSched)}
                                className={`h-full w-full rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-all border-2 ${
                                  !block.isAvailable ? 'bg-gray-100 border-gray-200 opacity-60' :
                                  block.bookingType.includes('Home') ? 'bg-purple-50 border-purple-200 hover:border-purple-400' : 'bg-blue-50 border-blue-200 hover:border-blue-400'
                                }`}
                              >
                                <span className={`text-xs font-bold ${!block.isAvailable ? 'text-slate-600 line-through' : block.bookingType.includes('Home') ? 'text-purple-700' : 'text-blue-700'}`}>
                                  {block.bookingType}
                                </span>
                                {!block.isAvailable && <span className="text-[10px] text-red-500 font-bold uppercase mt-0.5">Booked/Unavailable</span>}
                              </div>
                            </td>
                          );
                        }

                        // Empty Cell
                        return (
                          <td key={`${d._id}-${timeStr}`} className="p-2 border-b border-r border-gray-200 bg-white">
                            <div 
                              onClick={() => openSlotModal(d, timeStr, null, docSched)}
                              className="h-full min-h-[48px] w-full rounded-lg border-2 border-dashed border-transparent hover:border-blue-300 hover:bg-blue-50/50 flex items-center justify-center cursor-pointer transition-colors text-transparent hover:text-blue-400"
                            >
                              <Plus size={16} />
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Appointment Table */}
      <section className="card-cinematic overflow-hidden">
        <div className="p-5 border-b-4 border-dark flex items-center justify-between bg-accent">
          <h2 className="text-2xl font-black text-dark tracking-wide flex items-center gap-2">
            <Stethoscope className="text-dark" size={28} /> MASTER BOOKINGS
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white border-b border-gray-200 text-slate-600 uppercase tracking-wider font-bold">
              <tr>
                <th className="p-4">Booking ID</th>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Pet Profile</th>
                <th className="p-4">User / Address</th>
                <th className="p-4">Visit Type</th>
                <th className="p-4">Doctor</th>
                <th className="p-4">Status</th>
                <th className="p-4">Payment / Refund</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-sky-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300 ease-out z-10 relative transition-colors">
                  <td className="p-4 font-bold text-primary">{b.bookingId}</td>
                  <td className="p-4">
                    <div className="font-bold text-gray-800">{b.bookingDate}</div>
                    <div className="text-xs font-medium text-slate-600">{b.bookingTime}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-start gap-3">
                      {b.petProfile?.profileImage ? (
                        <img src={b.petProfile.profileImage} alt={b.petProfile.petName} className="w-10 h-10 rounded-lg object-cover border border-gray-200" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                          {(b.petProfile?.petName || b.petName || "P").charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-primary">{b.petProfile?.petName || b.petName}</div>
                        <div className="text-xs text-slate-600">{b.petProfile?.breed || 'Breed N/A'} • {formatPetAge(b.petProfile)}</div>
                        <div className="text-xs text-slate-600">{b.petProfile?.weight ? `${b.petProfile.weight} kg` : 'Weight N/A'} • Allergies: {b.petProfile?.allergies || 'None'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-gray-800">{b.owner?.name || 'User'}</div>
                    <div className="text-xs text-slate-600">{b.owner?.phone || b.phoneNumber || 'N/A'}</div>
                    <div className="mt-1 max-w-xs text-xs text-gray-600">{formatBookingAddress(b)}</div>
                  </td>
                  <td className="p-4 font-medium text-gray-700">{b.bookingType}</td>
                  <td className="p-4 font-bold text-gray-700">{b.doctorName}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                      b.bookingStatus === 'Upcoming' ? 'bg-green-100 text-green-700' :
                      b.bookingStatus === 'Completed' ? 'bg-blue-100 text-blue-700' :
                      'bg-red-100 text-red-700'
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
                  <td className="p-4 text-right">
                    {b.bookingStatus === 'Upcoming' && (
                      <button 
                        onClick={() => {
                          setRescheduleDate(b.bookingDate);
                          setRescheduleTime(b.bookingTime);
                          setRescheduleModal({ isOpen: true, booking: b });
                        }}
                        className="button-cinematic bg-accent text-dark hover:bg-yellow-400"
                      >
                        Reschedule
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modals */}

      {/* Reschedule Modal */}
      {rescheduleModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg flex items-center gap-2 text-gray-800">
                <Edit2 size={18} className="text-blue-500"/> Reschedule Appointment
              </h3>
              <button onClick={() => setRescheduleModal({isOpen: false, booking: null})}><X className="text-slate-500 hover:text-gray-600"/></button>
            </div>
            <form onSubmit={handleRescheduleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">New Date</label>
                <input type="date" required value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 font-medium" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">New Time</label>
                <input type="text" required value={rescheduleTime} onChange={e => setRescheduleTime(e.target.value)} placeholder="e.g. 10:00 AM"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 font-bold" />
              </div>
              <button type="submit" className="button-cinematic w-full bg-primary text-dark hover:bg-pink-400 mt-4">
                Confirm Reschedule
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Slot Modal */}
      {slotModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg flex items-center gap-2 text-gray-800">
                <Clock size={18} className="text-primary"/> {slotModal.existingBlock ? 'Edit Slot' : 'Add Slot'}
              </h3>
              <button onClick={() => setSlotModal({isOpen: false, doctor: null, timeKey: "", existingBlock: null, existingSchedule: null})}><X className="text-slate-500 hover:text-gray-600"/></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="p-3 bg-blue-50 text-blue-800 rounded-xl text-sm font-bold border border-blue-100 flex justify-between">
                <span>Dr. {slotModal.doctor?.doctorName}</span>
                <span>Standard Daily Slot</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Start Time</label>
                  <input type="text" required value={slotForm.startTime} onChange={e => setSlotForm({...slotForm, startTime: e.target.value})} placeholder="9:00 AM"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-primary font-bold" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">End Time</label>
                  <input type="text" required value={slotForm.endTime} onChange={e => setSlotForm({...slotForm, endTime: e.target.value})} placeholder="10:00 AM"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:border-primary font-bold" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Visit Type</label>
                <div className="flex gap-2">
                  <button onClick={() => setSlotForm({...slotForm, bookingType: "Clinic Visit"})} 
                    className={`flex-1 py-2 rounded-lg font-bold border-2 text-sm ${slotForm.bookingType === 'Clinic Visit' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200 text-slate-600'}`}>
                    Clinic Visit
                  </button>
                  <button onClick={() => setSlotForm({...slotForm, bookingType: "Home Visit"})} 
                    className={`flex-1 py-2 rounded-lg font-bold border-2 text-sm ${slotForm.bookingType === 'Home Visit' ? 'bg-purple-50 border-purple-500 text-purple-700' : 'border-gray-200 text-slate-600'}`}>
                    Home Visit
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Status</label>
                <div className="flex gap-2">
                  <button onClick={() => setSlotForm({...slotForm, isAvailable: true})} 
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-colors ${slotForm.isAvailable ? 'bg-green-500 text-white' : 'bg-gray-100 text-slate-600'}`}>
                    Available
                  </button>
                  <button onClick={() => setSlotForm({...slotForm, isAvailable: false})} 
                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-colors ${!slotForm.isAvailable ? 'bg-gray-500 text-white' : 'bg-gray-100 text-slate-600'}`}>
                    Unavailable (Booked)
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                {slotModal.existingBlock && (
                  <button onClick={handleSlotDelete} className="button-cinematic px-4 py-3 bg-red-400 text-dark hover:bg-red-500 flex items-center justify-center mr-2">
                    <Trash2 size={18}/>
                  </button>
                )}
                <button onClick={handleSlotSubmit} className="button-cinematic flex-1 py-3 bg-secondary text-dark hover:bg-blue-400">
                  Save Slot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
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
