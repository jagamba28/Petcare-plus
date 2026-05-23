"use client";
import { useEffect, useState } from "react";

export default function OrdersManagement() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [prescription, setPrescription] = useState<any>(null);
  const [pet, setPet] = useState<any>(null);
  const [reminderConfig, setReminderConfig] = useState<any>({});
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/orders/admin/all");
      const data = await res.json();
      if (data.success) {
        setOrders(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch orders", error);
    } finally {
      setLoading(false);
    }
  };

  const openReminderModal = async (order: any) => {
    setSelectedOrder(order);
    setMessage("");
    setPrescription(null);
    setPet(null);
    setReminderConfig({});

    try {
      // Fetch Prescription for medicines details (dosage, frequency)
      if (order.prescriptionId) {
        const pRes = await fetch(`http://localhost:5000/api/prescriptions/${order.prescriptionId}`);
        const pData = await pRes.json();
        if (pData.success) {
          setPrescription(pData.data);
          
          // Initialize reminder config state based on prescription medicines
          const initialConfig: any = {};
          pData.data.medicines.forEach((med: any) => {
            initialConfig[med.medicineName] = {
              time: "09:00",
              durationDays: 7
            };
          });
          setReminderConfig(initialConfig);
        }
      }

      // Fetch Pet details for Pet Name
      if (order.petId) {
        const petRes = await fetch(`http://localhost:5000/api/pets/admin/${order.petId}`);
        if (petRes.ok) {
          const petData = await petRes.json();
          setPet(petData);
        }
      }
    } catch (error) {
      console.error("Failed to fetch context for reminders", error);
    }
  };

  const closeReminderModal = () => {
    setSelectedOrder(null);
    setPrescription(null);
    setPet(null);
  };

  const handleConfigChange = (medName: string, field: string, value: any) => {
    setReminderConfig((prev: any) => ({
      ...prev,
      [medName]: {
        ...prev[medName],
        [field]: value
      }
    }));
  };

  const submitReminders = async () => {
    if (!prescription || !pet || !selectedOrder) return;
    
    setIsSubmitting(true);
    setMessage("");

    const generatedReminders: any[] = [];
    const today = new Date();

    prescription.medicines.forEach((med: any) => {
      const config = reminderConfig[med.medicineName];
      if (config) {
        const days = parseInt(config.durationDays) || 7;
        const time = config.time || "09:00"; // Assuming 24hr HTML time input
        
        // Convert 24hr to 12hr format
        let timeParts = time.split(':');
        let h = parseInt(timeParts[0]);
        let m = timeParts[1];
        let ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12;
        h = h ? h : 12;
        let formattedTime = `${h.toString().padStart(2, '0')}:${m} ${ampm}`;

        for (let i = 0; i < days; i++) {
          const reminderDate = new Date(today);
          reminderDate.setDate(today.getDate() + i);
          const dateStr = reminderDate.toISOString().split('T')[0];

          generatedReminders.push({
            ownerId: selectedOrder.ownerId,
            petId: selectedOrder.petId,
            petName: pet.petName,
            prescriptionId: prescription._id,
            medicineName: med.medicineName,
            dosage: med.dosage,
            frequency: med.frequency,
            date: dateStr,
            time: formattedTime,
            completed: false
          });
        }
      }
    });

    try {
      const res = await fetch("http://localhost:5000/api/reminders/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reminders: generatedReminders })
      });
      const data = await res.json();
      if (data.success) {
        setMessage("Reminders successfully pushed to user's mobile app!");
        setTimeout(() => closeReminderModal(), 2000);
      } else {
        setMessage(data.message || "Failed to set reminders.");
      }
    } catch (error) {
      console.error("Submission error", error);
      setMessage("An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Order Management & Reminders</h2>
        <button onClick={fetchOrders} className="text-sm bg-gray-100 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition">
          Refresh List
        </button>
      </div>
      
      <div className="p-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-600">No orders found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 text-sm text-slate-600">
                  <th className="pb-3 font-medium">Order ID</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Total</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="border-b border-gray-100 hover:bg-sky-50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300 ease-out z-10 relative">
                    <td className="py-4 font-medium text-gray-800">{order.orderId}</td>
                    <td className="py-4 text-gray-600">{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td className="py-4">
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold">
                        {order.deliveryStatus}
                      </span>
                    </td>
                    <td className="py-4 font-medium text-gray-800">${order.totalPrice.toFixed(2)}</td>
                    <td className="py-4 text-right">
                      <button 
                        onClick={() => openReminderModal(order)}
                        className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90 transition shadow-sm"
                      >
                        Set Reminders
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reminder Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl">
              <h3 className="text-lg font-bold text-gray-800">Set Medicine Reminders</h3>
              <button onClick={closeReminderModal} className="text-slate-500 hover:text-red-500 transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              {!prescription || !pet ? (
                <div className="flex justify-center items-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mr-3"></div>
                  <span className="text-gray-600">Loading prescription context...</span>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-blue-500 uppercase font-bold tracking-wider">Patient</p>
                      <p className="text-lg font-bold text-blue-900">{pet.petName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-blue-500 uppercase font-bold tracking-wider">Order Ref</p>
                      <p className="font-bold text-blue-900">{selectedOrder.orderId}</p>
                    </div>
                  </div>

                  {message && (
                    <div className={`p-4 rounded-lg font-medium text-sm ${message.includes('success') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {message}
                    </div>
                  )}

                  <div className="space-y-4">
                    <h4 className="font-bold text-gray-800">Medicines in this Order</h4>
                    {prescription.medicines.map((med: any) => (
                      <div key={med._id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                          <div>
                            <p className="font-bold text-lg text-gray-800 flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-primary inline-block"></span>
                              {med.medicineName}
                            </p>
                            <p className="text-sm text-slate-600 mt-1">Dosage: {med.dosage} • Freq: {med.frequency}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">Time of Day</label>
                            <input 
                              type="time" 
                              value={reminderConfig[med.medicineName]?.time || "09:00"}
                              onChange={(e) => handleConfigChange(med.medicineName, 'time', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1">Duration (Days)</label>
                            <input 
                              type="number" 
                              min="1" max="90"
                              value={reminderConfig[med.medicineName]?.durationDays || 7}
                              onChange={(e) => handleConfigChange(med.medicineName, 'durationDays', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button 
                    onClick={submitReminders}
                    disabled={isSubmitting}
                    className={`w-full py-3 rounded-xl font-bold text-white shadow-sm transition ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-primary hover:bg-opacity-90'}`}
                  >
                    {isSubmitting ? 'Pushing Reminders to User App...' : 'Push Reminders to User App'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
