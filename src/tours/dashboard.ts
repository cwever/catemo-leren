import type { DriveStep } from "driver.js";

// Eén rondleiding in fase 1. De selectors wijzen naar data-tour-attributen op het dashboard;
// een test bewaakt dat ze bestaan. Overslaan telt als klaar (zie TourStarter).
export const DASHBOARD_TOUR_KEY = "leren.tour.dashboard.klaar";

export const dashboardTour: DriveStep[] = [
  {
    element: '[data-tour="voortgang"]',
    popover: {
      title: "Je voortgang",
      description: "Hier zie je hoeveel punten je hebt. Een punt krijg je één keer per mijlpaal, niet voor herhalen.",
    },
  },
  {
    element: '[data-tour="modules"]',
    popover: {
      title: "Modules",
      description: "Elke module legt één ding uit en laat je het meteen doen in Catemo.",
    },
  },
  {
    element: '[data-tour="badges"]',
    popover: {
      title: "Badges",
      description: "Een badge krijg je als je een module hebt afgerond. Niet voor inloggen of tijd in de app.",
    },
  },
];
