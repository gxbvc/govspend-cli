import {
  getApiBase,
  getStoredToken,
  storeToken,
  getCredentials,
} from "./config.js";

interface ApiResponse {
  ok: boolean;
  data?: any;
  error?: string;
  code?: string;
}

function ok(data: any): ApiResponse {
  return { ok: true, data };
}

function err(message: string, code?: string): ApiResponse {
  return { ok: false, error: message, code };
}

async function request(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const base = getApiBase();
  const url = path.startsWith("http") ? path : `${base}${path}`;

  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  return fetch(url, { ...options, headers });
}

export async function login(
  email?: string,
  password?: string
): Promise<ApiResponse> {
  const creds = getCredentials();
  email = email || creds.email;
  password = password || creds.password;

  if (!email || !password) {
    return err(
      "Email and password required. Set GOVSPEND_EMAIL/GOVSPEND_PASSWORD in .env or pass as arguments.",
      "MISSING_CREDENTIALS"
    );
  }

  const base = getApiBase();
  const res = await fetch(`${base}/authentication`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ strategy: "local", email, password }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(
      body.message || `Authentication failed (${res.status})`,
      "AUTH_FAILED"
    );
  }

  const body = await res.json();
  storeToken(body.accessToken);

  return ok({
    email: body.user?.email,
    userId: body.user?._id,
    organization: body.user?.organization,
    role: body.user?.role,
    permissions: body.user?.permissions,
    subscriptionType: body.user?.subscriptionType,
  });
}

export async function refreshToken(): Promise<ApiResponse> {
  const token = getStoredToken();
  if (!token) {
    return err("No stored token. Run `govspend-cli login` first.", "NO_TOKEN");
  }

  const base = getApiBase();
  const res = await fetch(`${base}/authentication`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ strategy: "jwt", accessToken: token }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(
      body.message || `Token refresh failed (${res.status})`,
      "REFRESH_FAILED"
    );
  }

  const body = await res.json();
  storeToken(body.accessToken);

  return ok({
    email: body.user?.email,
    userId: body.user?._id,
    organization: body.user?.organization,
    role: body.user?.role,
    permissions: body.user?.permissions,
  });
}

export async function setToken(jwt: string): Promise<ApiResponse> {
  storeToken(jwt);
  // Verify it works by refreshing
  return refreshToken();
}

export async function whoami(): Promise<ApiResponse> {
  // Try refresh to validate token
  const refreshResult = await refreshToken();
  if (!refreshResult.ok) return refreshResult;
  return refreshResult;
}

export async function listSavedSearches(
  limit = 50,
  skip = 0
): Promise<ApiResponse> {
  const res = await request(
    `/savedSearch?$limit=${limit}&$skip=${skip}&$sort[updatedAt]=-1`
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  return ok(await res.json());
}

export async function getSavedSearch(id: string): Promise<ApiResponse> {
  const res = await request(`/savedSearch/${id}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  return ok(await res.json());
}

export async function listExports(
  limit = 50,
  skip = 0
): Promise<ApiResponse> {
  const res = await request(
    `/export?$limit=${limit}&$skip=${skip}&$sort[createdAt]=-1`
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  return ok(await res.json());
}

export async function createExport(
  savedSearchId: string,
  type: string,
  formatType = "CSV"
): Promise<ApiResponse> {
  const res = await request("/export", {
    method: "POST",
    body: JSON.stringify({
      savedSearch: savedSearchId,
      type,
      formatType,
      useSavedSearchIncludes: false,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Export creation failed (${res.status})`);
  }
  return ok(await res.json());
}

export async function getExport(id: string): Promise<ApiResponse> {
  const res = await request(`/export/${id}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  return ok(await res.json());
}

export async function getExportDownloadUrl(id: string): Promise<ApiResponse> {
  const res = await request(`/exportFile?id=${id}&type=output`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  const text = await res.text();
  // Response is a quoted URL string
  const url = text.replace(/^"|"$/g, "");
  return ok({ url });
}

export async function downloadExport(
  id: string,
  outputPath?: string
): Promise<ApiResponse> {
  const urlResult = await getExportDownloadUrl(id);
  if (!urlResult.ok) return urlResult;

  const url = urlResult.data.url;
  const res = await fetch(url);
  if (!res.ok) {
    return err(`Download failed (${res.status})`);
  }

  if (outputPath) {
    const { writeFileSync } = await import("fs");
    const buffer = Buffer.from(await res.arrayBuffer());
    writeFileSync(outputPath, buffer);
    return ok({ path: outputPath, size: buffer.length });
  } else {
    const text = await res.text();
    return ok({ content: text });
  }
}

export async function listCredits(
  organizationId?: string,
  limit = 20
): Promise<ApiResponse> {
  let url = `/exportCredit?$limit=${limit}&$sort[createdAt]=-1`;
  if (organizationId) {
    url += `&organization=${organizationId}`;
  }
  const res = await request(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  return ok(await res.json());
}

export async function listUsers(limit = 50): Promise<ApiResponse> {
  const res = await request(`/user?$limit=${limit}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    return err(body.message || `Request failed (${res.status})`);
  }
  return ok(await res.json());
}
