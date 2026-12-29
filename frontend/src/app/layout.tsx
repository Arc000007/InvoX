import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import WorkspaceBar from "@/components/WorkspaceBar";

export const metadata: Metadata = {
  title: "InvoX · Invoice financing",
  description: "Review and manage invoice financing in Indian languages.",
};

// Apply the saved appearance before the browser paints the first page.
const appearance = `try{const m=localStorage.getItem("invox.appearance");if(m==="light"||m==="dark")document.documentElement.dataset.mode=m}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html: appearance}} />
        {process.env.NEXT_PUBLIC_DEMO !== "1" && <script src="https://checkout.razorpay.com/v1/checkout.js" async />}
      </head>
      <body className="antialiased">
        <AuthProvider>
          <WorkspaceBar />
          {process.env.NEXT_PUBLIC_DEMO === "1" && (
            <aside className="bg-indigo-950 text-white text-center px-4 py-2 text-sm">
              Hackathon preview · Sample accounts and simulated AI · Payments and account changes disabled.
              {" "}<a className="underline" href="/login">Choose a demo account</a>
            </aside>
          )}
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
