import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchBar from "./SearchBar";

describe("SearchBar", () => {
  it("exige sección y manzana", async () => {
    const onBuscar = vi.fn();
    render(<SearchBar onBuscar={onBuscar} />);
    await userEvent.type(screen.getByLabelText("Sección"), "8");
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(screen.getByText("Completá sección y manzana")).toBeInTheDocument();
    expect(onBuscar).not.toHaveBeenCalled();
  });

  it("busca con los valores normalizados", async () => {
    const onBuscar = vi.fn();
    render(<SearchBar onBuscar={onBuscar} />);
    await userEvent.type(screen.getByLabelText("Sección"), "08");
    await userEvent.type(screen.getByLabelText("Manzana"), "186");
    await userEvent.type(screen.getByLabelText("Gráfico"), "1");
    await userEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(onBuscar).toHaveBeenCalledWith({ seccion: "8", manzana: "186", grafico: "1", subdivision: "" });
  });

  it("Enter envía el formulario", async () => {
    const onBuscar = vi.fn();
    render(<SearchBar onBuscar={onBuscar} />);
    await userEvent.type(screen.getByLabelText("Sección"), "1");
    await userEvent.type(screen.getByLabelText("Manzana"), "2{Enter}");
    expect(onBuscar).toHaveBeenCalledWith({ seccion: "1", manzana: "2", grafico: "", subdivision: "" });
  });

  it("acepta ceros a la izquierda sin truncar (0186 → 186)", async () => {
    const onBuscar = vi.fn();
    render(<SearchBar onBuscar={onBuscar} />);
    await userEvent.type(screen.getByLabelText("Sección"), "08");
    await userEvent.type(screen.getByLabelText("Manzana"), "0186{Enter}");
    expect(onBuscar).toHaveBeenCalledWith({ seccion: "8", manzana: "186", grafico: "", subdivision: "" });
  });
});
