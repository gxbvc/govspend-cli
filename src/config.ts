import { config } from "dotenv";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { homedir } from "os";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, "..", ".env") });

const TOKEN_FILE = join(homedir(), ".govspend-token");
const API_BASE = "https://api.govspend.com";

export function getApiBase(): string {
  return API_BASE;
}

export function getCredentials(): {
  email: string | undefined;
  password: string | undefined;
} {
  return {
    email: process.env.GOVSPEND_EMAIL,
    password: process.env.GOVSPEND_PASSWORD,
  };
}

export function getStoredToken(): string | null {
  try {
    if (existsSync(TOKEN_FILE)) {
      const data = JSON.parse(readFileSync(TOKEN_FILE, "utf-8"));
      return data.accessToken || null;
    }
  } catch {
    // ignore
  }
  return null;
}

export function storeToken(accessToken: string): void {
  const dir = dirname(TOKEN_FILE);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(TOKEN_FILE, JSON.stringify({ accessToken }), { mode: 0o600 });
}

export function clearToken(): void {
  try {
    if (existsSync(TOKEN_FILE)) {
      writeFileSync(TOKEN_FILE, "{}");
    }
  } catch {
    // ignore
  }
}
