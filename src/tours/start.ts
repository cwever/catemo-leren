import type { DriveStep } from "driver.js";

// Een rondleiding start nooit vanzelf een tweede keer; overslaan telt als klaar.
// Daarom zetten we de markering bij het starten, niet pas bij afronden.

export interface TourOpslag {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function moetStarten(opslag: TourOpslag | null, key: string): boolean {
  if (!opslag) return false;
  try {
    return opslag.getItem(key) === null;
  } catch {
    // Geen opslag (privévenster): liever geen rondleiding dan elke keer opnieuw.
    return false;
  }
}

export function markeerKlaar(opslag: TourOpslag | null, key: string): void {
  try {
    opslag?.setItem(key, "1");
  } catch {
    // Zie moetStarten.
  }
}

/** Alleen stappen waarvan het element nu op de pagina staat; verborgen onderdelen slaan we over. */
export function zichtbareStappen(stappen: DriveStep[], root: ParentNode): DriveStep[] {
  return stappen.filter((s) => typeof s.element === "string" && root.querySelector(s.element) !== null);
}
