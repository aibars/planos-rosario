import { Readable, Writable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { toWebRequest, sendWebResponse } from "./apiPlugin";

function fakeReq(url: string, method = "GET"): IncomingMessage {
  const r = Readable.from([]) as unknown as IncomingMessage;
  Object.assign(r, {
    url,
    method,
    headers: { host: "localhost:5173", accept: "application/json" },
    socket: { remoteAddress: "127.0.0.1" },
  });
  return r;
}

function fakeRes() {
  const chunks: Buffer[] = [];
  const headers: Record<string, string> = {};
  const w = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.from(chunk));
      cb();
    },
  }) as unknown as ServerResponse & { body: () => string; headers: Record<string, string> };
  Object.assign(w, {
    statusCode: 200,
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = v;
    },
    body: () => Buffer.concat(chunks).toString("utf8"),
    headers,
  });
  return w;
}

describe("toWebRequest", () => {
  it("convierte url, método y query", () => {
    const r = toWebRequest(fakeReq("/api/planos?s=8&m=186"));
    expect(new URL(r.url).searchParams.get("s")).toBe("8");
    expect(new URL(r.url).pathname).toBe("/api/planos");
    expect(r.method).toBe("GET");
  });

  it("agrega x-forwarded-for con la IP del socket", () => {
    const r = toWebRequest(fakeReq("/api/health"));
    expect(r.headers.get("x-forwarded-for")).toBe("127.0.0.1");
  });
});

describe("sendWebResponse", () => {
  it("escribe status, headers y body", async () => {
    const res = fakeRes();
    await sendWebResponse(res, new Response("hola", { status: 201, headers: { "x-a": "1" } }));
    expect(res.statusCode).toBe(201);
    expect(res.headers["x-a"]).toBe("1");
    expect(res.body()).toBe("hola");
  });
});
