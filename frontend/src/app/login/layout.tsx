import type { Metadata } from "next";
import StaffPwaRegister from "@/components/StaffPwaRegister";
import { staffPwaMetadata } from "@/lib/pwaMetadata";

export const metadata: Metadata = {
  title: "DineAI — Staff Login",
  description: "Sign in to the Aura Luxury Dining staff dashboard",
  ...staffPwaMetadata,
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaffPwaRegister />
      {children}
    </>
  );
}
