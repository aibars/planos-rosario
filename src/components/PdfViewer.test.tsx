import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PdfViewer from "./PdfViewer";
import { nom, plano } from "../../test/datos";
import { cargarPdf } from "../pdf";

vi.mock("../pdf", () => ({ cargarPdf: vi.fn() }));
const cargar = vi.mocked(cargarPdf);

const docFalso = (numPages: number) => ({
  numPages,
  getPage: vi.fn(() => new Promise<never>(() => {})),
});

describe("PdfViewer", () => {
  const p = plano(2808, [nom("1", "2", "29")]);
  const cancelar = vi.fn();

  beforeEach(() => {
    cancelar.mockReset();
    cargar.mockReset();
    cargar.mockReturnValue({ promise: Promise.resolve(docFalso(1)) as never, cancelar });
  });

  it("dibuja el PDF con pdf.js y ofrece acciones", async () => {
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={vi.fn()} />);
    expect(cargar).toHaveBeenCalledWith("/api/pdf?path=pl_mens%2F1953%2F2808.pdf");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando plano");
    expect(await screen.findByRole("img", { name: "Plano" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir en pestaña nueva" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Descargar" })).toHaveAttribute(
      "href",
      "/api/pdf?path=pl_mens%2F1953%2F2808.pdf&download=1&nombre=plano-mensura-2808-1953.pdf",
    );
  });

  it("muestra una hoja por página", async () => {
    cargar.mockReturnValue({ promise: Promise.resolve(docFalso(3)) as never, cancelar });
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={vi.fn()} />);
    expect(await screen.findAllByRole("img", { name: /^Página \d de 3$/ })).toHaveLength(3);
  });

  it("avisa si el PDF no se puede abrir", async () => {
    cargar.mockReturnValue({ promise: Promise.reject(new Error("x")), cancelar });
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={vi.fn()} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo mostrar el plano");
  });

  it("cancela la carga al cerrarse", () => {
    const { unmount } = render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={vi.fn()} />);
    unmount();
    expect(cancelar).toHaveBeenCalled();
  });

  it("acerca, aleja y vuelve a ajustar al ancho", async () => {
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={vi.fn()} />);
    const ajustar = screen.getByRole("button", { name: "Ajustar al ancho" });
    expect(ajustar).toHaveTextContent("100%");
    expect(screen.getByRole("button", { name: "Alejar" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Acercar" }));
    await userEvent.click(screen.getByRole("button", { name: "Acercar" }));
    expect(ajustar).toHaveTextContent("200%");
    await userEvent.click(screen.getByRole("button", { name: "Alejar" }));
    expect(ajustar).toHaveTextContent("150%");
    await userEvent.click(ajustar);
    expect(ajustar).toHaveTextContent("100%");
  });

  it("se cierra con Escape y con el botón", async () => {
    const onClose = vi.fn();
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Cerrar visor" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
