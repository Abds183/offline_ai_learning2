import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Edge Gallery – Intelligence Beyond Connectivity",
  description:
    "The Next Generation Offline AI Learning Assistant by Kamran Hussain (Student ID: 929-2025). Conversational AI, Edge Vision, Document Intelligence, Smart Study Studio, and Symbolic Mathematics in one unified workspace.",
  authors: [{ name: "Kamran Hussain" }],
  keywords: [
    "Edge Gallery",
    "Offline AI Assistant",
    "EdTech",
    "Kamran Hussain",
    "929-2025",
    "Study Studio",
    "Edge Vision",
    "Document Intelligence",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#F8FAFC] text-slate-900 antialiased selection:bg-blue-600 selection:text-white font-sans">
        {children}
      </body>
    </html>
  );
}
