import "./globals.css";

export const metadata = {
  title: "AI Analytics Dashboard",
  description: "Upload data, get instant AI-powered insights and visualizations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
