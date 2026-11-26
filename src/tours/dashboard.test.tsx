// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardView } from "@/components/dashboard-view";
import { DASHBOARD_TOUR_KEY, dashboardTour } from "./dashboard";
import { markeerKlaar, moetStarten, zichtbareStappen, type TourOpslag } from "./start";

describe("dashboard-rondleiding", () => {
  it("heeft 3 tot 4 stappen en wijst alleen naar data-tour-selectors", () => {
    expect(dashboardTour.length).toBeGreaterThanOrEqual(3);
    expect(dashboardTour.length).toBeLessThanOrEqual(4);
    for (const s of dashboardTour) expect(s.element).toMatch(/^\[data-tour="[a-z-]+"\]$/);
  });

  it("elk doelelement bestaat op het dashboard (met data)", () => {
    const { container } = render(<DashboardView overzicht={{ punten: 15, badges: ["Eerste keten"] }} />);
    for (const s of dashboardTour) {
      expect(container.querySelector(s.element as string), String(s.element)).not.toBeNull();
    }
  });

  it("zonder data verbergt het dashboard voortgang en badges, en slaat de rondleiding die stappen over", () => {
    const { container } = render(<DashboardView overzicht={null} />);
    expect(container.querySelector('[data-tour="voortgang"]')).toBeNull();
    expect(container.querySelector('[data-tour="badges"]')).toBeNull();
    const stappen = zichtbareStappen(dashboardTour, container);
    expect(stappen.map((s) => s.element)).toEqual(['[data-tour="modules"]']);
  });

  it("toont geen plaatshouders als er geen data is", () => {
    const { container } = render(<DashboardView overzicht={null} />);
    expect(container.textContent).not.toMatch(/binnenkort|nog niet gemeten/i);
  });
});

describe("start-regels", () => {
  const opslag = (): TourOpslag & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  };

  it("start de eerste keer en daarna nooit meer", () => {
    const o = opslag();
    expect(moetStarten(o, DASHBOARD_TOUR_KEY)).toBe(true);
    markeerKlaar(o, DASHBOARD_TOUR_KEY);
    expect(moetStarten(o, DASHBOARD_TOUR_KEY)).toBe(false);
  });

  it("start niet zonder bruikbare opslag", () => {
    expect(moetStarten(null, DASHBOARD_TOUR_KEY)).toBe(false);
    const kapot: TourOpslag = {
      getItem: () => {
        throw new Error("geblokkeerd");
      },
      setItem: () => {
        throw new Error("geblokkeerd");
      },
    };
    expect(moetStarten(kapot, DASHBOARD_TOUR_KEY)).toBe(false);
    expect(() => markeerKlaar(kapot, DASHBOARD_TOUR_KEY)).not.toThrow();
  });
});
