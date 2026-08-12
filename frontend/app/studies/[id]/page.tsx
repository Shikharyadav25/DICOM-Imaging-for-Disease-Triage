"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import { getStudy, updateStudyStatus, deleteStudy, Study } from "../../../lib/api/studies";
import { ArrowLeft, Trash2, CheckCircle, AlertCircle } from "lucide-react";

export default function StudyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const idStr = resolvedParams.id;
  const router = useRouter();

  const [study, setStudy] = useState<Study | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status update state
  const [selectedStatus, setSelectedStatus] = useState("UPLOADED");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Delete state
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchStudyDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStudy(idStr);
      setStudy(data);
      setSelectedStatus(data.status || "UPLOADED");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || "Unable to load study details.");
      } else {
        setError("Unable to load study details.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudyDetail();
  }, [idStr]);

  const handleStatusUpdate = async () => {
    if (!study) return;
    setUpdatingStatus(true);
    setStatusMessage(null);

    try {
      const updated = await updateStudyStatus(study.id, selectedStatus);
      setStudy(updated);
      setSelectedStatus(updated.status);
      setStatusMessage({ type: "success", text: "Status updated successfully." });
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setStatusMessage({ type: "error", text: err.message || "Failed to update study status." });
      } else {
        setStatusMessage({ type: "error", text: "Failed to update study status." });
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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-400 text-sm">Loading study details...</p>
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

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center space-x-3">
          <Link
            href="/studies"
            className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Study #{study.id}</h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">UID: {study.studyUid}</p>
          </div>
        </div>

        {deleteError && (
          <div className="p-3 bg-rose-950 border border-rose-800 text-rose-300 text-xs rounded-md flex items-center space-x-2">
            <AlertCircle className="w-4 h-4" />
            <span>{deleteError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Study Information Card */}
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider border-b border-slate-800 pb-2.5">
              Study Information
            </h2>

            <div className="divide-y divide-slate-800/60 text-xs">
              <div className="flex justify-between py-2.5">
                <span className="text-slate-400 font-medium">Internal ID</span>
                <span className="font-mono text-slate-200 font-semibold">{study.id}</span>
              </div>

              <div className="flex justify-between py-2.5">
                <span className="text-slate-400 font-medium">Study UID</span>
                <span className="font-mono text-slate-200 font-semibold truncate max-w-[280px]" title={study.studyUid}>
                  {study.studyUid}
                </span>
              </div>

              <div className="flex justify-between py-2.5">
                <span className="text-slate-400 font-medium">Modality</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-400 border border-slate-700 font-semibold">
                  {study.modality}
                </span>
              </div>

              <div className="flex justify-between py-2.5">
                <span className="text-slate-400 font-medium">Body Part</span>
                <span className="text-slate-200 font-medium">{study.bodyPart || "General"}</span>
              </div>

              <div className="flex justify-between py-2.5">
                <span className="text-slate-400 font-medium">Status</span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    study.status === "ANALYZED"
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      : study.status === "PROCESSING"
                      ? "bg-blue-950 text-blue-400 border border-blue-800"
                      : study.status === "FAILED"
                      ? "bg-rose-950 text-rose-400 border border-rose-800"
                      : "bg-slate-800 text-slate-300 border border-slate-700"
                  }`}
                >
                  {study.status}
                </span>
              </div>

              <div className="flex justify-between py-2.5">
                <span className="text-slate-400 font-medium">Created At</span>
                <span className="text-slate-300 font-mono">
                  {study.createdAt ? new Date(study.createdAt).toLocaleString() : "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Actions Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-5">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider border-b border-slate-800 pb-2.5">
              Actions
            </h2>

            {/* Status Update Control */}
            <div className="space-y-2 text-xs">
              <label className="block text-slate-300 font-semibold">Update Processing Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="UPLOADED">UPLOADED</option>
                <option value="PROCESSING">PROCESSING</option>
                <option value="ANALYZED">ANALYZED</option>
                <option value="FAILED">FAILED</option>
              </select>

              <button
                onClick={handleStatusUpdate}
                disabled={updatingStatus}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 rounded-md font-semibold transition-colors disabled:opacity-50"
              >
                {updatingStatus ? "Updating..." : "Update Status"}
              </button>

              {statusMessage && (
                <div
                  className={`p-2 rounded text-[11px] flex items-center space-x-1.5 ${
                    statusMessage.type === "success"
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                      : "bg-rose-950 text-rose-300 border border-rose-800"
                  }`}
                >
                  {statusMessage.type === "success" ? (
                    <CheckCircle className="w-3.5 h-3.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}
            </div>

            <hr className="border-slate-800" />

            {/* Delete Study Action */}
            <div className="space-y-2 text-xs">
              <label className="block text-slate-400 font-medium">Delete DICOM Study</label>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="w-full flex items-center justify-center space-x-1.5 py-2 bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 rounded-md font-semibold transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? "Deleting..." : "Delete Study"}</span>
              </button>
            </div>

          </div>

        </div>

      </main>
    </div>
  );
}
