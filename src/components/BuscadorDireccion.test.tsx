import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BuscadorDireccion from "./BuscadorDireccion";
import { _resetApiCache } from "../api";
import type { ResultadoDirecciones } from "../../lib/types";

const ok = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
const d1 = { nombre: "San Lorenzo 1234", lat: -32.95, lon: -60.64 };
const d2 = { nombre: "Araoz Pedro Miguel 1234 (ex San Lorenzo)", lat: -32.9, lon: -60.7 };
const calle = { nombre: "San Lorenzo", texto: "San Lorenzo" };

/** Responde según el `q` pedido; lo que no está en la tabla da vacío. */
function servidor(tabla: Record<string, Partial<ResultadoDirecciones>>) {
  const f = vi.fn(async (url: string) => {
    const q = new URL(url, "http://x").searchParams.get("q") ?? "";
    return ok({ direcciones: [], calles: [], ...tabla[q] });
  });
  vi.stubGlobal("fetch", f);
  return f;
}
const pedidos = (f: ReturnType<typeof servidor>) => f.mock.calls.map((c) => new URL(String(c[0]), "http://x").searchParams.get("q"));

beforeEach(() => _resetApiCache());
afterEach(() => vi.unstubAllGlobals());

function montar() {
  const onElegir = vi.fn();
  const onLimpiar = vi.fn();
  render(<BuscadorDireccion onElegir={onElegir} onLimpiar={onLimpiar} />);
  return { onElegir, onLimpiar, input: screen.getByRole("combobox", { name: "Dirección" }) };
}

describe("BuscadorDireccion (typeahead)", () => {
  it("sugiere mientras se escribe, con una sola consulta al dejar de escribir", async () => {
    const f = servidor({ "san lorenzo 1234": { direcciones: [d1, d2] } });
    const { input, onElegir } = montar();
    await userEvent.type(input, "san lorenzo 1234");
    expect(await screen.findByRole("option", { name: d1.nombre })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: d2.nombre })).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(pedidos(f)).toEqual(["san lorenzo 1234"]);
    expect(onElegir).not.toHaveBeenCalled();
  });

  it("no consulta con menos de 3 caracteres", async () => {
    const f = servidor({});
    const { input } = montar();
    await userEvent.type(input, "sa");
    await new Promise((r) => setTimeout(r, 350));
    expect(f).not.toHaveBeenCalled();
  });

  it("click en una sugerencia la elige y cierra la lista", async () => {
    servidor({ "san lorenzo 1234": { direcciones: [d1, d2] } });
    const { input, onElegir } = montar();
    await userEvent.type(input, "san lorenzo 1234");
    await userEvent.click(await screen.findByRole("option", { name: d2.nombre }));
    expect(onElegir).toHaveBeenCalledWith(d2);
    expect(input).toHaveValue(d2.nombre);
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("flechas + Enter eligen la opción marcada", async () => {
    servidor({ "san lorenzo 1234": { direcciones: [d1, d2] } });
    const { input, onElegir } = montar();
    await userEvent.type(input, "san lorenzo 1234");
    await screen.findByRole("option", { name: d1.nombre });
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("option", { name: d2.nombre })).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: d2.nombre }).id);
    await userEvent.keyboard("{Enter}");
    expect(onElegir).toHaveBeenCalledWith(d2);
  });

  it("Enter sin opción marcada elige la primera dirección", async () => {
    servidor({ "san lorenzo 1234": { direcciones: [d1, d2] } });
    const { input, onElegir } = montar();
    await userEvent.type(input, "san lorenzo 1234{Enter}");
    await waitFor(() => expect(onElegir).toHaveBeenCalledWith(d1));
  });

  it("elegir una calle completa el nombre y pide la altura", async () => {
    servidor({ "san lor": { calles: [calle] } });
    const { input, onElegir } = montar();
    await userEvent.type(input, "san lor");
    await userEvent.click(await screen.findByRole("option", { name: /San Lorenzo/ }));
    expect(onElegir).not.toHaveBeenCalled();
    expect(input).toHaveValue("San Lorenzo ");
    expect(input).toHaveFocus();
    expect(screen.getByText("Agregá la altura, por ejemplo: San Lorenzo 1200")).toBeInTheDocument();
  });

  it("elegir una calle conserva la altura ya escrita y vuelve a buscar", async () => {
    const f = servidor({ "san lor 1234": { calles: [calle] }, "san lorenzo 1234": { direcciones: [d1] } });
    const { input } = montar();
    await userEvent.type(input, "san lor 1234");
    await userEvent.click(await screen.findByRole("option", { name: /San Lorenzo/ }));
    expect(input).toHaveValue("San Lorenzo 1234");
    expect(await screen.findByRole("option", { name: d1.nombre })).toBeInTheDocument();
    expect(pedidos(f)).toEqual(["san lor 1234", "san lorenzo 1234"]);
  });

  it("en una esquina completa la segunda calle y busca la intersección", async () => {
    const esquina = { nombre: "Cordoba y Oroño Nicasio", lat: -32.94, lon: -60.65 };
    servidor({ "cordoba y oro": { calles: [{ nombre: "Oroño Nicasio", texto: "Oroño Nicasio" }] }, "cordoba y oroño nicasio": { direcciones: [esquina] } });
    const { input } = montar();
    await userEvent.type(input, "cordoba y oro");
    await userEvent.click(await screen.findByRole("option", { name: /Oroño Nicasio/ }));
    expect(input).toHaveValue("cordoba y Oroño Nicasio");
    expect(await screen.findByRole("option", { name: esquina.nombre })).toBeInTheDocument();
  });

  it("altura inexistente: avisa y sugiere la calle", async () => {
    servidor({ "san lorenzo 12": { calles: [calle] } });
    const { input } = montar();
    await userEvent.type(input, "san lorenzo 12");
    expect(await screen.findByText("No encontramos esa altura: revisá el número o elegí la calle")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /San Lorenzo/ })).toBeInTheDocument();
  });

  it("Escape cierra la lista", async () => {
    servidor({ "san lorenzo 1234": { direcciones: [d1, d2] } });
    const { input } = montar();
    await userEvent.type(input, "san lorenzo 1234");
    await screen.findByRole("option", { name: d1.nombre });
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("sin resultados avisa", async () => {
    servidor({});
    const { input } = montar();
    await userEvent.type(input, "zzzz");
    expect(await screen.findByText("No encontramos esa dirección en Rosario")).toBeInTheDocument();
  });

  it("borrar limpia el campo y el marcador", async () => {
    servidor({});
    const { input, onLimpiar } = montar();
    await userEvent.type(input, "algo");
    await userEvent.click(screen.getByRole("button", { name: "Borrar dirección" }));
    expect(input).toHaveValue("");
    expect(onLimpiar).toHaveBeenCalled();
  });
});
