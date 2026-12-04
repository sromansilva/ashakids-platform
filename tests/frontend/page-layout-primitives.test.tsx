import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { SplitView } from "@/shared/presentation/components/common/SplitView";

describe("Componentes de estructura", () => {
  it("muestra el título y las acciones", () => {
    render(<PageHeader title="Citas" actions={<button>Actualizar</button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "Citas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actualizar" })).toBeInTheDocument();
  });
  it("muestra la lista y el detalle", () => {
    render(<SplitView list={<p>Lista de citas</p>} detail={<p>Detalle de cita</p>} detailLabel="Detalle seleccionado" />);
    expect(screen.getByText("Lista de citas")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Detalle seleccionado" })).toHaveTextContent("Detalle de cita");
  });
});
