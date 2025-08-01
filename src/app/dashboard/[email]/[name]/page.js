"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { UserCircle } from "lucide-react";
import { useUser, useClerk } from "@clerk/nextjs";
import { db, doc, setDoc, onSnapshot } from "../../../../firebase";
import toast, { Toaster } from "react-hot-toast";
import { avatars } from "@/components/consts";


export default function AlertsEmail() {
  const params = useParams();
  const name = decodeURIComponent(params.name)
  const email = decodeURIComponent(params.email)
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk(); 
  const [emergencyContacts, setEmergencyContacts] = useState({
    contact1: "",
    contact2: "",
    contact3: "",
  });

  useEffect(() => {
    if (isLoaded && user) {
      const contactDocRef = doc(db, "contacts", user.id);
      const unsubscribe = onSnapshot(contactDocRef, (docSnap) => {
        if (docSnap.exists()) {
          setEmergencyContacts(docSnap.data());
        }
      });
      return () => unsubscribe();
    }
  }, [isLoaded, user]);

  const handleContactChange = (field, value) => {
    setEmergencyContacts((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const saveEmergencyContacts = async () => {
    if (!user) return;

    const { contact1, contact2, contact3 } = emergencyContacts;
    if (!contact1 && !contact2 && !contact3) {
      toast.error("At least one emergency contact is required!");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
      (contact1 && !emailRegex.test(contact1)) ||
      (contact2 && !emailRegex.test(contact2)) ||
      (contact3 && !emailRegex.test(contact3))
    ) {
      toast.error("Please enter valid email addresses!");
      return;
    }

    try {
      const contactDocRef = doc(db, "contacts", user.id);
      await setDoc(contactDocRef, emergencyContacts, { merge: true });
      toast.success("Emergency contacts saved successfully!");
    } catch (error) {
      console.error("Error saving contacts:", error);
      toast.error("Failed to save emergency contacts.");
    }
  };

  // Sign-out handler
  const handleSignOut = async () => {
    try {
      await signOut(); // Clerk's signOut function
      
      window.location.href = "/"; // Redirect to home page
    } catch (error) {
      console.error("Error signing out:", error);
      toast.error("Failed to sign out.");
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white flex items-center justify-center">
        <p className="text-blue-400 text-lg font-medium animate-pulse">
          Loading profile...
        </p>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white">
      <Toaster position="top-right" reverseOrder={false} />

      {/* Navbar */}
      <nav className="bg-black/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/"
            className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text"
          >
            Accident Detection Authority
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors duration-300"
            >
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <button
              onClick={handleSignOut}
              className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 transition-colors duration-300 font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-8 bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
          User Profile
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Profile Info Card */}
          <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl border border-gray-700">
            <div className="flex items-center gap-4 mb-6">
              {avatars[0] ? (
                <img
                  src={avatars[0]}
                  alt="Profile"
                  className="w-20 h-20 rounded-full object-cover border-2 border-blue-500"
                />
              ) : (
                <UserCircle size={80} className="text-blue-400" />
              )}
              <div>
                <h2 className="text-2xl font-bold">{name}</h2>
                <p className="text-gray-400">{email}</p>
              </div>
            </div>
          </div>

          {/* Emergency Contacts Card */}
          <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl border border-gray-700">
            <h3 className="text-xl font-semibold mb-4">Emergency Contacts</h3>
            <div className="space-y-4">
              {["contact1", "contact2", "contact3"].map((contact, index) => (
                <div key={contact}>
                  <label className="block text-gray-400 mb-1">
                    Contact {index + 1} {index === 0 && <span className="text-red-400">*</span>}
                  </label>
                  <input
                    type="email"
                    value={emergencyContacts[contact]}
                    onChange={(e) =>
                      handleContactChange(contact, e.target.value)
                    }
                    className="w-full p-2 rounded-md bg-gray-900 border border-gray-700 focus:border-blue-500 focus:outline-none text-white transition-colors"
                    placeholder={`Enter email ${index + 1}`}
                  />
                </div>
              ))}
              <button
                onClick={saveEmergencyContacts}
                className="w-full mt-4 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-md hover:from-blue-600 hover:to-purple-600 transition-all duration-300 font-medium"
              >
                Save Contacts
              </button>
            </div>
            <p className="text-gray-400 text-sm mt-2">
              * At least one contact is required
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}