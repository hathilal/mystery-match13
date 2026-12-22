import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "MYSTERY MATCH — Find your people", description: "A little mystery. A real connection. A campus experience built around shared vibes." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
