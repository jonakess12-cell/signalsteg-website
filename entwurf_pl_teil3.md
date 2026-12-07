# Prüfungsleistung Teil 3 – Miete gegen Chronik

**Konrad Elster · Person 4 · Technische Kundenberatung**  
Signalsteg Messtechnik GmbH · DHBW Stuttgart · Stand 06.12.2026

**Arbeitsstand: ✔ erledigt (Konrad, 07.12.2026).** Ausgearbeitet mit Claude; jede Zahl im Original nachgeschlagen (Screenshots unten), Rechnung nachgerechnet, Folien fertig.

## Zahl 1: Jahresnettomiete 2025 gegen 2022

| | Betrag | Fundstelle |
|---|---:|---|
| Jahresnettomiete 2022 | 73.455,84 € | [03.11.04.025](q_03.11.04.025_2023-01-25_Mietkonto_Jahresauszug_Raumlot_Objektman.xlsx), Blatt „Mietkonto Jahresauszug 2022“, Spalte Miete netto, Zeile 14 Summe |
| Jahresnettomiete 2025 | 85.248,60 € | [03.11.06.008](q_03.11.06.008_2026-01-12_Mietkonto_Jahresauszug_Raumlot_Objektman.xlsx), Blatt „Mietkonto Jahresauszug 2025“, Spalte Miete netto, Zeile 14 Summe |

- Differenz: 85.248,60 − 73.455,84 = **11.792,76 €**
- Prozent: 11.792,76 / 73.455,84 × 100 = **+16,05 %**

## Zahl 2: Jahresnettomiete 2025 laut Chronik

- Die Chronik sagt: Raumlot erhöht die Miete 2023, 2024 und 2025 jeweils um 2 % ([Firmenbriefing, Abschnitt 15, S. 9](q_Firmenbriefing_Signalsteg_Messtechnik.pdf#page=9)).
- Rechenweg: 73.455,84 × 1,02 × 1,02 × 1,02 = **77.951,93 €**
- Monatlich mit Rundung gerechnet (6.121,32 → 6.243,75 → 6.368,62 → 6.495,99 × 12): 77.951,88 €.
- Gezahlt wurden 85.248,60 €. Das sind **7.296,67 € bzw. 9,36 % mehr**, als die Chronik erwarten lässt.

## Befund (ein Satz)

> Die Chronik der Verwaltung nennt +2 % pro Jahr, die belegte Nettomiete stieg von 2022 bis 2025 aber um 16,05 %; 2025 wurden damit 7.296,67 € mehr gezahlt, als nach der Chronik zu erwarten war.

## Stützende Zahlen (Startfrage 19.11.2026)

| Jahr | Änderung | Monatsmiete netto | Belege |
|---|---:|---|---|
| 2023 | +7,06 % | 6.121,32 → 6.553,49 € | 03.11.04.025, 03.11.05.005 |
| 2024 | +6,05 % | 6.553,49 → 6.950,13 € | 03.11.05.005, 03.11.05.025 |
| 2025 | +2,21 % | 6.950,13 → 7.104,05 € | 03.11.05.025, 03.11.06.008 |

## KI-Prüfstelle (für die Folie)

| | |
|---|---|
| Antwort der KI | „Jahresnettomiete 2025 = 85.248,60 €, Summenzeile Blatt Mietkonto Jahresauszug 2025“ |
| Stelle in der Unterlage | 03.11.06.008, Blatt „Mietkonto Jahresauszug 2025“, Zeile 14 Summe, Spalte B Miete netto = 85.248,60 |
| Urteil | **stimmt** (Screenshot unten) |

## Belege (Screenshots aus dem Original)

![Beleg 2022: 03.11.04.025, Summenzeile Miete netto](bild_teil3_beleg_2022.png)

![Beleg 2025: 03.11.06.008, Summenzeile Miete netto](bild_teil3_beleg_2025.png)

![Chronik: Firmenbriefing Abschnitt 15, S. 9](bild_teil3_chronik_s9.png)

## Stolpersteine (für Folie und Gruppe)

- Datum im Dateinamen = Erstellungsdatum des Auszugs, nicht das Jahr der Zahlen. Das Jahr steht im Blattnamen.
  - 03.11.04.006_2022-01-18 → enthält 2021 (Summe Miete netto 71.253,60)
  - 03.11.04.025_2023-01-25 → enthält 2022 (73.455,84)
  - 03.11.06.008_2026-01-12 → enthält 2025 (85.248,60)
- Ordnernamen im Datenraum ebenso irreführend: Auszug 2022 liegt in 03.11.04_2022_bis_2023, Auszug 2025 in 03.11.06_2026.
- Auftrag nennt die Auszüge als PDF, im Firmenordner liegen sie als XLSX (gleiche Dokumentnummer).
- Datei 03.11.04.025 hat ein leeres Extra-Blatt „Tabelle1“ – richtiges Blatt ist „Mietkonto Jahresauszug 2022“.
- Selbst passiert: zuerst 03.11.04.006 (2021) statt 2022 geöffnet – erst der Blattname zeigte den Fehler.
- Weitergeben an: Petra (Teil 2, braucht Auszüge 2021 und 2022).

## Zeile für die letzte Folie

| Wer | Werkzeug | Wofür | Wie geprüft |
|---|---|---|---|
| Konrad Elster, Teil 3 | Claude, Projekt mit unseren Unterlagen; Obsidian, verknüpft mit der Cloud | Summen ausgelesen, Differenz und Chronik-Wert berechnet; Unterlagen und Ergebnisse in Obsidian abgelegt | Jede Zahl im Jahresauszug selbst nachgeschlagen (Screenshots), Rechnung nachgerechnet |

## Folien

- [PL_05_Signalsteg_Teil3_Konrad.pptx](PL_05_Signalsteg_Teil3_Konrad.pptx) · [als PDF](PL_05_Signalsteg_Teil3_Konrad.pdf)
- Folie 1 „Mietkonto gegen Chronik“: drei Zahlen (2022, 2025, 2025 laut Chronik), Rechentabelle, Befund
- Folie 2 „KI-Antwort geprüft“: Antwort KI / Stelle / Urteil, Screenshots 2022 und 2025, Stolperstein Dateiname
- Folie 3 „So haben wir KI eingesetzt“: letzte Folie, Zeile Teil 3 ausgefüllt, andere [eintragen]
