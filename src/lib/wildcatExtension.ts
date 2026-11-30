"use client";

const EXTENSION_BRIDGE_CHANNEL = "wildcat-extension-bridge";
const EXTENSION_REQUEST_EVENT = "wildcat-extension-request";
const EXTENSION_RESPONSE_EVENT = "wildcat-extension-response";
const DEFAULT_TIMEOUT_MS = 25000;

let requestCounter = 0;

export function isWildcatExtensionActive(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(document.documentElement?.dataset?.wildcatExtension);
}

interface BridgeResponsePayload<T> {
  ok?: boolean;
  result?: T;
  error?: string;
  isTimeout?: boolean;
}

function sendExtensionMessage<T = unknown>(
  action: "LOGIN" | "REQUEST",
  payload: Record<string, unknown>,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser window is unavailable."));
  }

  const id = `wc-${Date.now()}-${++requestCounter}-${Math.random().toString(36).slice(2, 8)}`;

  return new Promise<T>((resolve, reject) => {
    let settled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener("message", onMessage);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== window) return;
      if (event.origin !== window.location.origin) return;
      const msg = event.data;
      if (
        !msg ||
        msg.channel !== EXTENSION_BRIDGE_CHANNEL ||
        msg.type !== EXTENSION_RESPONSE_EVENT ||
        msg.id !== id
      ) {
        return;
      }
      if (settled) return;
      settled = true;
      cleanup();

      const res = msg.response as BridgeResponsePayload<T> | undefined;
      if (!res || !res.ok) {
        const err = new Error(
          res?.error || "Network error. Please check your connection."
        );
        if (res?.isTimeout) err.name = "AbortError";
        reject(err);
        return;
      }
      resolve(res.result as T);
    };

    window.addEventListener("message", onMessage);

    timerId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      const err = new Error("Request timed out. Please try again.");
      err.name = "AbortError";
      reject(err);
    }, timeoutMs + 2500);

    window.postMessage(
      {
        channel: EXTENSION_BRIDGE_CHANNEL,
        type: EXTENSION_REQUEST_EVENT,
        id,
        action,
        payload,
      },
      window.location.origin
    );
  });
}

export interface ExtensionApiResult<T = Record<string, unknown>> {
  status: number;
  data?: T;
}

export function extensionLogin(userId: string, password: string) {
  return sendExtensionMessage<
    ExtensionApiResult<{
      token?: string;
      sid?: string;
      userInfo?: {
        fullName?: string;
        idBranch?: number;
        idDepartment?: number;
        studentId?: number;
      };
      message?: string;
    }>
  >("LOGIN", { userId, password, timeoutMs: DEFAULT_TIMEOUT_MS });
}

export function extensionRequest<T = Record<string, unknown>>(
  method: "GET" | "POST",
  baseUrl: "app" | "student",
  endpoint: string,
  plainData: Record<string, unknown> | null = null,
  token: string | null = null
) {
  return sendExtensionMessage<ExtensionApiResult<T>>("REQUEST", {
    method,
    baseUrl,
    endpoint,
    data: plainData,
    token,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  });
}
