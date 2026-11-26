"use client";

import { useEffect, useState } from "react";
import { DashboardView } from "@/components/dashboard-view";
import { TourStarter } from "@/components/tour-starter";
import type { Overzicht } from "@/db/punten-store";
import { fetchBearerToken } from "@/lib/auth/token";

function isOverzicht(v: unknown): v is Overzicht {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.punten === "number" && Array.isArray(o.badges) && o.badges.every((b) => typeof b === "string");
}

export function Dashboard() {
  const [overzicht, setOverzicht] = useState<Overzicht | null>(null);
  const [klaar, setKlaar] = useState(false);

  useEffect(() => {
    let weg = false;
    void (async () => {
      let data: Overzicht | null = null;
      try {
        const token = await fetchBearerToken();
        if (token) {
          const res = await fetch("/api/overzicht", { headers: { Authorization: `Bearer ${token}` } });
          const json: unknown = res.ok ? await res.json() : null;
          if (isOverzicht(json)) data = json;
        }
      } catch {
        data = null;
      }
      if (!weg) {
        setOverzicht(data);
        setKlaar(true);
      }
    })();
    return () => {
      weg = true;
    };
  }, []);

  return (
    <>
      <DashboardView overzicht={overzicht} />
      {/* Pas na het laden: de rondleiding wijst naar onderdelen die alleen met data bestaan. */}
      {klaar && <TourStarter />}
    </>
  );
}
