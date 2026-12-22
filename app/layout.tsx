import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "MYSTERY MATCH — The Unknown Network",
  description: "A campus-exclusive social discovery experience built around anonymous signals, curiosity-led missions, shared moments and mutual consent.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
