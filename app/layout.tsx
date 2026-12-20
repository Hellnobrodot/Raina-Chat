import { InstallProvider } from "@/components/Install";
import "@fontsource-variable/inter/index.css";
import "./globals.css";
import "./aether.css";
export const metadata = {
  manifest: "/manifest.webmanifest",
  title: "Raina - Your AI Assistant",
  description: "Write, learn, plan and build with Raina.",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <InstallProvider>{children}</InstallProvider>
      </body>
    </html>
  );
}
