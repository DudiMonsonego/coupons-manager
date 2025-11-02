import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Plus, Settings, Archive, Ticket, Users } from "lucide-react";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();

  const navItems = [
    { name: "בית", url: createPageUrl("Dashboard"), icon: Home },
    { name: "הוסף", url: createPageUrl("AddVoucher"), icon: Plus },
    { name: "משפחה", url: createPageUrl("Family"), icon: Users },
    { name: "ארכיון", url: createPageUrl("Archive"), icon: Archive },
    { name: "הגדרות", url: createPageUrl("Settings"), icon: Settings },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-sky-50 via-teal-50 to-emerald-50">
      <style>
        {`
          :root {
            --primary-50: #f0f9ff;
            --primary-100: #e0f2fe;
            --primary-500: #06b6d4;
            --primary-600: #0891b2;
            --primary-700: #0e7490;
            --secondary-500: #10b981;
            --secondary-600: #059669;
          }
          
          input[type="number"]::-webkit-inner-spin-button,
          input[type="number"]::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
          }
          
          input[type="number"] {
            -moz-appearance: textfield;
          }
        `}
      </style>

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-sky-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to={createPageUrl("Dashboard")} className="flex items-center gap-3 group">
              <div className="w-12 h-12 bg-gradient-to-br from-sky-400 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow">
                <Ticket className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
                  ניהול שוברים
                </h1>
                <p className="text-sm text-gray-500">עוקבים אחרי הכסף שלך</p>
              </div>
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.url}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-200 ${
                    location.pathname === item.url
                      ? "bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-lg"
                      : "text-gray-600 hover:bg-sky-100"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-sky-200 z-50">
        <div className="flex justify-around items-center px-2 py-3">
          {navItems.map((item) => (
            <Link
              key={item.name}
              to={item.url}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-200 ${
                location.pathname === item.url
                  ? "text-sky-600 bg-sky-50"
                  : "text-gray-500"
              }`}
            >
              <item.icon className={`w-6 h-6 ${location.pathname === item.url ? "scale-110" : ""}`} />
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}