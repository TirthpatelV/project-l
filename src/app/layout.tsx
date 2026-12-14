import type { Metadata } from "next";
import { LIBRARY_INFO } from "@/lib/library-config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${LIBRARY_INFO.name} — Smart Reading Library & Seat Management`,
  description: LIBRARY_INFO.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#faf9f6] text-slate-900 selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
