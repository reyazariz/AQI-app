import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IRIS — Personal Clean Air Intelligence Platform",
  description:
    "Don't just monitor the air. Make every breath count. Live environmental intelligence, AI Clean Air Twin, Indoor Air Doctor, Exposure Routing, and What-If Simulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F4F8FD] text-[#172B45] selection:bg-[#DCEBFA] selection:text-[#172B45]">
        {children}
      </body>
    </html>
  );
}
