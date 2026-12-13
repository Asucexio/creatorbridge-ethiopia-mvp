import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CreatorBridge Ethiopia — Creator marketplace & attribution",
    template: "%s · CreatorBridge Ethiopia",
  },
  description:
    "Find verified Ethiopian creators, run campaigns, track deliverables and connect influencer activity to real sales in ETB.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
