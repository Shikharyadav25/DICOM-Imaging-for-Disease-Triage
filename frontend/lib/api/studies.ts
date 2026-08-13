export interface Study {
  id: number;
  studyUid: string;
  modality: string;
  bodyPart?: string;
  status: string;
  priority?: string;
  aiScore?: number;
  aiConfidence?: number;
  createdAt?: string;
}

export interface CreateStudyData {
  studyUid: string;
  modality: string;
  bodyPart?: string;
}

const BASE_URL = "/api/studies";

export async function getStudies(): Promise<Study[]> {
  const res = await fetch(BASE_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Unable to load studies. Please try again.");
  }
  return res.json();
}

export async function getStudy(id: string | number): Promise<Study> {
  const res = await fetch(`${BASE_URL}/${id}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Unable to load study details.");
  }
  return res.json();
}

export async function createStudy(data: CreateStudyData): Promise<Study> {
  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to create study.");
  }
  return res.json();
}

export async function analyzeStudy(id: string | number): Promise<Study> {
  const res = await fetch(`${BASE_URL}/${id}/analyze`, {
    method: "POST",
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to analyze study.");
  }
  return res.json();
}

export async function updateStudyStatus(id: string | number, status: string): Promise<Study> {
  const res = await fetch(`${BASE_URL}/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to update study status.");
  }
  return res.json();
}

export async function deleteStudy(id: string | number): Promise<void> {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to delete study.");
  }
}
