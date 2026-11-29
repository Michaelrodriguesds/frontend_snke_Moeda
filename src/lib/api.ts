
/**
 * Cliente HTTP central do app.
 * Todas as chamadas da API passam por aqui.
 */

const PLAYER_TOKEN_KEY = "snakebet_player_token";
const ADMIN_TOKEN_KEY = "snakebet_admin_token";

// Endereço do backend: configurado no Netlify ou vazio no desenvolvimento local.
const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function getPlayerToken(): string | null {
  return localStorage.getItem(PLAYER_TOKEN_KEY);
}

export function setPlayerToken(token: string) {
  localStorage.setItem(PLAYER_TOKEN_KEY, token);
}

export function clearPlayerToken() {
  localStorage.removeItem(PLAYER_TOKEN_KEY);
}

export function getAdminToken(): string | null {
  return sessionStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string) {
  sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminToken() {
  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function buildHeaders(extra?: HeadersInit): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const playerToken = getPlayerToken();
  if (playerToken) headers["x-player-token"] = playerToken;

  const adminToken = getAdminToken();
  if (adminToken) headers["x-admin-token"] = adminToken;

  return { ...headers, ...(extra as Record<string, string>) };
}

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;

    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // Resposta não era JSON.
    }

    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;

  return (await res.json()) as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(apiUrl(path), {
    headers: buildHeaders(),
  });

  return handle<T>(res);
}

export async function apiPost<T>(
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method: "POST",
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handle<T>(res);
}

export async function apiPut<T>(
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method: "PUT",
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handle<T>(res);
}

export async function apiPatch<T>(
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method: "PATCH",
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handle<T>(res);
}

export async function apiDelete<T>(path: string): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method: "DELETE",
    headers: buildHeaders(),
  });

  return handle<T>(res);
}

/**
 * WebSocket do tempo real.
 * Usa o mesmo backend configurado para a API.
 */
export function abrirWebSocket(path: string): WebSocket {
  const base = API_BASE_URL || window.location.origin;
  const url = new URL(path, base);

  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

  return new WebSocket(url.toString());
}
