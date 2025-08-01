"use client";

import React from "react";
import { Typography, Card, CardBody, Avatar } from "@material-tailwind/react";
import { UserIcon } from "@heroicons/react/24/solid";
import TestimonialCard from "../components/testimonial-card";

const TESTIMONIALS = [
  {
    feedback:
      "This app saved my life! After an accident, it immediately alerted emergency contacts and shared my location. A must-have for every driver!",
    client: "David Johnson",
    title: "Road Safety Advocate",
    img: "/image/avatar1.jpg",
  },
  {
    feedback:
      "As a first responder, I’ve seen how crucial timely alerts are. This app ensures that help reaches accident victims faster than ever.",
    client: "Sarah Thompson",
    title: "Emergency Responder",
    img: "/image/avatar2.jpg",
  },
  {
    feedback:
      "The real-time accident detection is truly revolutionary. It gives me peace of mind knowing my loved ones will get help in case of an emergency.",
    client: "Michael Lee",
    title: "Concerned Parent",
    img: "/image/avatar3.jpg",
  },
];

export function Testimonials() {
  return (
    <section className="px-10 !py-20">
      <div className="container mx-auto">
        <div className="mb-20 flex w-full flex-col items-center">
          <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-lg bg-gray-900 text-white ">
            <UserIcon className="h-6 w-6" />
          </div>
          <Typography variant="h2" color="blue-gray" className="mb-2">
            What Users Say
          </Typography>
          <Typography
            variant="lead"
            className="mb-10 max-w-3xl text-center !text-gray-600"
          >
            Hear from people who have experienced the life-saving impact of our 
            accident detection app. Real stories, real safety.
          </Typography>
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-3 lg:px-20">
          {TESTIMONIALS.map((props, key) => (
            <TestimonialCard key={key} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
