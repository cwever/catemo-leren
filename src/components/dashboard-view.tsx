import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PuntenUitleg } from "@/components/punten-uitleg";
import { modules } from "@/modules/eerste-vraag";
import type { Overzicht } from "@/db/punten-store";

// Zonder data tonen we geen voortgang en geen badges: geen plaatshouders.
export function DashboardView({ overzicht }: { overzicht: Overzicht | null }) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">Leren met Catemo</h1>
        <p className="text-muted-foreground">Korte modules bij echte taken. Je doet het meteen in Catemo.</p>
      </header>

      {overzicht && (
        <Card data-tour="voortgang">
          <CardHeader>
            <CardTitle>Je voortgang</CardTitle>
            <CardDescription>Punten krijg je één keer per mijlpaal.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <p className="text-3xl font-semibold" aria-label="Punten">
              {overzicht.punten} <span className="text-base font-normal text-muted-foreground">punten</span>
            </p>
            <PuntenUitleg />
          </CardContent>
        </Card>
      )}

      <section data-tour="modules" className="grid gap-3" aria-labelledby="modules-kop">
        <h2 id="modules-kop" className="text-lg font-semibold">
          Modules
        </h2>
        {modules.map((m) => (
          <Link key={m.slug} href={`/modules/${m.slug}`} className="block rounded-xl focus-visible:outline-2">
            <Card className="transition-colors hover:bg-muted">
              <CardHeader>
                <CardTitle>{m.titel}</CardTitle>
                <CardDescription>{m.samenvatting}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </section>

      {overzicht && (
        <section data-tour="badges" className="grid gap-3" aria-labelledby="badges-kop">
          <h2 id="badges-kop" className="text-lg font-semibold">
            Badges
          </h2>
          {overzicht.badges.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {overzicht.badges.map((b) => (
                <li key={b}>
                  <Badge>{b}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Rond een module af om je eerste badge te krijgen.</p>
          )}
        </section>
      )}
    </div>
  );
}
