import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PlanoCard from "./PlanoCard";
import { nom, plano } from "../../test/datos";

describe("PlanoCard", () => {
  const p = plano(2808, [nom("1", "2", "29"), nom("1", "2", "30")], { tipo: "MENSURA Y SUBDIVISION" });

  it("muestra los datos del plano", () => {
    render(<PlanoCard plano={p} onVer={vi.fn()} esPantallaChica={false} />);
    expect(screen.getByText("Nº 2808")).toBeInTheDocument();
    expect(screen.getByText("1953")).toBeInTheDocument();
    expect(screen.getByText("MENSURA Y SUBDIVISION")).toBeInTheDocument();
    expect(screen.getByText("20/11/1953")).toBeInTheDocument();
    expect(screen.getByText("DRAB FRANCISCO")).toBeInTheDocument();
    expect(screen.getByText("Sec 1 · Mz 2 · Gr 30")).toBeInTheDocument();
  });

  it("sin profesional", () => {
    render(<PlanoCard plano={{ ...p, profesionales: [] }} onVer={vi.fn()} esPantallaChica={false} />);
    expect(screen.getByText("Sin profesional informado")).toBeInTheDocument();
  });

  it("Ver llama onVer y Descargar apunta al proxy con nombre", async () => {
    const onVer = vi.fn();
    render(<PlanoCard plano={p} onVer={onVer} esPantallaChica={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Ver plano" }));
    expect(onVer).toHaveBeenCalledWith(p.archivos[0]);
    expect(screen.getByRole("link", { name: "Descargar" })).toHaveAttribute(
      "href",
      "/api/pdf?path=pl_mens%2F1953%2F2808.pdf&download=1&nombre=plano-mensura-2808-1953.pdf",
    );
  });

  it("varios archivos: un par de botones por archivo", () => {
    const multi = {
      ...p,
      archivos: [
        { nombre: "1", path: "pl_mens/1953/2808_a.pdf" },
        { nombre: "2", path: "pl_mens/1953/2808_b.pdf" },
      ],
    };
    render(<PlanoCard plano={multi} onVer={vi.fn()} esPantallaChica={false} />);
    expect(screen.getAllByRole("link", { name: /Descargar/ })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Ver hoja 2" })).toBeInTheDocument();
  });

  it("archivo no disponible", () => {
    render(<PlanoCard plano={{ ...p, archivos: [], archivosNoDisponibles: 1 }} onVer={vi.fn()} esPantallaChica={false} />);
    expect(screen.getByText("Archivo no disponible")).toBeInTheDocument();
  });

  it("en pantalla chica, Ver abre el PDF en pestaña nueva", () => {
    const onVer = vi.fn();
    render(<PlanoCard plano={p} onVer={onVer} esPantallaChica={true} />);
    const ver = screen.getByRole("link", { name: "Ver plano" });
    expect(ver).toHaveAttribute("href", "/api/pdf?path=pl_mens%2F1953%2F2808.pdf");
    expect(ver).toHaveAttribute("target", "_blank");
    expect(within(ver.parentElement!).queryByRole("button", { name: "Ver plano" })).toBeNull();
  });
});
