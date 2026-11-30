import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ParcelPanel from "./ParcelPanel";
import type { useManzana } from "../useManzana";
import { feature, nom, plano } from "../../test/datos";

type M = ReturnType<typeof useManzana>;
const manzana = (over: Partial<M> = {}): M => ({
  status: "ok",
  parcelas: [feature(nom("1", "2", "26", "1")), feature(nom("1", "2", "25"))],
  planos: [],
  error: null,
  retry: vi.fn(),
  ...over,
});

const props = { onVerPdf: vi.fn(), onClose: vi.fn() };

describe("ParcelPanel", () => {
  it("muestra planos de la parcela y otros de la manzana", async () => {
    const m = manzana({ planos: [plano(4014, [nom("1", "2", "26", "1")]), plano(1, [nom("1", "2", "99")])] });
    render(<ParcelPanel parcela={nom("1", "2", "26", "1")} manzana={m} {...props} />);
    expect(screen.getByRole("heading", { name: "Sec 1 · Mz 2 · Gr 26 · Sd 1" })).toBeInTheDocument();
    expect(screen.getByText("1 plano")).toBeInTheDocument();
    expect(screen.getByText("Nº 4014")).toBeInTheDocument();
    const otros = screen.getByText("Otros planos de esta manzana (1)");
    expect(otros).toBeInTheDocument();
    await userEvent.click(otros);
    expect(screen.getByText("Nº 1")).toBeVisible();
  });

  it("sin planos que la citen pero con otros en la manzana", () => {
    const m = manzana({ planos: [plano(1, [nom("1", "2", "99")])] });
    render(<ParcelPanel parcela={nom("1", "2", "25")} manzana={m} {...props} />);
    expect(
      screen.getByText("No hay planos que citen esta parcela; revisá 'Otros planos de esta manzana'"),
    ).toBeInTheDocument();
  });

  it("sin planos en toda la manzana", () => {
    render(<ParcelPanel parcela={nom("1", "2", "25")} manzana={manzana()} {...props} />);
    expect(screen.getByText("Esta parcela no tiene planos de mensura registrados")).toBeInTheDocument();
    expect(screen.queryByText(/Otros planos de esta manzana/)).not.toBeInTheDocument();
  });

  it("cargando", () => {
    render(<ParcelPanel parcela={nom("1", "2", "25")} manzana={manzana({ status: "loading", planos: [] })} {...props} />);
    expect(screen.getByText("Buscando planos…")).toBeInTheDocument();
  });

  it("error con reintentar", async () => {
    const m = manzana({ status: "error", error: "El municipio tardó demasiado en responder" });
    render(<ParcelPanel parcela={nom("1", "2", "25")} manzana={m} {...props} />);
    expect(screen.getByText("El municipio tardó demasiado en responder")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(m.retry).toHaveBeenCalled();
  });

  it("cerrar", async () => {
    const onClose = vi.fn();
    render(<ParcelPanel parcela={nom("1", "2", "25")} manzana={manzana()} onVerPdf={vi.fn()} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("vista de manzana (sin gráfico) lista todos los planos de la manzana", () => {
    const m = manzana({ planos: [plano(4014, [nom("1", "2", "26", "1")]), plano(1, [nom("1", "2", "99")])] });
    render(<ParcelPanel parcela={nom("1", "2", "")} manzana={m} {...props} />);
    expect(screen.getByRole("heading", { name: "Sec 1 · Mz 2" })).toBeInTheDocument();
    expect(screen.getByText("2 planos en esta manzana")).toBeInTheDocument();
    expect(screen.getByText("Nº 4014")).toBeInTheDocument();
    expect(screen.getByText("Nº 1")).toBeInTheDocument();
    expect(screen.queryByText(/Otros planos de esta manzana/)).not.toBeInTheDocument();
  });
});
