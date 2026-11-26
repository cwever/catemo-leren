// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StapControle, StapControleView } from "./stap-controle";
import { eersteVraag } from "@/modules/eerste-vraag";

afterEach(() => vi.unstubAllGlobals());

describe("StapControleView", () => {
  it("toont per stap of hij gedaan is", () => {
    render(
      <StapControleView
        stap={eersteVraag.doeHetNu}
        leerstappen={{
          stappen: [
            { stap: "mission_create", eerste_keer: "2026-11-20", actieve_weken: ["2026-W47"] },
            { stap: "chain_generate", eerste_keer: null, actieve_weken: [] },
          ],
        }}
      />,
    );
    expect(screen.getByText(/Gedaan: Opdracht gemaakt/)).toBeTruthy();
    expect(screen.getByText(/Nog te doen: Keten gemaakt/)).toBeTruthy();
  });
});

describe("StapControle", () => {
  it("toont niets (ook geen plaatshouder) als de aanroep faalt", async () => {
    vi.stubEnv("NEXT_PUBLIC_AUTH_URL", "https://auth.example.test");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("netwerk")));
    const { container } = render(<StapControle stap={eersteVraag.doeHetNu} />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(container.innerHTML).toBe("");
  });
});
