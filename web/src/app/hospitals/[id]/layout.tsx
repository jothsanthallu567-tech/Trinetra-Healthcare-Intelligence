import { Suspense } from "react";

export default function HospitalDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<main className="min-h-screen bg-[#edf7fa]" />}>{children}</Suspense>;
}
