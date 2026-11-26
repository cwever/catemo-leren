"use client";

import { useEffect } from "react";
import { DASHBOARD_TOUR_KEY, dashboardTour } from "@/tours/dashboard";
import { markeerKlaar, moetStarten, zichtbareStappen } from "@/tours/start";

export function TourStarter() {
  useEffect(() => {
    let opslag: Storage | null = null;
    try {
      opslag = window.localStorage;
    } catch {
      opslag = null;
    }
    if (!moetStarten(opslag, DASHBOARD_TOUR_KEY)) return;
    const stappen = zichtbareStappen(dashboardTour, document);
    if (stappen.length === 0) return;
    markeerKlaar(opslag, DASHBOARD_TOUR_KEY);

    let weg = false;
    let stop: (() => void) | null = null;
    void (async () => {
      const [{ driver }] = await Promise.all([
        import("driver.js"),
        import("driver.js/dist/driver.css"),
      ]);
      if (weg) return;
      const d = driver({
        showProgress: true,
        nextBtnText: "Volgende",
        prevBtnText: "Vorige",
        doneBtnText: "Klaar",
        progressText: "{{current}} van {{total}}",
        steps: stappen,
      });
      stop = () => d.destroy();
      d.drive();
    })();
    return () => {
      weg = true;
      stop?.();
    };
  }, []);

  return null;
}
