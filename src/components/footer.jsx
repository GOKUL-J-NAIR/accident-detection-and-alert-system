"use client";
import Image from "next/image";
import { Typography, IconButton, Button } from "@material-tailwind/react";

const LINKS = ["About Us", "Careers", "Press", "Blog", "Pricing"];
const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="mt-10 bg-gray-900 px-8 pt-12">
      <div className="container mx-auto">
        <div className="flex flex-wrap justify-center gap-8 md:justify-between">
          <div className="text-center md:text-left">
            <Typography
              as="a"
              href="https://www.material-tailwind.com"
              target="_blank"
              variant="h5"
              color="white"
              className="mb-4"
            >
              Accident Detection Authority
            </Typography>
            <Typography color="white" className="mb-12 font-normal">
              Stay connected. Stay safe.
            </Typography>
           
          </div>
          <div className="mt-8 w-full md:mt-0 md:w-auto">
            <Typography variant="h6" color="white" className="mb-3">
              Get the product
            </Typography>
            <div className="flex flex-col gap-2">
              <Button
                color="white"
                className="flex items-center justify-center"
              >
                <Image
                  width={256}
                  height={256}
                  src="/logos/amazon.png"
                  className="-mt-0.5 mr-2 h-6 w-6"
                  alt="ios"
                />
                Amazon
              </Button>
              <Button
                color="white"
                className="flex items-center justify-center"
              >
                <Image
                  width={256}
                  height={256}
                  src="/logos/flipkart.png"
                  className="-mt-0.5 mr-2 h-6 w-6"
                  alt="ios"
                />
                Flipkart
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-center gap-y-4 gap-x-8   py-7 md:justify-between">
          

          <div className="flex gap-2">
           
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
