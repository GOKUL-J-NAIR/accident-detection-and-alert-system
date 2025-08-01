"use client";

import React from "react";
import {
  Navbar as MTNavbar,
  Collapse,
  IconButton,
  Typography,
  Button,
} from "@material-tailwind/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { useUser } from "@clerk/nextjs";

export function Navbar() {
  const { user } = useUser();
  const [open, setOpen] = React.useState(false);
  const [isScrolling, setIsScrolling] = React.useState(false);

  function handleOpen() {
    setOpen((cur) => !cur);
  }

  React.useEffect(() => {
    window.addEventListener(
      "resize",
      () => window.innerWidth >= 960 && setOpen(false)
    );
  }, []);

  React.useEffect(() => {
    function handleScroll() {
      if (window.scrollY > 0) {
        setIsScrolling(true);
      } else {
        setIsScrolling(false);
      }
    }

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <MTNavbar
      fullWidth
      shadow={false}
      blurred={false}
      color={isScrolling ? "white" : "transparent"}
      className="fixed top-0 z-50 border-0"
    >
      <div className="container mx-auto flex items-center justify-between">
        <Typography
          as="a"
          href="/"
          variant="h6"
          color={isScrolling ? "gray" : "white"}
        >
          Accident Detection Authority
        </Typography>
        <ul
          className={`ml-10 hidden items-center gap-6 lg:flex ${
            isScrolling ? "text-gray-900" : "text-white"
          }`}
        ></ul>
        <div className="hidden gap-2 lg:flex lg:items-center">
          {user ? (
            <a href="/dashboard">
              <Button color={isScrolling ? "gray" : "white"} size="sm">
                dashboard
              </Button>
            </a>
          ) : (
            <a href="/sign-up">
              <Button color={isScrolling ? "gray" : "white"} size="sm">
                signup
              </Button>
            </a>
          )}
        </div>
        <IconButton
          variant="text"
          color={isScrolling ? "gray" : "white"}
          onClick={handleOpen}
          className="ml-auto inline-block lg:hidden"
        >
          {open ? (
            <XMarkIcon strokeWidth={2} className="h-6 w-6" />
          ) : (
            <Bars3Icon strokeWidth={2} className="h-6 w-6" />
          )}
        </IconButton>
      </div>
      <Collapse open={open}>
        <div className="container mx-auto mt-4 rounded-lg border-t border-blue-gray-50 bg-white px-6 py-5">
          <ul className="flex flex-col gap-4 text-blue-gray-900"></ul>
          <div className="mt-4 flex items-center gap-2">
              {user ? (
                <a href="/dashboard">
                  <Button color={isScrolling ? "gray" : "white"} size="sm">
                    dashboard
                  </Button>
                </a>
              ) : (
                <a href="/sign-up">
                  <Button color={isScrolling ? "gray" : "white"} size="sm">
                    signup
                  </Button>
                </a>
              )}
          </div>
        </div>
      </Collapse>
    </MTNavbar>
  );
}

export default Navbar;
