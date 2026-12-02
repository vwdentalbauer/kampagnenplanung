import { describe, it, expect } from "vitest";
import {
  hatteUnsichtbareZeichen,
  istGueltigeEmail,
  normalisiereEmail,
  verstaendlicherFehler,
} from "./email";

describe("normalisiereEmail", () => {
  it("lässt eine saubere Adresse unverändert", () => {
    expect(normalisiereEmail("lisa.klenk@dentalbauer.de")).toBe("lisa.klenk@dentalbauer.de");
  });

  it("entfernt Leerraum an den Rändern", () => {
    expect(normalisiereEmail("  lisa.klenk@dentalbauer.de \n")).toBe("lisa.klenk@dentalbauer.de");
  });

  it("vereinheitlicht die Schreibweise", () => {
    expect(normalisiereEmail("Lisa.Klenk@DentalBauer.de")).toBe("lisa.klenk@dentalbauer.de");
  });

  it("entfernt unsichtbare Zeichen, die trim() stehen lässt", () => {
    // Genau diese Fälle führten zu „invalid format": sie sind im Eingabefeld
    // nicht zu sehen, überleben aber jedes trim().
    const faelle: [string, string][] = [
      ["lisa.klenk@dentalbauer.de​", "Zero-Width-Space am Ende"],
      ["‎lisa.klenk@dentalbauer.de", "Richtungsmarke am Anfang"],
      ["lisa.klenk@dental­bauer.de", "weiches Trennzeichen in der Mitte"],
      ["﻿lisa.klenk@dentalbauer.de", "Byte-Order-Mark"],
      ["lisa.klenk@dentalbauer.de⁠", "Word Joiner"],
    ];
    for (const [roh, was] of faelle) {
      expect(normalisiereEmail(roh), was).toBe("lisa.klenk@dentalbauer.de");
    }
  });

  it("entfernt ein geschütztes Leerzeichen am Rand", () => {
    expect(normalisiereEmail("lisa.klenk@dentalbauer.de ")).toBe("lisa.klenk@dentalbauer.de");
  });

  it("lässt echte Zeichen in der Mitte stehen", () => {
    // Ein Leerzeichen mittendrin wird NICHT stillschweigend entfernt – sonst
    // würde aus einer falschen Adresse unbemerkt eine andere gültige.
    expect(normalisiereEmail("lisa klenk@dentalbauer.de")).toBe("lisa klenk@dentalbauer.de");
  });

  it("kommt mit leerer Eingabe zurecht", () => {
    expect(normalisiereEmail("")).toBe("");
    expect(normalisiereEmail("   ")).toBe("");
  });
});

describe("hatteUnsichtbareZeichen", () => {
  it("erkennt unsichtbare Zeichen", () => {
    expect(hatteUnsichtbareZeichen("a@b.de​")).toBe(true);
  });

  it("meldet nichts bei sauberer Eingabe", () => {
    expect(hatteUnsichtbareZeichen("a@b.de")).toBe(false);
    expect(hatteUnsichtbareZeichen(" a@b.de ")).toBe(false);
  });

  it("liefert bei wiederholtem Aufruf dasselbe Ergebnis", () => {
    // Schutz gegen einen zustandsbehafteten regulären Ausdruck (g-Flag).
    const roh = "a@b.de​";
    expect(hatteUnsichtbareZeichen(roh)).toBe(true);
    expect(hatteUnsichtbareZeichen(roh)).toBe(true);
    expect(hatteUnsichtbareZeichen(roh)).toBe(true);
  });
});

describe("istGueltigeEmail", () => {
  it("nimmt übliche Adressen an", () => {
    for (const e of [
      "lisa.klenk@dentalbauer.de",
      "a@b.de",
      "vorname-nachname@sub.firma.co.uk",
      "info+planung@dentalbauer.de",
      "nutzer_01@dental-bauer.de",
    ]) {
      expect(istGueltigeEmail(e), e).toBe(true);
    }
  });

  it("weist fehlerhafte Adressen ab", () => {
    for (const e of [
      "",
      "lisa.klenk",
      "lisa.klenk@",
      "@dentalbauer.de",
      "lisa.klenk@dentalbauer", // keine Punkt-Domain
      "lisa klenk@dentalbauer.de", // Leerzeichen
      "lisa@@dentalbauer.de",
      "lisa@dentalbauer..de",
    ]) {
      expect(istGueltigeEmail(e), e).toBe(false);
    }
  });

  it("erkennt eine geputzte Adresse als gültig", () => {
    expect(istGueltigeEmail(normalisiereEmail(" Lisa.Klenk@dentalbauer.de​ "))).toBe(true);
  });
});

describe("verstaendlicherFehler", () => {
  it("übersetzt die Meldung aus der Nutzerverwaltung", () => {
    const text = verstaendlicherFehler("Unable to validate email address: invalid format");
    expect(text).toContain("unsichtbare Zeichen");
    expect(text).not.toContain("Unable");
  });

  it("übersetzt weitere bekannte Meldungen", () => {
    expect(verstaendlicherFehler("User already registered")).toContain("bereits ein Konto");
    expect(verstaendlicherFehler("Password should be at least 8 characters")).toContain("zu kurz");
    expect(verstaendlicherFehler("email rate limit exceeded")).toContain("Zu viele Versuche");
  });

  it("reicht unbekannte Meldungen unverändert durch", () => {
    expect(verstaendlicherFehler("Etwas anderes ging schief")).toBe("Etwas anderes ging schief");
  });
});
