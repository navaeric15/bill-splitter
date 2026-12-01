import "./globals.css";
import Nav from "./Nav";

export const metadata = {
  title: "Bill Splitter",
  description: "Split a bill, tax, and tip between friends.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="/theme-init.js" />
      </head>
      <body>
        <div className="page">
          <Nav />
          <main className="main">{children}</main>
          <footer className="footer">Made for MIS325, Washington State University.</footer>
        </div>
      </body>
    </html>
  );
}
