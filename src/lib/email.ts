/**
 * Aufbereitung und Prüfung von E-Mail-Adressen.
 *
 * Hintergrund: Beim Anlegen eines Nutzers meldete Supabase
 * „Unable to validate email address: invalid format", obwohl die Adresse im
 * Feld völlig richtig aussah. Solche Adressen kommen meist aus Outlook oder
 * Teams und tragen unsichtbare Zeichen mit sich – ein Zero-Width-Space oder
 * eine Richtungsmarkierung. Die sieht man nicht, `trim()` entfernt sie nicht,
 * und die Prüfung auf Serverseite weist sie ab.
 *
 * Deshalb wird hier geputzt, bevor etwas verschickt wird, und mit einer
 * verständlichen deutschen Meldung abgelehnt, statt den englischen
 * Serverfehler durchzureichen.
 */

/**
 * Zeichen ohne sichtbare Breite: Zero-Width-Varianten, Richtungs- und
 * Formatierungsmarken, weiches Trennzeichen, Byte-Order-Mark.
 */
const UNSICHTBAR = /[­᠎​-‏⁠-⁤⁦-⁯﻿]/g;

/** Entfernt unsichtbare Zeichen, Leerraum an den Rändern und vereinheitlicht die Schreibweise. */
export function normalisiereEmail(roh: string): string {
  return roh.replace(UNSICHTBAR, "").trim().toLowerCase();
}

/** Trug die Eingabe unsichtbare Zeichen? Nur für den Hinweistext. */
export function hatteUnsichtbareZeichen(roh: string): boolean {
  return roh.replace(UNSICHTBAR, "") !== roh;
}

/**
 * Pragmatische Prüfung: genau ein @, davor und danach etwas, in der Domain
 * mindestens ein Punkt, nirgends Leerraum.
 *
 * Bewusst keine vollständige RFC-Prüfung – die sperrt gültige Adressen aus.
 * Supabase prüft ohnehin ein zweites Mal; hier geht es darum, die typischen
 * Fälle vorher mit einer klaren Meldung abzufangen.
 */
export function istGueltigeEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email);
}

/**
 * Übersetzt die technischen Meldungen der Supabase-Anmeldung, damit in der
 * Nutzerverwaltung kein englischer Serverfehler steht.
 */
export function verstaendlicherFehler(meldung: string): string {
  const m = meldung.toLowerCase();
  if (m.includes("unable to validate email address"))
    return "Die E-Mail-Adresse wurde abgelehnt. Bitte neu eintippen statt einzufügen – kopierte Adressen enthalten oft unsichtbare Zeichen.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Zu dieser E-Mail-Adresse gibt es bereits ein Konto.";
  if (m.includes("password") && m.includes("least"))
    return "Das Passwort ist zu kurz.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Zu viele Versuche in kurzer Zeit. Bitte einen Moment warten.";
  return meldung;
}
