import type { Metadata } from "next";
import { cookies } from "next/headers";
import ProfileSettings from "./_components/ProfileSettings";
import type { Role } from "./_services/profile.service";

export const metadata: Metadata = { title: "Profile Settings — DineAI" };

export default async function ProfilePage() {
  const role = ((await cookies()).get("dineai_role")?.value ?? "MANAGER") as Role;
  return <ProfileSettings role={role} />;
}
