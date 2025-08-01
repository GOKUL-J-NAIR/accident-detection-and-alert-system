"use client";

import React from "react";
import { Typography } from "@material-tailwind/react";

import {
  BellAlertIcon,
  CameraIcon,
  ShieldCheckIcon,
  ChartBarIcon,
} from "@heroicons/react/24/solid";

import FeatureCard from "../components/feature-card";

const FEATURES = [
  {
    icon: BellAlertIcon,
    title: "Real-Time Accident Detection",
    children:
      "Continuously monitors motion data from IoT sensors to detect accidents instantly and trigger alerts for quick action.",
  },
  {
    icon: CameraIcon,
    title: "Incident Image Capture",
    children:
      "Automatically captures the surrounding environment when an accident is detected, providing crucial visual context.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Emergency Alerts",
    children:
      "Notifies emergency contacts and caregivers immediately, ensuring rapid response and assistance when needed.",
  },
  {
    icon: ChartBarIcon,
    title: "User Condition Analysis",
    children:
      "Performs sentiment analysis on captured images to assess the user's condition and determine the severity of the incident.",
  },
];

export function Features() {
  return (
    <section className="py-28 px-4">
      <div className="container mx-auto mb-20 text-center">
        <Typography color="blue-gray" className="mb-2 font-bold uppercase">
          Accident Detection App
        </Typography>
        <Typography variant="h1" color="blue-gray" className="mb-4">
          Intelligent Safety Monitoring
        </Typography>
        <Typography
          variant="lead"
          className="mx-auto w-full px-4 !text-gray-500 lg:w-11/12 lg:px-8 "
        >
          Our app combines IoT sensors, real-time monitoring, and AI-powered analysis to detect accidents, capture crucial moments, and ensure quick emergency response.
        </Typography>
      </div>
      <div className="container mx-auto grid max-w-6xl grid-cols-1 gap-4 gap-y-12 md:grid-cols-2">
        {FEATURES.map((props, idx) => (
          <FeatureCard key={idx} {...props} />
        ))}
      </div>
    </section>
  );
}
export default Features;
