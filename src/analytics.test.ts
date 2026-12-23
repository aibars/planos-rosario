const ph = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn() }));
vi.mock("posthog-js", () => ({ default: ph }));

beforeEach(() => {
  vi.resetModules();
  ph.init.mockClear();
  ph.capture.mockClear();
});

it("sin key no inicializa ni manda eventos", async () => {
  const { iniciarAnalytics, track } = await import("./analytics");
  iniciarAnalytics("");
  track("direccion_elegida", {});
  await vi.dynamicImportSettled();
  expect(ph.init).not.toHaveBeenCalled();
  expect(ph.capture).not.toHaveBeenCalled();
});

it("manda los eventos que llegaron mientras cargaba posthog-js", async () => {
  const { iniciarAnalytics, track } = await import("./analytics");
  iniciarAnalytics("phc_test");
  track("plano_visto", { numero: 12, anio: "1953" });
  await vi.dynamicImportSettled();
  expect(ph.init).toHaveBeenCalledWith("phc_test", expect.objectContaining({ api_host: "/ingest", autocapture: false }));
  expect(ph.capture).toHaveBeenCalledWith("plano_visto", { numero: 12, anio: "1953" });

  track("plano_descargado", { numero: 12, anio: "1953" });
  expect(ph.capture).toHaveBeenCalledTimes(2);
});
