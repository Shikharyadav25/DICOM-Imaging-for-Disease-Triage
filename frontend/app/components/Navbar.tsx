"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HardDrive, ShieldCheck, UserCheck } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 shadow-sm">
              <HardDrive className="w-4 h-4" />
            </div>
            <Link
              href="/studies"
              className="text-base font-bold text-white tracking-tight hover:text-cyan-400 transition-colors"
            >
              DICOM Early Disease Triage
            </Link>
          </div>

          {/* Navigation Links & Auth Badge */}
          <div className="flex items-center space-x-3">
            <nav className="flex items-center space-x-1 sm:space-x-2">
              <Link
                href="/studies"
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  pathname.startsWith("/studies")
                    ? "bg-slate-800 text-cyan-400 border border-slate-700 shadow-inner"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                Studies
              </Link>
            </nav>

            <div className="h-4 w-px bg-slate-800" />

            {/* AWS Cognito Auth Session Badge */}
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-medium">Cognito Auth</span>
              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[10px] text-cyan-400 font-mono">
                Radiologist
              </span>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
}

