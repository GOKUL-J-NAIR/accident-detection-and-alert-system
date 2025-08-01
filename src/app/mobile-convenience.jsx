"use client";

import React from "react";
import Image from "next/image";
import InfoCard from "../components/info-card";
import { Typography, Card, CardBody } from "@material-tailwind/react";

const OPTIONS = [
  {
    title: "24/7",
    description: "Continuous Monitoring",
  },
  {
    title: "99%",
    description: "Detection Accuracy",
  },
  {
    title: "Instant",
    description: "Emergency Alerts",
  },
  {
    title: "AI-Powered",
    description: "User Condition Analysis",
  },
];

export function AccidentDetection() {
  return (
    <section className="py-20 px-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto items-center">
       <div></div>
        <div className="col-span-1 mx-auto max-w-lg px-4 lg:px-0">
          <Typography variant="h2" color="blue-gray" className="mb-4">
            Smart Accident Detection
          </Typography>
          <Typography
            variant="lead"
            className="mb-5 px-4 text-left text-xl !text-gray-500 lg:px-0"
          >
            Real-time IoT-based monitoring to detect accidents, analyze incidents, and alert emergency responders.
          </Typography>

          <div className="col-span-2 grid gap-5 grid-cols-2">
            {OPTIONS.map(({ title, description }) => (
              <InfoCard key={title} title={title}>
                {description}
              </InfoCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AccidentDetection;
