"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { fetchBearerToken } from "@/lib/auth/token";
import { haalLeerstappen, stapGedaan, type Leerstappen } from "@/lib/catemo/leerstappen";
import type { ModuleStap } from "@/modules/eerste-vraag";

export function StapControleView({ stap, leerstappen }: { stap: ModuleStap; leerstappen: Leerstappen }) {
  const gedaan = stap.stappen.filter((s) => stapGedaan(leerstappen, s.sleutel));
  const percentage = Math.round((gedaan.length / stap.stappen.length) * 100);
  return (
    <div className="grid gap-2" data-testid="stap-controle">
      <Progress value={percentage} aria-label="Voortgang van deze stap" />
      <ul className="grid gap-1 text-sm">
        {stap.stappen.map((s) => (
          <li key={s.sleutel}>
            {stapGedaan(leerstappen, s.sleutel) ? "Gedaan: " : "Nog te doen: "}
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Faalt de aanroep (het endpoint bestaat nog niet), dan tonen we de controle gewoon niet.
export function StapControle({ stap }: { stap: ModuleStap }) {
  const [leerstappen, setLeerstappen] = useState<Leerstappen | null>(null);

  useEffect(() => {
    let weg = false;
    void (async () => {
      const token = await fetchBearerToken();
      const data = token ? await haalLeerstappen(token) : null;
      if (!weg) setLeerstappen(data);
    })();
    return () => {
      weg = true;
    };
  }, []);

  if (!leerstappen) return null;
  return <StapControleView stap={stap} leerstappen={leerstappen} />;
}
