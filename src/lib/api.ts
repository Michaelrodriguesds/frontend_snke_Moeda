/**
 * Cliente HTTP central do app.
 * REGRA: nenhum outro arquivo do frontend deve montar URL absoluta ou usar fetch direto.
 * Tudo passa por aqui, sempre com caminhos relativos começando em /api/...
 */

/**
 * Endereço do backend em produção (ex.: https://meu-backend.onrender.com), definido na
 * variável VITE_API_URL na hora do build (Netlify/Vercel). Vazio = mesmo domínio
 * (desenvolvimento com proxy do Vite, ou Docker com nginx). Nunca fica escrito no código.
 */
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").trim().replace(/\/+$/, "");

const PLAYER_TOKEN_KEY = "snakebet_player_token";
const ADMIN_TOKEN_KEY = "snakebet_admin_token";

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

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // corpo não era JSON, mantém statusText
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { headers: buildHeaders() });
  return handle<T>(res);
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return handle<T>(res);
}

export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return handle<T>(res);
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return handle<T>(res);
}

export async function apiDelete<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  return handle<T>(res);
}

/**
 * WebSocket do tempo real. Com VITE_API_URL vai direto para o backend (o Netlify/Vercel
 * não repassam WebSocket); sem ela usa o mesmo domínio da página.
 */
export function abrirWebSocket(path: string): WebSocket {
  if (API_BASE) {
    return new WebSocket(`${API_BASE.replace(/^http/, "ws")}${path}`);
  }
  const protocolo = window.location.protocol === "https:" ? "wss:" : "ws:";
  return new WebSocket(`${protocolo}//${window.location.host}${path}`);
}
