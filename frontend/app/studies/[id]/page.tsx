"use client";

import { useEffect, useState, use, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import CornerstoneViewer from "../../components/CornerstoneViewer";
import { 
  getStudy, 
  updateStudyStatus, 
  updateStudyPriority,
  analyzeStudy, 
  getStudyAuditLogs,
  deleteStudy, 
  Study, 
  AuditLog 
} from "../../../lib/api/studies";
import { 
  ArrowLeft, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  Cpu, 
  Activity, 
  ShieldAlert, 
  Clock, 
  History,
  FileText,
  Sparkles,
  RefreshCw
} from "lucide-react";

export default function StudyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const idStr = resolvedParams.id;
  const router = useRouter();

  const [study, setStudy] = useState<Study | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status & Priority update states
  const [selectedStatus, setSelectedStatus] = useState("UPLOADED");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // AI Inference State
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Delete state
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchStudyDetail = useCallback(async (isPolling = false) => {
    if (!isPolling) setLoading(true);
    setError(null);
    try {
      const data = await getStudy(idStr);
      setStudy(data);
      setSelectedStatus(data.status || "UPLOADED");

      const logs = await getStudyAuditLogs(idStr);
      setAuditLogs(logs);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || "Unable to load study details.");
      } else {
        setError("Unable to load study details.");
      }
    } finally {
      if (!isPolling) setLoading(false);
    }
  }, [idStr]);

  useEffect(() => {
    fetchStudyDetail();
  }, [fetchStudyDetail]);

  // Polling interval when study is in PROCESSING state (waiting for SQS worker callback)
  useEffect(() => {
    if (study?.status === "PROCESSING") {
      const interval = setInterval(() => {
        fetchStudyDetail(true);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [study?.status, fetchStudyDetail]);

  const handleTriggerAnalysis = async () => {
    if (!study) return;
    setAnalyzing(true);
    setAnalysisMessage(null);

    try {
      const updated = await analyzeStudy(study.id);
      setStudy(updated);
      setAnalysisMessage({ 
        type: "success", 
        text: "Inference job dispatched to AWS SQS queue. Awaiting worker processing..." 
      });
      // Refresh audit logs
      const logs = await getStudyAuditLogs(study.id);
      setAuditLogs(logs);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setAnalysisMessage({ type: "error", text: err.message || "Failed to trigger analysis." });
      } else {
        setAnalysisMessage({ type: "error", text: "Failed to trigger analysis." });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!study) return;
    setUpdatingStatus(true);
    setStatusMessage(null);

    try {
      const updated = await updateStudyStatus(study.id, selectedStatus);
      setStudy(updated);
      setSelectedStatus(updated.status);
      setStatusMessage({ type: "success", text: "Status updated successfully." });
      const logs = await getStudyAuditLogs(study.id);
      setAuditLogs(logs);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setStatusMessage({ type: "error", text: err.message || "Failed to update status." });
      } else {
        setStatusMessage({ type: "error", text: "Failed to update status." });
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!study) return;
    const confirmed = window.confirm("Are you sure you want to delete this study?");
    if (!confirmed) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteStudy(study.id);
      router.push("/studies");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setDeleteError(err.message || "Failed to delete study.");
      } else {
        setDeleteError("Failed to delete study.");
      }
      setDeleting(false);
    }
  };

  // Find top finding for HUD
  const topFindingEntry = study?.findings 
    ? Object.entries(study.findings).sort((a, b) => b[1] - a[1])[0]
    : undefined;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center space-x-3">
          <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
          <p className="text-slate-400 text-sm font-medium">Loading DICOM study & AI triage metadata...</p>
        </div>
      </div>
    );
  }

  if (error || !study) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 text-center space-y-4">
          <p className="text-rose-400 font-semibold">{error || "Study not found."}</p>
          <Link
            href="/studies"
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Studies</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Navigation & Header Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <Link
              href="/studies"
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold text-white tracking-tight">Study #{study.id}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                    study.priority === "HIGH"
                      ? "bg-rose-950 text-rose-300 border border-rose-800 animate-pulse"
                      : study.priority === "MEDIUM"
                      ? "bg-amber-950 text-amber-300 border border-amber-800"
                      : "bg-emerald-950 text-emerald-300 border border-emerald-800"
                  }`}
                >
                  {study.priority || "PENDING"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    study.status === "ANALYZED"
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      : study.status === "PROCESSING"
                      ? "bg-blue-950 text-blue-400 border border-blue-800 animate-pulse"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {study.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-1 truncate max-w-lg">
                UID: {study.studyUid}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleTriggerAnalysis}
              disabled={analyzing || study.status === "PROCESSING"}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-cyan-900/30 transition-all disabled:opacity-50"
            >
              <Cpu className={`w-4 h-4 ${study.status === "PROCESSING" ? "animate-spin" : ""}`} />
              <span>{study.status === "PROCESSING" ? "Inference In Progress..." : "Run AI Triage (SQS)"}</span>
            </button>
          </div>
        </div>

        {analysisMessage && (
          <div className={`p-3 rounded-lg border text-xs flex items-center space-x-2 ${
            analysisMessage.type === "success" 
              ? "bg-cyan-950/60 border-cyan-800 text-cyan-200" 
              : "bg-rose-950/60 border-rose-800 text-rose-200"
          }`}>
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>{analysisMessage.text}</span>
          </div>
        )}

        {deleteError && (
          <div className="p-3 bg-rose-950 border border-rose-800 text-rose-300 text-xs rounded-md flex items-center space-x-2">
            <AlertCircle className="w-4 h-4" />
            <span>{deleteError}</span>
          </div>
        )}

        {/* Top Grid: Cornerstone Viewer (Left) and AI Predictions (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Interactive Cornerstone.js 2D Viewer (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <CornerstoneViewer
              studyId={study.id}
              studyUid={study.studyUid}
              modality={study.modality}
              bodyPart={study.bodyPart}
              gradcamImage={study.gradcamImage}
              topFinding={topFindingEntry ? `${topFindingEntry[0]} (${(topFindingEntry[1] * 100).toFixed(0)}%)` : undefined}
            />
          </div>

          {/* Right Column: AI Triage Decision & Multi-Label Findings (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* AI Triage Decision Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    DenseNet121 Triage Analysis
                  </h2>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Rule-Based Priority</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">AI Risk Score</span>
                  <p className="text-xl font-bold text-cyan-400 mt-1 font-mono">
                    {study.aiScore !== undefined && study.aiScore !== null ? (study.aiScore * 100).toFixed(1) + "%" : "Pending"}
                  </p>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Confidence</span>
                  <p className="text-xl font-bold text-emerald-400 mt-1 font-mono">
                    {study.aiConfidence !== undefined && study.aiConfidence !== null ? (study.aiConfidence * 100).toFixed(1) + "%" : "Pending"}
                  </p>
                </div>
              </div>

              {/* Multi-label Pathology Findings Breakdown */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">Multi-Label Pathology Probabilities</span>
                  <span className="text-[10px] text-slate-400 font-mono">Pretrained Chest X-Ray</span>
                </div>

                {study.findings && Object.keys(study.findings).length > 0 ? (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {Object.entries(study.findings)
                      .sort((a, b) => b[1] - a[1])
                      .map(([name, prob]) => {
                        const pct = Math.round(prob * 100);
                        const isHigh = prob >= 0.45;
                        const isMedium = prob >= 0.30 && prob < 0.45;
                        return (
                          <div key={name} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className={isHigh ? "text-rose-300 font-bold" : isMedium ? "text-amber-300 font-semibold" : "text-slate-300"}>
                                {name}
                              </span>
                              <span className="font-mono text-slate-400 font-medium">{pct}%</span>
                            </div>
                            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isHigh ? "bg-rose-500" : isMedium ? "bg-amber-500" : "bg-cyan-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 text-center text-xs text-slate-400">
                    No findings yet. Click &quot;Run AI Triage (SQS)&quot; to trigger DenseNet121 inference.
                  </div>
                )}
              </div>

              <div className="pt-1 text-[11px] text-slate-400 border-t border-slate-800 flex items-center justify-between">
                <span>Deterministic Triage Rule Layer</span>
                <span className="text-cyan-400 font-semibold">Active</span>
              </div>
            </div>

            {/* Actions & Status Management Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider border-b border-slate-800 pb-2.5">
                Study Management
              </h2>

              <div className="space-y-2 text-xs">
                <label className="block text-slate-300 font-semibold">Update Study Status</label>
                <div className="flex space-x-2">
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="UPLOADED">UPLOADED</option>
                    <option value="PROCESSING">PROCESSING</option>
                    <option value="ANALYZED">ANALYZED</option>
                    <option value="FAILED">FAILED</option>
                  </select>

                  <button
                    onClick={handleStatusUpdate}
                    disabled={updatingStatus}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 rounded-md font-semibold transition-colors disabled:opacity-50"
                  >
                    {updatingStatus ? "Saving..." : "Update"}
                  </button>
                </div>

                {statusMessage && (
                  <div className="p-2 rounded text-[11px] flex items-center space-x-1.5 bg-emerald-950 text-emerald-300 border border-emerald-800">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{statusMessage.text}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-between items-center text-xs">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold text-[11px] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deleting ? "Deleting..." : "Delete Study"}</span>
                </button>
              </div>

            </div>

          </div>

        </div>

        {/* Bottom Section: Audit Log Trail (Tracking Views & Writes) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <History className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Study Audit Trail (Views &amp; Modifications)
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {auditLogs.length} logged events
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-4">Event ID</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Resource Type</th>
                  <th className="py-2.5 px-4">IP Address</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-400">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-2 px-4 text-slate-400">#{log.id}</td>
                      <td className="py-2 px-4">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          log.action.includes("VIEW") 
                            ? "bg-blue-950 text-blue-300 border border-blue-800" 
                            : log.action.includes("COMPLETE")
                            ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                            : "bg-slate-800 text-slate-300"
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-slate-300">{log.resourceType || "STUDY"}</td>
                      <td className="py-2 px-4 text-slate-400">{log.ipAddress || "127.0.0.1"}</td>
                      <td className="py-2 px-4 text-slate-400">
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : "N/A"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}
