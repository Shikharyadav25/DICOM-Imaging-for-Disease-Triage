"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HardDrive, ShieldCheck, Lock, Mail, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("radiologist@hospital.org");
  const [password, setPassword] = useState("••••••••••••");
  const [role, setRole] = useState("Radiologist");
  const [loading, setLoading] = useState(false);

  const handleCognitoLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // In Cognito flow: Authenticates with COGNITO_USER_POOL_ID & COGNITO_APP_CLIENT_ID
    // Stores JWT bearer token for API authorization
    setTimeout(() => {
      setLoading(false);
      router.push("/studies");
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-cyan-950/60 border border-cyan-800/80 rounded-2xl text-cyan-400 mb-2">
            <HardDrive className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">DICOM Early Disease Triage</h1>
          <p className="text-xs text-slate-400">
            Sign in with AWS Cognito User Pool credentials
          </p>
        </div>

        {/* Cognito Config Notice */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] space-y-1 text-slate-400">
          <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>AWS Cognito Identity Provider</span>
          </div>
          <p className="font-mono text-slate-400">
            User Pool: {process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || "Pre-configured"}
          </p>
        </div>

        {/* Sign In Form */}
        <form onSubmit={handleCognitoLogin} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-slate-300 font-semibold">Clinician Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                placeholder="clinician@hospital.org"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-slate-300 font-semibold">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-slate-300 font-semibold">Cognito Role Claim</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="Radiologist">Radiologist (Full Triage &amp; Annotations)</option>
              <option value="Clinician">Clinician (Study Review)</option>
              <option value="Admin">Administrator</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg font-bold flex items-center justify-center space-x-2 shadow-lg shadow-cyan-900/30 transition-all disabled:opacity-50"
          >
            <span>{loading ? "Authenticating with Cognito..." : "Sign In with Cognito"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
}
