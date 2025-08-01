"use client";
import React, { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  database,
  ref,
  onValue,
  db,
  doc,
  getDoc,
  setDoc,
  getDocs,
} from "../../firebase";
import { CloseOutlined, LoadingOutlined } from "@ant-design/icons";
import toast from "react-hot-toast";
import { CheckBadgeIcon } from "@heroicons/react/24/outline";
import { Navbar as MTNavbar, Typography } from "@material-tailwind/react";
import { collection, updateDoc } from "firebase/firestore";
import { avatars } from "../../components/consts";
import { useRouter } from "next/navigation";
import { fft } from "fft-js";
import { useUser } from "@clerk/nextjs";

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const [alerts, setAlerts] = useState([]);
  const [deletingAlert, setDeletingAlert] = useState(null);
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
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

  useEffect(() => {
    const userRef = ref(database, "user");
    const unsubscribe = onValue(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          console.log("User Data Received:", data);
          setUserData(data);
        } else {
          console.log("No user data found in Firebase");
          setUserData(null);
        }
      },
      (error) => {
        console.error("Error fetching user data:", error);
      }
    );
    return () => unsubscribe();
  }, []);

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

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const adminRef = collection(db, "alerts");
        const querySnapshot = await getDocs(adminRef);
        if (!querySnapshot.empty) {
          const docSnap = querySnapshot.docs[0];
          setAlerts(docSnap.data().alerts || []);
        }
      } catch (error) {
        console.log("Error fetching alerts:", error);
      }
    };

    fetchAlerts();
  }, []);

  function handleOpen() {
    setOpen((cur) => !cur);
  }

  const getTimeAgo = (dateString, timeString) => {
    if (!dateString || !timeString) return "Unknown time";
    const [day, month, year] = dateString.split("-");
    const formattedDate = `${year}-${month}-${day}T${timeString}`;
    const alertDateTime = new Date(formattedDate);
    if (isNaN(alertDateTime.getTime())) {
      return "Invalid date";
    }
    return formatDistanceToNow(alertDateTime, { addSuffix: true });
  };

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
      createAlert.lastAlertTime = currentTime;
      toast.success("Accident detected, refresh the screen please!.");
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
          }. Click here to view location: https://www.google.com/maps/search/?api=1&query=${
            locationData.latitude
          },${locationData.longitude}`,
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

  const handleDeleteAlert = async (
    name,
    email,
    date,
    time,
    location,
    index
  ) => {
    setDeletingAlert({ name, email, date, time, location });
    try {
      const adminRef = collection(db, "alerts");
      const querySnapshot = await getDocs(adminRef);
      const docSnap = querySnapshot.docs[0];
      const alertsDoc = docSnap.ref;
      const currentAlerts = docSnap.data().alerts || [];
      const updateAlerts = currentAlerts.filter((_, i) => i !== index);
      await updateDoc(alertsDoc, { alerts: updateAlerts });
      setAlerts((prevAlerts) =>
        prevAlerts.filter(
          (alert) =>
            alert.name !== name ||
            alert.email !== email ||
            alert.date !== date ||
            alert.time !== time
        )
      );
      toast.success("Deleted successfully.");
    } catch (error) {
      console.log("Error deleting alert:", error);
      toast.error("server down!. Try again");
    } finally {
      setDeletingAlert(null);
    }
  };

  const handleCheckedUpdate = async (alert, index) => {
    if (index === undefined || !alerts[index]) {
      toast.error("Invalid alert.");
      return;
    }
    const updatedAlert = { ...alert, checked: !alert.checked };
    const updatedAlerts = [...alerts];
    updatedAlerts[index] = updatedAlert;
    setAlerts(updatedAlerts);
    try {
      const adminRef = collection(db, "alerts");
      const querySnapshot = await getDocs(adminRef);
      const docSnap = querySnapshot.docs[0];
      const alertsDoc = docSnap.ref;
      const currentAlerts = docSnap.data().alerts || [];
      currentAlerts[index].checked = updatedAlert.checked;
      await updateDoc(alertsDoc, { alerts: currentAlerts });
      toast.success("Status updated successfully.");
    } catch (error) {
      console.log("Error updating alert status:", error);
      toast.error("Server down! Try again.");
      setAlerts(alerts);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-900 text-white">
      {/* Sidebar could be added here if needed */}
      <div className="flex flex-col w-full">
        {/* Navbar */}
        <MTNavbar
          fullWidth
          shadow={false}
          blurred={false}
          className="fixed top-0 z-50 border-0 bg-blue-gray-900"
          color="blue-gray"
        >
          <div className="container mx-auto flex items-center justify-between px-4 py-2">
            <Typography
              as="a"
              href="/"
              variant="h6"
              color="white"
              className="text-sm md:text-base"
            >
              Accident Detection Authority
            </Typography>
          </div>
        </MTNavbar>

        {/* Main Content */}
        <div className="flex flex-col w-full p-4 pt-16 md:pt-20 lg:pt-24 min-h-screen overflow-x-auto">
          <div className="max-w-full mx-auto w-full lg:w-3/4 rounded-lg border border-gray-200 shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse bg-white text-left text-xs md:text-sm text-gray-500">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    {[
                      "Name",
                      "Status",
                      "Location",
                      "Contact",
                      "Time Ago",
                      "",
                    ].map((header) => (
                      <th
                        key={header}
                        className="px-2 py-2 md:px-4 md:py-3 font-medium text-gray-900 whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 border-t border-gray-100">
                  {alerts.map((alert, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <th className="flex items-center gap-2 px-2 py-3 md:px-4 md:py-4 font-normal text-gray-900 min-w-[200px]">
                        <div className="relative h-8 w-8 md:h-10 md:w-10 flex-shrink-0">
                          <img
                            onClick={() =>
                              router.push(
                                `/dashboard/${alert.email}/${alert.name}`
                              )
                            }
                            className="h-full w-full rounded-full object-cover object-center cursor-pointer"
                            src={
                              avatars[
                                Math.floor(Math.random() * avatars.length)
                              ]
                            }
                            alt="Avatar"
                          />
                          <span
                            className={`absolute right-0 bottom-0 h-2 w-2 rounded-full ${
                              alert.checked ? "bg-green-400" : "bg-red-400"
                            } ring ring-white`}
                          ></span>
                        </div>
                        <div className="text-xs md:text-sm truncate">
                          <div
                            onClick={() => {
                              router.push("/dashboard/alerts");
                            }}
                            className="font-medium text-gray-700 hover:underline cursor-pointer"
                          >
                            {alert.name}
                          </div>
                          <div
                            onClick={() => {
                              if (!alert.checked) {
                                router.push("/dashboard/monitoring");
                              }
                            }}
                            className={`text-gray-400 ${
                              !alert.checked
                                ? "hover:underline cursor-pointer"
                                : ""
                            }`}
                          >
                            {alert.email}
                          </div>
                        </div>
                      </th>
                      <td className="px-2 py-3 md:px-4 md:py-4 min-w-[100px]">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
                            alert.checked
                              ? "bg-green-50 text-green-600"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              alert.checked ? "bg-green-600" : "bg-red-600"
                            }`}
                          ></span>
                          {alert.checked ? "checked" : "unchecked"}
                        </span>
                      </td>
                      <td
                        className={`px-2 py-3 md:px-4 md:py-4 min-w-[120px] truncate cursor-pointer hover:bg-gray-100 ${
                          !alert.checked ? "hover:underline cursor-pointer" : ""
                        }`}
                        onClick={() => {
                          if (!alert.checked) {
                            window.open(
                              `https://www.google.com/maps/search/?api=1&query=${alert.location}`,
                              "_blank"
                            );
                          }
                        }}
                      >
                        {alert.location}
                      </td>
                      <td className="px-2 py-3 md:px-4 md:py-4 min-w-[150px]">
                        <div className="flex flex-wrap gap-1">
                          {alert.contact?.map((cont, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-600 whitespace-nowrap"
                            >
                              {cont}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-3 md:px-4 md:py-4 min-w-[120px] truncate">
                        <div className="text-xs md:text-sm text-gray-500">
                          {getTimeAgo(alert.date, alert.time)}
                        </div>
                      </td>
                      <td className="px-2 py-3 md:px-4 md:py-4 min-w-[100px]">
                        <div className="flex justify-end gap-2 md:gap-4">
                          {deletingAlert &&
                          deletingAlert.name === alert.name &&
                          deletingAlert.email === alert.email &&
                          deletingAlert.date === alert.date &&
                          deletingAlert.time === alert.time ? (
                            <LoadingOutlined className="h-5 w-5 md:h-6 md:w-6" />
                          ) : (
                            <svg
                              onClick={() =>
                                handleDeleteAlert(
                                  alert.name,
                                  alert.email,
                                  alert.date,
                                  alert.time,
                                  alert.location,
                                  index
                                )
                              }
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className="h-5 w-5 md:h-6 md:w-6 cursor-pointer"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                              />
                            </svg>
                          )}
                          {alert.checked ? (
                            <CheckBadgeIcon
                              onClick={() => handleCheckedUpdate(alert, index)}
                              className="cursor-pointer h-5 w-5 md:h-6 md:w-6"
                            />
                          ) : (
                            <CloseOutlined
                              onClick={() => handleCheckedUpdate(alert, index)}
                              className="cursor-pointer h-5 w-5 md:h-6 md:w-6"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
