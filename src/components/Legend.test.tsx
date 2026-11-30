import { render, screen } from "@testing-library/react";
import Legend from "./Legend";

it("Legend explica los colores", () => {
  render(<Legend />);
  expect(screen.getByText("Tiene plano asociado")).toBeInTheDocument();
  expect(screen.getByText("Ningún plano la cita directamente")).toBeInTheDocument();
  expect(screen.getByText("Sin consultar")).toBeInTheDocument();
});
