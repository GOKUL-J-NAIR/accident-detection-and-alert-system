"use client";

import React from "react";
import { Typography, Card } from "@material-tailwind/react";

const FAQS = [
  {
    title: "How does the accident detection system work?",
    desc: "Our app uses advanced sensors and AI algorithms to detect sudden impacts or unusual movements. If an accident is detected, an alert is automatically sent to emergency contacts.",
  },
  {
    title: "What happens after an accident is detected?",
    desc: "Once an accident is detected, the app sends an immediate alert with your location to your registered emergency contacts and, if enabled, to emergency services.",
  },
  {
    title: "Can I manually trigger an emergency alert?",
    desc: "Yes, you can manually trigger an emergency alert through the app’s SOS button in case of distress or if you witness an accident.",
  },
  {
    title: "Does the app work without an internet connection?",
    desc: "Yes, the app can detect accidents even without an internet connection. However, emergency alerts require a network connection to send messages and share locations.",
  },
  {
    title: "Is my location data secure?",
    desc: "Absolutely. Your location data is only shared with your chosen emergency contacts and emergency responders when an accident is detected.",
  },
  {
    title: "How can I add or update my emergency contacts?",
    desc: "You can easily add or update emergency contacts in the app settings. Navigate to the 'Emergency Contacts' section and enter the contact details.",
  },
];

export function Faqs() {
  return (
    <section className="px-8 py-20">
      <div className="container max-w-6xl mx-auto">
        <div className="text-center">
          <Typography variant="h1" color="blue-gray" className="mb-4">
            Frequently Asked Questions
          </Typography>
          <Typography
            variant="lead"
            className="mx-auto mb-24 !text-gray-500 lg:w-3/5"
          >
            Find answers to common questions about our accident detection app 
            and how it keeps you safe.
          </Typography>
        </div>

        <div className="grid gap-20 md:grid-cols-1 lg:grid-cols-3">
          {FAQS.map(({ title, desc }) => (
            <Card key={title} shadow={false} color="transparent">
              <Typography color="blue-gray" className="pb-6" variant="h4">
                {title}
              </Typography>
              <div className="pt-2">
                <Typography className="font-normal !text-gray-500">
                  {desc}
                </Typography>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Faqs;
