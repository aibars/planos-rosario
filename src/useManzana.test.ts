import { renderHook, waitFor, act } from "@testing-library/react";
import { useManzana, _resetManzanas } from "./useManzana";
import * as api from "./api";
import { ApiError } from "./api";
import { feature, nom, plano } from "../test/datos";

beforeEach(() => {
  _resetManzanas();
  vi.restoreAllMocks();
});

describe("useManzana", () => {
  it("idle sin manzana", () => {
    const { result } = renderHook(() => useManzana(null, null));
    expect(result.current.status).toBe("idle");
  });

  it("carga parcelas y planos en paralelo y cachea", async () => {
    const fm = vi.spyOn(api, "fetchManzana").mockResolvedValue([feature(nom("1", "10", "5"))]);
    const fp = vi.spyOn(api, "fetchPlanos").mockResolvedValue([plano(662, [nom("1", "10", "5")])]);
    const { result } = renderHook(() => useManzana("1", "10"));
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ok"));
    expect(result.current.planos).toHaveLength(1);
    expect(result.current.parcelas).toHaveLength(1);

    const segundo = renderHook(() => useManzana("1", "10"));
    expect(segundo.result.current.status).toBe("ok");
    expect(fm).toHaveBeenCalledTimes(1);
    expect(fp).toHaveBeenCalledTimes(1);
  });

  it("error y reintento", async () => {
    vi.spyOn(api, "fetchManzana").mockResolvedValue([]);
    const fp = vi
      .spyOn(api, "fetchPlanos")
      .mockRejectedValueOnce(new ApiError("El municipio tardó demasiado en responder", 504))
      .mockResolvedValueOnce([]);
    const { result } = renderHook(() => useManzana("1", "10"));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe("El municipio tardó demasiado en responder");
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ok"));
    expect(fp).toHaveBeenCalledTimes(2);
  });
});
