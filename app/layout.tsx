import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "M/M — The Campus Mystery Experiment",
  description: "A campus social experiment built around aliases, clues, side quests, curiosity and consent. Not another swipe app.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
