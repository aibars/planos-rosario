import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PdfViewer from "./PdfViewer";
import { nom, plano } from "../../test/datos";

describe("PdfViewer", () => {
  const p = plano(2808, [nom("1", "2", "29")]);

  it("muestra el PDF en un iframe con acciones", () => {
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={vi.fn()} />);
    expect(screen.getByTitle("Plano Nº 2808")).toHaveAttribute("src", "/api/pdf?path=pl_mens%2F1953%2F2808.pdf");
    expect(screen.getByRole("link", { name: "Abrir en pestaña nueva" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Descargar" })).toHaveAttribute(
      "href",
      "/api/pdf?path=pl_mens%2F1953%2F2808.pdf&download=1&nombre=plano-mensura-2808-1953.pdf",
    );
  });

  it("se cierra con Escape y con el botón", async () => {
    const onClose = vi.fn();
    render(<PdfViewer plano={p} archivo={p.archivos[0]} onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Cerrar visor" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
