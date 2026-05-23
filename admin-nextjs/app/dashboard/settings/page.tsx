"use client";

import { useState, useEffect } from "react";
import { Save, MapPin } from "lucide-react";

export default function SettingsPage() {
  const [clinicName, setClinicName] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    fetchClinicLocation();
  }, []);

  const fetchClinicLocation = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/clinic");
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setClinicName(data.clinicName || "");
          setAddress(data.address || "");
          setPincode(data.pincode || "");
          setLatitude(data.latitude?.toString() || "");
          setLongitude(data.longitude?.toString() || "");
        }
      }
    } catch (error) {
      console.error("Failed to fetch clinic location", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setMessage({ text: "Geolocation is not supported by your browser", type: "error" });
      return;
    }
    
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLatitude(lat.toString());
        setLongitude(lng.toString());
        
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
          if (res.ok) {
            const data = await res.json();
            if (data && data.address) {
              const fullAddress = data.display_name;
              const postCode = data.address.postcode;
              if (fullAddress) setAddress(fullAddress);
              if (postCode) setPincode(postCode);
              setMessage({ text: "Location captured successfully! Remember to save.", type: "success" });
            }
          }
        } catch (e) {
          setMessage({ text: "Location captured. Could not auto-fill address text.", type: "success" });
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        setMessage({ text: "Unable to retrieve your location. Please check browser permissions.", type: "error" });
        setIsLocating(false);
      }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage({ text: "", type: "" });

    try {
      const res = await fetch("http://localhost:5000/api/clinic", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicName,
          address,
          pincode,
          latitude: parseFloat(latitude) || 0,
          longitude: parseFloat(longitude) || 0,
        }),
      });

      if (res.ok) {
        setMessage({ text: "Clinic location updated successfully!", type: "success" });
      } else {
        setMessage({ text: "Failed to update clinic location.", type: "error" });
      }
    } catch (error) {
      setMessage({ text: "An error occurred while saving.", type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Clinic Settings</h1>
        <p className="text-slate-600 mt-1">Manage the clinic's global settings, including location and contact details.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gray-50/50 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-primary/10 p-2 rounded-lg text-primary">
              <MapPin size={20} />
            </div>
            <h2 className="text-lg font-semibold text-gray-800">Clinic Location & Address</h2>
          </div>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={isLocating}
            className="flex items-center space-x-2 bg-sky-100 hover:bg-sky-200 text-primary px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-70 text-sm"
          >
            {isLocating ? (
              <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-primary"></div>
            ) : (
              <MapPin size={16} />
            )}
            <span>{isLocating ? "Locating..." : "Use Current Location"}</span>
          </button>
        </div>
        
        <form onSubmit={handleSave} className="p-6 space-y-6">
          {message.text && (
            <div className={`p-4 rounded-lg text-sm font-medium ${
              message.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"
            }`}>
              {message.text}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-gray-700">Clinic Name</label>
              <input
                type="text"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                required
              />
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-gray-700">Full Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-primary transition-colors resize-none"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                required
              />
            </div>
            <div className="hidden md:block"></div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Latitude (GPS)</label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Longitude (GPS)</label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary focus:border-primary transition-colors"
                required
              />
            </div>
          </div>
          
          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center space-x-2 bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-70"
            >
              {isSaving ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              ) : (
                <Save size={20} />
              )}
              <span>{isSaving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
