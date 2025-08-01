"use client";

import React, { useEffect, useState } from "react";
import {
  database,
  ref,
  onValue,
  db,
  doc,
  getDoc,
  setDoc,
} from "../../../firebase";
import Link from "next/link";
import { UserCircle } from "lucide-react";
import { fft } from "fft-js";
import toast from "react-hot-toast";
import { useUser } from "@clerk/nextjs";

export default function AlertPage() {
  const { user } = useUser();
  const [sensorData, setSensorData] = useState(null);
  const [locationData, setLocationData] = useState(null);
  const [userData, setUserData] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [buffer, setBuffer] = useState({
    accelX: [],
    accelY: [],
    accelZ: [],
  });
  const bufferSize = 32;
  const fallThreshold = 1.6;

  // Fetch user data from Firebase
  useEffect(() => {
    const userRef = ref(database, "user"); // Adjust path if necessary
    const unsubscribe = onValue(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          setUserData(data);
        } else {
          console.log("No user data found");
          setUserData(null);
        }
      },
      (error) => {
        console.error("Error fetching user data:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  // Fetch sensor and location data
  useEffect(() => {
    const mpuRef = ref(database, "mpu6050");
    const locationRef = ref(database, "location");

    const unsubscribeMpu = onValue(mpuRef, (snapshot) => {
      if (snapshot.exists()) {
        setSensorData(snapshot.val());
      } else {
        setSensorData(null);
        setPrediction(null);
      }
    });

    const unsubscribeLocation = onValue(locationRef, (snapshot) => {
      if (snapshot.exists()) {
        setLocationData(snapshot.val());
      } else {
        setLocationData(null);
      }
    });

    return () => {
      unsubscribeMpu();
      unsubscribeLocation();
    };
  }, []);

  // Process sensor data when both sensorData and userData are available
  useEffect(() => {
    if (!sensorData || !userData) {
      console.log("Waiting for sensorData or userData...");
      return;
    }

    const { accelX, accelY, accelZ, gyroX, gyroY, gyroZ } = sensorData;
    const totalAcceleration =
      accelX * accelX + accelY * accelY + accelZ * accelZ;
    const finalAcceleration = Math.sqrt(totalAcceleration);

    setBuffer((prev) => {
      const newAccelX = [...prev.accelX, accelX].slice(-bufferSize);
      const newAccelY = [...prev.accelY, accelY].slice(-bufferSize);
      const newAccelZ = [...prev.accelZ, accelZ].slice(-bufferSize);

      console.log(finalAcceleration);

      if (
        finalAcceleration > fallThreshold &&
        newAccelX.length === bufferSize
      ) {
        const orientation = calculateOrientation(gyroX, gyroY, gyroZ);
        const fftX = calculateFFTMagnitude(newAccelX);
        const fftY = calculateFFTMagnitude(newAccelY);
        const fftZ = calculateFFTMagnitude(newAccelZ);

        const features = [
          orientation,
          accelX,
          accelY,
          accelZ,
          fftX,
          fftY,
          fftZ,
        ];
        makePrediction(features);
      }

      return {
        accelX: newAccelX,
        accelY: newAccelY,
        accelZ: newAccelZ,
      };
    });
  }, [sensorData, userData]);

  // Calculate orientation from gyro data
  const calculateOrientation = (gyroX, gyroY, gyroZ) => {
    const pitch =
      Math.atan2(gyroY, Math.sqrt(gyroX * gyroX + gyroZ * gyroZ)) *
      (180 / Math.PI);
    const roll =
      Math.atan2(gyroX, Math.sqrt(gyroY * gyroY + gyroZ * gyroZ)) *
      (180 / Math.PI);
    return Math.sqrt(pitch * pitch + roll * roll);
  };

  // Calculate FFT magnitude
  const calculateFFTMagnitude = (data) => {
    const phasors = fft(data);
    const magnitudes = phasors.map((phasor) => {
      const real = phasor[0];
      const imag = phasor[1];
      return Math.sqrt(real * real + imag * imag);
    });
    return magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length;
  };

  const createAlert = async () => {
    try {
      if (!userData || !locationData) {
        throw new Error("Missing user or location data");
      }

      const lastAlertTime = createAlert.lastAlertTime || 0;
      const currentTime = Date.now();
      const timeSinceLastAlert = currentTime - lastAlertTime;

      if (timeSinceLastAlert < 5000) {
        console.log("Alert already added recently");
        return;
      }

      const locationName = `${locationData.latitude}, ${locationData.longitude}`;

      const alertObj = {
        checked: false,
        contact: [userData.contact1, userData.contact2].filter(Boolean),
        date: new Date().toLocaleDateString("en-GB").replace(/\//g, "-"),
        email: userData.email,
        location: locationName,
        name: userData.name,
        time: new Date().toLocaleTimeString("en-US", { hour12: false }),
      };

      const alertsRef = doc(db, "alerts", "all_alerts");
      const alertsDoc = await getDoc(alertsRef);

      if (alertsDoc.exists()) {
        const existingAlerts = alertsDoc.data().alerts || [];
        await setDoc(
          alertsRef,
          { alerts: [...existingAlerts, alertObj] },
          { merge: true }
        );
      } else {
        await setDoc(alertsRef, { alerts: [alertObj] });
      }
      console.log("Alert created successfully");

      // Update the last alert time
      createAlert.lastAlertTime = currentTime;
    } catch (error) {
      console.error("Error creating alert:", error);
      toast.error("Failed to create alert: " + error.message);
    }
  };
  // Initialize lastAlertTime
  createAlert.lastAlertTime = 0;

  // Handle callback actions when a fall is detected
  const callBackactions = async () => {
    try {
      if (!userData) {
        throw new Error("User data not loaded");
      }
      await createAlert();

      const contactDocRef = doc(db, "contacts", user.id);
      const contactDoc = await getDoc(contactDocRef);

      if (!contactDoc.exists()) {
        console.log("No contacts found for user:", user.id);
        toast.error("No emergency contacts found!");
        return;
      }

      const contactData = contactDoc.data();
      const emails = [
        contactData.contact1,
        contactData.contact2,
        contactData.contact3,
      ].filter((email) => email && email.trim() !== "");

      if (emails.length === 0) {
        console.log("No valid email addresses found");
        toast.error("No valid email addresses found!");
        return;
      }

      const response = await fetch("/server/api/mailer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          emails,
          subject: "Accident Detected!",
          message: `An accident has been detected on ${new Date().toLocaleString()}. Please check on ${
            userData.name
          } at location: ${locationData.latitude}, ${locationData.longitude}.`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to send email alerts");
      }
    } catch (error) {
      console.error("Error in callBackactions:", error);
      toast.error("Failed to send email alerts: " + error.message);
    }
  };

  // Make a prediction using the API
  const makePrediction = async (features) => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ features }),
      });

      if (!response.ok) {
        throw new Error("Prediction request failed");
      }

      const result = await response.json();
      setPrediction(result);
      if (["runFall", "freeFall", "walkFall"].includes(result.prediction)) {
        await callBackactions();
        setTimeout(() => setPrediction(null), 5000);
      }
    } catch (error) {
      console.error("Error making prediction:", error);
      setPrediction({ error: error.message });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white">
      <nav className="bg-black/80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/"
            className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text hover:from-blue-300 hover:to-purple-400 transition-all duration-300"
          >
            Accident Detection Authority
          </Link>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors duration-300"
          >
            <UserCircle size={20} />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-8 bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
          MPU6050 Sensor Dashboard
        </h1>

        {/* Accident Detection Display */}
        {prediction &&
          ["runFall", "freeFall", "walkFall"].includes(
            prediction.prediction
          ) && (
            <div className="mb-6 p-4 bg-red-900/50 border border-red-700 rounded-xl text-center">
              <p className="text-2xl font-bold text-red-400 animate-pulse">
                Accident Detected!
              </p>
              <p className="text-gray-300 mt-2">
                Emergency contacts have been notified.
              </p>
            </div>
          )}

        {/* Display Sensor and Location Data */}
        {sensorData || locationData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sensorData &&
              Object.entries(sensorData).map(([key, value]) => (
                <div
                  key={key}
                  className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl border border-gray-700 hover:border-blue-500 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20"
                >
                  <p className="text-gray-400 font-medium uppercase tracking-wide text-sm">
                    {key.replace(/([A-Z])/g, " $1").trim()}
                  </p>
                  <p className="text-2xl font-bold mt-2 bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
                    {value}
                  </p>
                </div>
              ))}
            {locationData &&
              Object.entries(locationData).map(([key, value]) => (
                <div
                  key={key}
                  className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl border border-gray-700 hover:border-blue-500 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20"
                >
                  <p className="text-gray-400 font-medium uppercase tracking-wide text-sm">
                    {key}
                  </p>
                  <p className="text-2xl font-bold mt-2 bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
                    {value}
                  </p>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-red-400 text-lg font-medium animate-pulse">
              No sensor or location data available
            </p>
            <p className="text-gray-400 mt-2">
              Please check your sensor connection
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
