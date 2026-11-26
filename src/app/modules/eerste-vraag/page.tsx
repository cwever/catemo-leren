import Link from "next/link";
import { StapControle } from "@/components/stap-controle";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { eersteVraag } from "@/modules/eerste-vraag";

export const metadata = { title: `${eersteVraag.titel} | Leren met Catemo` };

export default function Page() {
  const catemoUrl = process.env.NEXT_PUBLIC_CATEMO_URL;
  const m = eersteVraag;
  return (
    <article className="grid gap-6">
      <Link href="/" className="text-sm text-muted-foreground underline">
        Terug naar het overzicht
      </Link>
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{m.titel}</h1>
        <p className="text-muted-foreground">{m.samenvatting}</p>
      </header>

      <div className="grid gap-3">
        {m.uitleg.map((alinea) => (
          <p key={alinea}>{alinea}</p>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{m.doeHetNu.titel}</CardTitle>
          <CardDescription>{m.doeHetNu.uitleg}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {catemoUrl && (
            <a
              href={catemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants(), "w-fit")}
            >
              Open Catemo
            </a>
          )}
          <StapControle stap={m.doeHetNu} />
        </CardContent>
      </Card>
    </article>
  );
}
