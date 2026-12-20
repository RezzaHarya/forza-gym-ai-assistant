import "./globals.css";

export const metadata = {
  title: "Forza GYM ",
  description: "Asisten latihan Forza GYM",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
