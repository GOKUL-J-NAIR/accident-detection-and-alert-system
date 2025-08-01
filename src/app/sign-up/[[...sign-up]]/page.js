import { SignUp } from "@clerk/nextjs";
import Link from "next/link";

export default function SignUpPage() {
  return (
    <div className="bg-black min-h-screen">
      <div className="bg-black flex justify-start text-white font-bold px-4 py-3">
       <Link href={'/'}> Accident Detection Authority</Link>
      </div>
      <div className="pt-10 flex justify-center items-center w-full min-h-[70vh]">
        <SignUp
        />
      </div>
    </div>
  );
}
