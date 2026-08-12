"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";
import { getStudies, createStudy, Study } from "../../lib/api/studies";
import { Plus, Search, Filter, RefreshCw, X, ChevronRight } from "lucide-react";

export default function StudiesPage() {
  const [studies, setStudies] = useState<Study[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalityFilter, setModalityFilter] = useState("ALL");

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newStudyUid, setNewStudyUid] = useState("");
  const [newModality, setNewModality] = useState("CT");
  const [newBodyPart, setNewBodyPart] = useState("Chest");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchStudiesList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStudies();
      setStudies(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message || "Unable to load studies. Please try again.");
      } else {
        setError("Unable to load studies. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudiesList();
  }, []);

  const generateUid = () => {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    setNewStudyUid(`1.2.840.113619.2.55.3.${randomSuffix}`);
  };

  const handleCreateStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudyUid.trim() || !newModality.trim()) {
      setModalError("Study UID and Modality are required.");
      return;
    }

    setSubmitting(true);
    setModalError("");

    try {
      await createStudy({
        studyUid: newStudyUid.trim(),
        modality: newModality.trim(),
        bodyPart: newBodyPart.trim() || undefined,
      });

      setIsModalOpen(false);
      setNewStudyUid("");
      setNewBodyPart("Chest");
      fetchStudiesList();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setModalError(err.message || "Failed to create study.");
      } else {
        setModalError("Failed to create study.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Summary counts calculated directly from API data
  const totalCount = studies.length;
  const uploadedCount = studies.filter((s) => s.status === "UPLOADED").length;
  const processingCount = studies.filter((s) => s.status === "PROCESSING").length;
  const analyzedCount = studies.filter((s) => s.status === "ANALYZED").length;
  const failedCount = studies.filter((s) => s.status === "FAILED").length;

  const filteredStudies = studies.filter((study) => {
    const matchesSearch =
      study.studyUid.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (study.bodyPart && study.bodyPart.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesModality = modalityFilter === "ALL" || study.modality === modalityFilter;

    return matchesSearch && matchesModality;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Imaging Studies</h1>
            <p className="text-sm text-slate-400 mt-1">Manage DICOM study metadata</p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={fetchStudiesList}
              disabled={loading}
              className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 text-xs font-medium transition-colors"
              title="Refresh Studies"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-cyan-400" : ""}`} />
            </button>

            <button
              onClick={() => {
                generateUid();
                setModalError("");
                setIsModalOpen(true);
              }}
              className="flex items-center space-x-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Study</span>
            </button>
          </div>
        </div>

        {/* Real Summary Information Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Total Studies</span>
            <p className="text-xl font-bold text-white mt-1">{totalCount}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Uploaded</span>
            <p className="text-xl font-bold text-slate-300 mt-1">{uploadedCount}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Processing</span>
            <p className="text-xl font-bold text-blue-400 mt-1">{processingCount}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Analyzed</span>
            <p className="text-xl font-bold text-emerald-400 mt-1">{analyzedCount}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Failed</span>
            <p className="text-xl font-bold text-rose-400 mt-1">{failedCount}</p>
          </div>
        </div>

        {/* Toolbar: Search and Filter */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Study UID or Body Part..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center space-x-2 w-full md:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400 font-medium">Modality:</span>
            <select
              value={modalityFilter}
              onChange={(e) => setModalityFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">All Modalities</option>
              <option value="CT">CT</option>
              <option value="MRI">MRI</option>
              <option value="X-RAY">X-RAY</option>
              <option value="US">Ultrasound (US)</option>
              <option value="PET">PET</option>
            </select>
          </div>
        </div>

        {/* Main Study Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Study UID</th>
                  <th className="py-3 px-4">Modality</th>
                  <th className="py-3 px-4">Body Part</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created At</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Loading studies...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-rose-400 font-medium">
                      {error}
                    </td>
                  </tr>
                ) : filteredStudies.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No studies found.
                    </td>
                  </tr>
                ) : (
                  filteredStudies.map((study) => (
                    <tr key={study.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-400">{study.id}</td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-200 max-w-[220px] truncate" title={study.studyUid}>
                        {study.studyUid}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-400 border border-slate-700 font-semibold">
                          {study.modality}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{study.bodyPart || "General"}</td>
                      <td className="py-3 px-4">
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
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-mono">
                        {study.createdAt ? new Date(study.createdAt).toLocaleString() : "N/A"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/studies/${study.id}`}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-medium transition-colors"
                        >
                          <span>Inspect</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>

      {/* Modal: Create DICOM Study */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg max-w-md w-full p-5 space-y-4 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white">Create DICOM Study</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 bg-rose-950 border border-rose-800 text-rose-300 text-xs rounded-md">
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateStudy} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Study UID
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    required
                    value={newStudyUid}
                    onChange={(e) => setNewStudyUid(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                    placeholder="1.2.840.113619..."
                  />
                  <button
                    type="button"
                    onClick={generateUid}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md font-medium"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Modality
                </label>
                <select
                  value={newModality}
                  onChange={(e) => setNewModality(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="CT">CT</option>
                  <option value="MRI">MRI</option>
                  <option value="X-RAY">X-RAY</option>
                  <option value="US">Ultrasound (US)</option>
                  <option value="PET">PET</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Body Part
                </label>
                <input
                  type="text"
                  value={newBodyPart}
                  onChange={(e) => setNewBodyPart(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-cyan-500"
                  placeholder="Chest, Head, Abdomen..."
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded-md text-slate-300 bg-slate-800 hover:bg-slate-700 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold disabled:opacity-50"
                >
                  {submitting ? "Creating..." : "Create Study"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
