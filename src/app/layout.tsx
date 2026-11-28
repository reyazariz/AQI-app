import type { Metadata } from "next";
import "./globals.css";
import Script from "next/script";

export const metadata: Metadata = {
  title: "IRIS AI — Personal Clean Air Intelligence Platform",
  description:
    "Don't just monitor the air. Make every breath count. Live environmental intelligence, AI Clean Air Twin, Indoor Air Doctor, Real-Map Exposure Routing, and What-If Simulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#060b14] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
        {/* Cursor glow follower */}
        <div id="cursor-glow" aria-hidden="true" />
        <Script id="cursor-glow-script" strategy="afterInteractive">{`
          (function(){
            var glow = document.getElementById('cursor-glow');
            if(!glow) return;
            document.addEventListener('mousemove', function(e){
              glow.style.left = e.clientX + 'px';
              glow.style.top  = e.clientY + 'px';
            });
          })();
        `}</Script>
      </body>
    </html>
  );
}
