"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function PuntenUitleg() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Hoe werken punten?
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Hoe werken punten?</DialogTitle>
        <DialogDescription>
          Je krijgt punten voor een afgeronde stap, één keer per mijlpaal. Dezelfde stap herhalen levert niets extra
          op. Per dag tellen er hoogstens 100 punten mee.
        </DialogDescription>
        <p className="text-sm text-muted-foreground">
          Punten zijn niets waard buiten dit overzicht: je kunt ze nergens voor inwisselen.
        </p>
      </DialogContent>
    </Dialog>
  );
}
