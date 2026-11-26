// Inhoud in code (versiebeheer en review), niet in de database. Geen namen, bedrijven of adressen.

export interface ModuleStap {
  titel: string;
  uitleg: string;
  /** Stapsleutels zoals Catemo ze meldt in mijn-leerstappen, met een label voor in beeld. */
  stappen: { sleutel: string; label: string }[];
}

export interface LeerModule {
  slug: string;
  titel: string;
  samenvatting: string;
  uitleg: string[];
  doeHetNu: ModuleStap;
}

export const eersteVraag: LeerModule = {
  slug: "eerste-vraag",
  titel: "Je eerste vraag in Catemo",
  samenvatting: "Stel een vraag en laat Catemo er een keten van bedrijven bij zoeken.",
  uitleg: [
    "Een goede vraag beschrijft wat je wilt bereiken, niet welke bedrijven je al kent. Begin met de uitkomst: welk probleem moet opgelost zijn, en voor wie?",
    "Catemo zet je vraag om in een keten van rollen: wie levert, wie verwerkt, wie neemt af. Per rol zie je kandidaten, met de bron erbij.",
    "Je hoeft niets perfect te formuleren. Je kunt de vraag later scherper maken en de keten opnieuw laten opbouwen.",
  ],
  doeHetNu: {
    titel: "Doe het nu in Catemo",
    uitleg: "Maak een nieuwe opdracht en laat er een keten bij maken.",
    stappen: [
      { sleutel: "mission_create", label: "Opdracht gemaakt" },
      { sleutel: "chain_generate", label: "Keten gemaakt" },
    ],
  },
};

export const modules: LeerModule[] = [eersteVraag];

export function vindModule(slug: string): LeerModule | undefined {
  return modules.find((m) => m.slug === slug);
}
