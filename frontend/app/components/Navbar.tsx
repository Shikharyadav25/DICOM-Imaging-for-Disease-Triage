"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HardDrive } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="bg-slate-900 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400">
              <HardDrive className="w-4 h-4" />
            </div>
            <Link
              href="/studies"
              className="text-base font-bold text-white tracking-tight hover:text-cyan-400 transition-colors"
            >
              DICOM Imaging Platform
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center space-x-1 sm:space-x-3">
            <Link
              href="/studies"
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                pathname.startsWith("/studies")
                  ? "bg-slate-800 text-cyan-400 border border-slate-700"
                  : "text-slate-300 hover:text-white hover:bg-slate-800/60"
              }`}
            >
              Studies
            </Link>
          </nav>

        </div>
      </div>
    </header>
  );
}
