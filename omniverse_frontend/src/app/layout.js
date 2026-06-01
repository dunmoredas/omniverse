// src/app/layout.js
import "./globals.css";
import Header from "./components/Header";
import ClientThemeProvider from "./components/ClientThemeProvider";
import BackendStatus from "./components/BackendStatus"; // ADD THIS IMPORT

export const metadata = {
  title: "Omniverse",
  description: "Omniverse - Homepage",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        {/* Theme + global header */}
        <ClientThemeProvider>
          <Header />
          <main style={{ marginTop: "64px" }}>
            <BackendStatus /> {/* ADD THIS COMPONENT */}
            {children}
          </main>
        </ClientThemeProvider>
      </body>
    </html>
  );
}