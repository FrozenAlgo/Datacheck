import { getToken, clearToken, saveToken } from "./auth";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export function getApiUrl() {
  return API_URL;
}
function authHeaders() {
  const token = getToken();

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
}

async function parseResponse(response, fallbackMessage) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(fallbackMessage);
  }

  if (response.status === 401 && typeof window !== "undefined") {
    clearToken();
    window.location.replace("/login");
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok) {
    throw new Error(data.detail || fallbackMessage);
  }

  return data;
}

export async function analyzeFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });

  return parseResponse(response, "Analysis failed.");
}

export async function fetchDatasets() {
  const response = await fetch(`${API_URL}/datasets`, {
    headers: authHeaders(),
    cache: "no-store",
  });

  return parseResponse(response, "Could not load datasets.");
}

export async function fetchDatasetReport(datasetId) {
  const response = await fetch(`${API_URL}/datasets/${datasetId}/report`, {
    headers: authHeaders(),
    cache: "no-store",
  });

  return parseResponse(response, "Could not load the analysis report.");
}


export async function downloadOriginalDataset(datasetId) {
  const response = await fetch(
    `${API_URL}/datasets/${datasetId}/download`,
    {
      headers: authHeaders(),
    }
  );

  if (!response.ok) {
    let detail = "Could not download original dataset.";

    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // Ignore invalid JSON responses.
    }

    throw new Error(detail);
  }

  return response.blob();
}


export async function deleteDataset(datasetId) {
  const response = await fetch(`${API_URL}/datasets/${datasetId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  return parseResponse(response, "Could not delete dataset.");
}

export async function previewCleaning(file, options) {
  const formData = buildCleaningFormData(file, options);

  const response = await fetch(`${API_URL}/clean/preview`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });

  return parseResponse(response, "Cleaning preview failed.");
}

export async function downloadCleanedFile(file, options, datasetId) {
  const formData = buildCleaningFormData(file, options);

  formData.append("dataset_id", String(datasetId));

  const response = await fetch(`${API_URL}/clean/download`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });

  if (!response.ok) {
    let detail = "Download failed.";

    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      /* Ignore invalid JSON responses. */
    }

    throw new Error(detail);
  }

  return response.blob();
}

function buildSavedCleaningFormData(options = {}) {
  const formData = new FormData();

  formData.append(
    "remove_duplicates",
    String(options.removeDuplicates ?? true)
  );
  formData.append("missing_strategy", options.missingStrategy ?? "none");
  formData.append("constant_value", options.constantValue ?? "Unknown");
  formData.append(
    "trim_whitespace",
    String(options.trimWhitespace ?? false)
  );
  formData.append(
    "drop_columns",
    JSON.stringify(options.dropColumns ?? [])
  );

  return formData;
}

export async function previewSavedDataset(datasetId, options) {
  const formData = buildSavedCleaningFormData(options);

  const response = await fetch(
    `${API_URL}/datasets/${datasetId}/clean/preview`,
    {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    }
  );

  return parseResponse(response, "Cleaning preview failed.");
}

export async function downloadCleanedSavedDataset(datasetId, options) {
  const formData = buildSavedCleaningFormData(options);

  const response = await fetch(
    `${API_URL}/datasets/${datasetId}/clean/download`,
    {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    }
  );

  if (!response.ok) {
    let detail = "Could not download cleaned dataset.";

    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // Ignore invalid JSON responses.
    }

    throw new Error(detail);
  }

  return response.blob();
}

function buildCleaningFormData(file, options = {}) {
  const formData = new FormData();

  formData.append("file", file);
  formData.append(
    "remove_duplicates",
    String(options.removeDuplicates ?? true)
  );
  formData.append("missing_strategy", options.missingStrategy ?? "none");
  formData.append("constant_value", options.constantValue ?? "Unknown");
  formData.append(
    "trim_whitespace",
    String(options.trimWhitespace ?? false)
  );
  formData.append(
    "drop_columns",
    JSON.stringify(options.dropColumns ?? [])
  );

  return formData;
}

export function formatError(err) {
  if (!err) return "Something went wrong.";

  if (err.message === "Failed to fetch") {
    return "Cannot connect to DataCheck backend. Make sure FastAPI is running on port 8000.";
  }

  return err.message || String(err);
}

export async function fetchDashboardStats() {
  const response = await fetch(`${API_URL}/dashboard/stats`, {
    headers: authHeaders(),
    cache: "no-store",
  });

  return parseResponse(response, "Could not load dashboard statistics.");
}


export async function fetchReports() {
  const response = await fetch(`${API_URL}/reports`, {
    headers: authHeaders(),
    cache: "no-store",
  });

  return parseResponse(response, "Could not load reports.");
}


export async function downloadReportPdf(reportId) {
  const response = await fetch(
    `${API_URL}/reports/${reportId}/download`,
    {
      headers: authHeaders(),
    }
  );

  if (!response.ok) {
    let detail = "Could not download PDF report.";

    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // Ignore invalid JSON responses.
    }

    throw new Error(detail);
  }

  return response.blob();
}


export async function fetchUsage() {
  const response = await fetch(`${API_URL}/usage`, {
    headers: authHeaders(),
    cache: "no-store",
  });

  return parseResponse(response, "Could not load account usage.");
}



export async function changePassword(currentPassword, newPassword) {
  const response = await fetch(`${API_URL}/auth/change-password`, {
    method: "POST",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });

  const data = await parseResponse(
    response,
    "Could not update password."
  );

  if (data.access_token) {
    saveToken(data.access_token);
  }

  return data;
}


export async function updateProfile(fullName) {
  const response = await fetch(`${API_URL}/auth/profile`, {
    method: "PATCH",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      full_name: fullName,
    }),
  });

  return parseResponse(response, "Could not update your profile.");
}

export async function reanalyzeSavedDataset(datasetId) {
  const response = await fetch(
    `${API_URL}/datasets/${datasetId}/analyze`,
    {
      method: "POST",
      headers: authHeaders(),
    }
  );

  return parseResponse(
    response,
    "Could not re-analyze saved dataset."
  );
}



export async function fetchCleaningHistory(datasetId) {
  const response = await fetch(
    `${API_URL}/datasets/${datasetId}/cleaning-history`,
    {
      headers: authHeaders(),
      cache: "no-store",
    }
  );

  return parseResponse(response, "Could not load cleaning history.");
}

export async function downloadCleaningJob(jobId) {
  const response = await fetch(
    `${API_URL}/cleaning-jobs/${jobId}/download`,
    {
      headers: authHeaders(),
    }
  );

  if (!response.ok) {
    let detail = "Could not download cleaned file.";

    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // Ignore invalid JSON responses.
    }

    throw new Error(detail);
  }

  return response.blob();
}
