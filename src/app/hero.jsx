"use client";

import Image from "next/image";
import { Button, Typography } from "@material-tailwind/react";


function Hero() {
  return (
    <div className="relative min-h-screen w-full">
      <header className="grid !min-h-[49rem] bg-gray-900 px-8">
        <div className="container mx-auto mt-32 grid h-full w-full grid-cols-1 place-items-center lg:mt-14 lg:grid-cols-2">
          <div className="col-span-1">
            <Typography variant="h1" color="white" className="mb-4">
              ML-Powered <br /> Accident Detection
            </Typography>
            <Typography
              variant="lead"
              className="mb-7 !text-white md:pr-16 xl:pr-28"
            >
             Embrace road safety with real time accident Detection and alert system. stay protected with our ml-driven safety system, anytime anywhere
            </Typography>
            <Typography className="mb-4" color="white" variant="h6">
              Get the product
            </Typography>
            <div className="flex flex-col gap-2 md:mb-2 md:w-10/12 md:flex-row">
              <Button
                size="lg"
                color="white"
                className="flex justify-center items-center gap-3"
              >
                <Image
                  width={256}
                  height={256}
                  src="/logos/amazon.png"
                  alt="metamask"
                  className="w-6 h-6"
                />
               Amazon
              </Button>
              <Button
                size="lg"
                color="white"
                className="flex justify-center items-center gap-3"
              >
                <Image
                  width={256}
                  height={256}
                  src="/logos/flipkart.png"
                  alt="metamask"
                  className="w-6 h-6"
                />
                Flipkart
              </Button>
            </div>
          </div>
         
        </div>
      </header>
      <div className="mx-8 lg:mx-16 -mt-24 rounded-xl bg-white p-5 md:p-14 shadow-md">
        <div>
          <Typography variant="h3" color="blue-gray" className="mb-3">
            Accident Detection App
          </Typography>
          <Typography
            variant="paragraph"
            className="font-normal !text-gray-500 lg:w-5/12"
          >
            Our app continuously monitors motion data from IoT sensors to detect potential accidents in real time. In case of an incident, it captures the surrounding environment, analyzes the user's condition, and sends immediate alerts to emergency contacts, ensuring a rapid response.
          </Typography>
        </div>
      </div>
    </div>
  );
}
export default Hero;
