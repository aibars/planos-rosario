import type { Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Sirve localmente las funciones de `api/*.ts` (firma de Vercel Functions:
 * `export async function GET(req: Request): Promise<Response>`) como middleware
 * del dev server de Vite. En Vercel, las mismas funciones corren sin cambios.
 */

export function toWebRequest(req: IncomingMessage): Request {
  const url = new URL(req.url ?? "/", "http://localhost");
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  }
  if (!headers.has("x-forwarded-for") && req.socket?.remoteAddress) {
    headers.set("x-forwarded-for", req.socket.remoteAddress);
  }
  const method = (req.method ?? "GET").toUpperCase();
  const init: RequestInit & { duplex?: "half" } = { method, headers };
  if (method !== "GET" && method !== "HEAD") {
    init.body = Readable.toWeb(req) as unknown as ReadableStream;
    init.duplex = "half";
  }
  return new Request(url, init);
}

export async function sendWebResponse(res: ServerResponse, r: Response): Promise<void> {
  res.statusCode = r.status;
  r.headers.forEach((v, k) => res.setHeader(k, v));
  if (!r.body) {
    res.end();
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const body = Readable.fromWeb(r.body as unknown as import("node:stream/web").ReadableStream);
    body.on("error", reject);
    res.on("finish", () => resolve());
    res.on("error", reject);
    body.pipe(res);
  });
}

function jsonError(res: ServerResponse, status: number, error: string) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ error }));
}

export function apiPlugin(): Plugin {
  return {
    name: "planos-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
        const m = /^\/api\/([a-z]+)\/?$/.exec(pathname);
        if (!m) return next();
        const file = path.join(server.config.root, "api", `${m[1]}.ts`);
        if (!existsSync(file)) return jsonError(res, 404, "No encontrado");
        try {
          const mod = await server.ssrLoadModule(file);
          const handler = mod[(req.method ?? "GET").toUpperCase()];
          if (typeof handler !== "function") return jsonError(res, 405, "Método no permitido");
          const response: Response = await handler(toWebRequest(req));
          await sendWebResponse(res, response);
        } catch (e) {
          server.config.logger.error(String(e instanceof Error ? e.stack : e));
          if (!res.headersSent) jsonError(res, 500, "Error interno");
          else res.end();
        }
      });
    },
  };
}
