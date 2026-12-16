# Datenbindung – Konzept und Umsetzung

Stand: 2026-11-30 · Entwürfe im Design-Artifact: „Datenbindung: heute“, „Konzept: Datenbindung“,
„Vorschlag: Daten im Designer“, „Datenbindung: Phasen und Entscheidungen“.

## Befunde (Ist-Stand)

- [x] Engine: Platzhalter `{{pfad}}`, Ausdrücke (`$iif`, `$sum` …), `repeat.dataPath` mit Gruppen/Filtern, `visibleExpression`
      (`DesignLayoutPlanner`, `PvadExpressionEvaluator`).
- [x] Render-API `templates/render/async` ignoriert die Nutzdaten (`PvadJobProcessor` erzeugt nur ein Platzhalter-PDF).
- [x] Einzige Datenquelle beim Export: benutzerdefinierte Eigenschaften des Dokuments (`BuildPayload`).
- [x] Designer: `renderPreview` ungenutzt; kein Feldkatalog; keine Prüfung.
- [x] Widerspruch `expression`: Server = Wert, Designer-Renderer = Sichtbarkeit.
- [x] `binding` wirkt nur bei Datum (Modus Bindung) und E-Rechnung; Hinweistext im Daten-Tab entsprechend korrigiert.
- [x] Doku (DocsPage „Data Binding & Expressions“) verspricht Design+Daten-Render und gleiche Live-Vorschau.

## Entschieden (2026-11-30)

- [x] Schema und Beispieldaten leben im Dokument.
- [x] Vorschau-Ansicht rendert serverseitig; auf der Seite nur Platzhalter → Wert.
- [x] `binding` bei Text wird zu Platzhaltern migriert; `expression` = Wert (Server-Bedeutung).
- [x] Dokument-Eigenschaften nur noch unter `doc.…`.

## Daten je Sprache (Anforderung 2026-11-30, Entwurf „Datenbindung je Sprache“)

- [ ] Übersetzbare Felder im Schema (`text@lang`); Werte je Sprache, Rückfall Zielsprache → Standardsprache
      (wie `LocalizedPropertyResolver`).
      Stand 2026-12-15: Werte je Sprache und Rückfall sind umgesetzt (`DesignDataLanguage.Localize`, Test
      `TranslatedValues_FollowTheTargetLanguageAndFallBackToTheStandardLanguage`); das Schema kennt dafür `translatable`
      statt der Schreibweise `text@lang`. Ob `text@lang` noch gebraucht wird, ist eine offene Produktentscheidung.
- [x] Bindung je Sprache als Abweichung (`dataOverrides.<sprache>`), Anzeige auch in der Leiste „Sprachen“.
      Nachweis 2026-12-15: `DesignDataLanguage.ApplyOverride`, Test `PerLanguageDataOverridesReplaceTheBindingForThatLanguageOnly`.
- [x] Format folgt der Zielsprache (Datum, Zahl, Währung, Ziffern, Richtung); festes Format je Sprache als Abweichung.
      Nachweis 2026-12-15: Test `PlaceholderFormats_UseTheCultureOfTheTargetLanguage`; Kalenderdaten zeitzonenfest (R4).
- [x] Vorschau-Sprache schaltet Texte und Datenwerte; Prüfung je Sprache („AR: Übersetzung fehlt“).
      Nachweis 2026-12-15: `DesignLayoutPlanner.ValidateData` (`untranslated`), Test
      `ValidateData_ReportsMissingUntranslatedWrongTypeAndNonListSourcesForTheTargetLanguage`.
- [ ] API: `languages` und übersetzte Werte in **einem** Payload (entschieden; kein `payloadByLanguage`).
- [x] Entschieden: Bindung je Sprache wird jetzt mit umgesetzt (Phase 1).
- [x] Entschieden: fehlende Übersetzung → Wert der Standardsprache, mit Warnung/Diagnose.
- [x] Entschieden: übersetzte Eigenschaften ebenfalls unter `doc.…`; alte `{{KEY}}` werden migriert.

## Phase 1 – Grundlagen (umgesetzt 2026-11-30)

- [x] Server (Core): `DataSourceDto`/`DataFieldDto`/`DataSampleDto` in `PageSettingsDto.DataSource`, `ElementDto.DataOverrides`
      (`DataOverrideDto`), `RepeatDto.RowTemplateMode`; neue Felder werden nur geschrieben, wenn gesetzt (Fixture-Bytes unverändert).
- [x] Server: `DesignDataLanguage` – Bindung je Sprache (exakt, dann Basissprache), übersetzte Werte mit Rückfall Zielsprache →
      Standardsprache → erste Übersetzung, Formate `{{wert | date|number|currency|upper|lower[:arg]}}` in der Kultur der Zielsprache.
- [x] Server: `DesignLayoutPlanner` wendet Sprache, `doc.`-Werte (Dokument-Eigenschaften; alte Namen bleiben kompatibel),
      Formate und Ersatztext an; Tabellen mit `rowTemplateMode` wiederholen ihre Zeile je Eintrag (Kopf und Summenzeilen bleiben).
      Bestehende Tabellen-Wiederholung (ganze Tabelle) unverändert.
- [x] Server: PDF-Mapper wendet die Sprach-Bindung vor der Eigenschaften-Ersetzung an und bietet Eigenschaften und übersetzte
      Eigenschaften zusätzlich als `doc.NAME`.
- [x] Tests: `DataBindingLanguageTests` (7); Vollständigkeits-Fixture um die neuen Felder ergänzt. Export-/API-Testläufe vorher und
      nachher identisch (vorbestehende Fehler: fehlende native Lizenz u. a.; `LayoutTransform`-Fixture schon vorher rot).
- [x] Designer: Typen (`DataSource`, `DataOverride`, `repeat.rowTemplateMode`), `dataSource` im Export-Payload und im Entwurf.
- [x] Designer: `utils/dataBinding.ts` mit denselben Regeln (Auflösung, Formate, Prüfung je Sprache), Schema-Ableitung aus Beispielen
      (Listen `items[]`, übersetzbare Texte), Migration beim Öffnen (`{{NAME}}` → `{{doc.NAME}}`, leere Texte mit `binding` →
      Platzhalter); Eigenschaften werden als `{{doc.NAME}}` eingefügt; Zeichenfläche löst `doc.` auf und zeigt die Bindung der
      Vorschausprache; Designer-Renderer: `expression` = Wert, Sichtbarkeit über `visibleExpression`.
- [x] Leiste „Daten“ unter „Sprachen“: Beispieldaten (JSON, mehrere, aktiv), Feldkatalog (Typ, übersetzbar, fehlende Übersetzungen,
      Verwendung, frei), nicht im Schema benutzte Felder, Prüfung je Sprache mit „Zeigen“; Ziehen auf die Seite = Text mit Platzhalter,
      auf ein Element = binden.
- [x] Element → Daten: „Gilt für: Alle Sprachen / Nur XX“ (schreibt `dataOverrides`), Wertquelle Fester Text / Platzhalter / Ausdruck,
      Datenfeld einfügen, Format für alle Platzhalter, Ersatztext, Vorschau je Sprache, Wiederholen bzw. „Zeilen aus Liste“ mit
      Spaltenbindung, Bedingung, Abweichungen je Sprache; Hinweis und Umwandlung für alte `binding`-Texte.
- [x] Leiste „Sprachen“ zeigt eigene Datenbindungen je Sprache mit Zurücksetzen; Klick auf ein Element lässt „Daten“/„Sprachen“ offen.
- [x] Texte in sechs Sprachen; Tests `dataBinding.test.ts` (7), Browserfall „Data binding: …“. Typecheck, Jest 1218/1218,
      Browserfälle bestanden.
- [x] Offen in Phase 1: Feld-Umbenennung/-Typ ändern in der Leiste; Import eines JSON Schema.
      Abgleich 2026-12-15: in Phase 4 umgesetzt (siehe unten; `DataSourcePanel.tsx` `importSchema`/`onRename`/Typauswahl,
      `renameDataField` mit Undo in `SimplePvadSurface.tsx`, `fieldsFromJsonSchema` in `utils/dataBinding.ts`).
      Nachweis: Jest `dataBindingSchema.test.ts` 6/6 in beiden Worktrees.
- [x] Word-, HTML- und weitere Exporter nutzen den Planer und erhalten damit Sprach-Bindung, übersetzte Werte, Formate und
      `doc.`-Dokument-Eigenschaften.
- [x] Übersetzte Eigenschaften (`{{doc.KEY}}` aus den lokalisierten Eigenschaften) gelten für alle Exporter.
      Nachweis 2026-12-15: Test `TranslatedDocumentPropertiesResolveUnderDocForEveryExporter`. Gemeinsame Elemente
      (Kopf/Fuß) durchlaufen seit R3 dieselbe Datenverarbeitung (`SharedElementsFollowTheSameDataRulesAsPageElementsOnEveryPage`).

## Phase 2 – Vorschau mit Daten (umgesetzt 2026-11-30)

- [x] Server: `DataSourceDto.ApplySample` – der Planer nimmt das aktive Beispiel als Daten (Werte vor alten Eigenschaftsnamen,
      `doc` bleibt Dokumentwerten vorbehalten). Test `TheActiveSampleIsTheDataWhenTheDesignerAppliesIt`.
- [x] Designer: Ansicht „Werte / Platzhalter“ (Store `dataView`, je Sitzung); Export und Vorschau senden `applySample`
      passend zur Ansicht.
- [x] Seite zeigt Werte des aktiven Beispiels in der Vorschausprache (Platzhalter, Formate, Ausdrücke, Ersatztext);
      Bedingung „falsch“ → Element blass; Tabellen mit Zeilen aus Liste wachsen wie im Export; wiederholte Elemente zeigen
      weitere Einträge als blasse, nicht bearbeitbare Kopien; leere Liste → Element blass statt verschwunden.
- [x] Statuszeile: „Daten: <Beispiel>“, Umschalter Werte/Platzhalter, Anzahl Datenhinweise → öffnet die Leiste „Daten“.
- [x] Vorschau-Ansicht: mit Werten rendert der Server das PDF mit dem aktiven Beispiel und der Vorschausprache (wie der Export);
      währenddessen bzw. bei Fehler zeigt der Browser dieselben Werte mit Hinweis; Platzhalter-Ansicht rendert im Browser.
- [x] Prüfung zusätzlich auf Typfehler (Zahl/Währung/Datum-Format auf unpassendem Wert).
- [x] Tests: `dataBinding.test.ts` erweitert, Browserfall „Data preview: …“; Fehler behoben: Endlosschleife in der Vorschau
      durch Standardwert `sharedElements = []`. Typecheck, Jest 1218/1218, Browserfälle 63 bestanden / 39 übersprungen,
      Core-Tests 159/160 (einziger Fehler `LayoutTransform`, vorbestehend).
- [ ] Offen: Miniaturen der Vorschau zeigen Browser-Werte (nicht das Server-PDF); Server-Vorschau bei Lizenz-/Dienstfehler nur
      als Hinweis.

## Phase 3 – API-Render (umgesetzt 2026-12-01)

- [x] `PvadTemplateDataRendering` (WebApi): gespeicherten Entwurf oder Version lesen, Nutzdaten als Daten anwenden (derselbe Weg wie
      die Beispieldaten des Designers: `dataSource.applySample`), je angefragter Sprache vorbereiten, prüfen und rendern
      (eine Sprache → PDF, mehrere → ZIP mit `name-<sprache>.pdf`). Nutzdaten müssen ein JSON-Objekt sein.
- [x] Render-Job `templates/render/async`: statt Platzhalter-PDF echtes Rendern; neues Feld `languages` in Anfrage und Job;
      Version per Nummer oder Bezeichnung (neueste bei gleicher Bezeichnung); Datenhinweise je Sprache in `diagnostics.dataIssues`
      des Job-Status.
- [x] Synchroner Endpunkt `templates/render`: für Designer-Vorlagen der eigenen Organisation dasselbe Rendern, Sprachen per Query
      `languages`, Anzahl Hinweise im Header `X-Pvad-Data-Issues`; andere Vorlagen wie bisher.
- [x] Prüfung gegen die Daten (`DesignLayoutPlanner.ValidateData`): `missing`, `untranslated`, `type`, `list`; übersetzte
      Eigenschaften gelten als vorhanden. Kein stilles `{{…}}` mehr ohne Hinweis.
- [x] Doku (Designer-Doku „Data Binding & Expressions“): Datenquelle, `doc.`, Formate, Sprachen, `dataOverrides`, Tabellenzeilen,
      Render-API mit `languages` und Diagnosen; falsche Aussagen entfernt.
- [x] Tests: `TemplateDataRenderingTests` (4), Validierungstest im Core. Export-/API-Läufe vorher/nachher identisch.
      Der PostgreSQL-Test des Render-Jobs (`PVAD_RUN_POSTGRES_TESTS=1`) rendert jetzt wirklich und braucht wie alle Export-Tests
      eine native Lizenz – hier ohne Lizenz nicht grün; die Assertion nennt jetzt den Fehlergrund.
- [x] Schema-Typprüfung in Phase 4 nachgezogen (siehe unten).
- [ ] Offen: SDK-Beispiele noch nicht angepasst.

## Phase 4 – Komfort

- [x] Format je Platzhalter (`{{wert | format}}`) gleich in Designer und Server. Daten-Tab: bei mehreren Platzhaltern ein Format
      je Platzhalter (`formatOf`/`withFormatFor`); neu eingefügte Datumsfelder bekommen `| date` (`suggestedFormat`).
- [x] Mehrere Beispiele (seit Phase 1), Dokument-Eigenschaften unter `doc.` (seit Phase 1).
- [x] JSON-Schema importieren (draft 7/2020-12, lokale `$ref`, `anyOf`/`oneOf`, `format: date`, `x-pvad-translatable`,
      Beispielwerte aus `examples`/`default`/`const`/`enum`) und exportieren (`jsonSchemaOf`); ohne Beispiel wird eines aus dem
      Schema erzeugt.
- [x] Felder im Daten-Panel bearbeiten: Name (benennt Schema, alle Beispiele, Platzhalter, Bedingungen, Ausdrücke,
      Sprach-Overrides, Listen und Einträge wiederholter Elemente um; Text und Zeichenketten bleiben), Typ, entfernen.
      Ein Undo-Schritt „Datenfeld umbenennen“.
- [x] Prüfung gegen die Feldtypen des Schemas: Designer (`fitsType`, `validateData` inkl. `list`) und Server
      (`DesignDataLanguage.FitsType` in `ValidateData`) gleich.
- [x] Übersetzte Dokument-Eigenschaften unter `doc.` (und bare Namen) in allen Exportern über `DesignLayoutPlanner.BuildPayload`
      (Word, ODT, HTML, SVG, Markdown), nicht nur im PDF-Mapper; „eigene“ Eigenschaften nur in ihrer Sprache.
- [x] Korrektur aus Phase 1: Nur echte Sprachcodes machen einen übersetzten Wert (`IsLanguageKey` / `isKnownLanguage`);
      `{ "net": 100, "vat": 19 }` bleibt ein Objekt.
- [x] Doku Abschnitt 7 „Fields and JSON Schema“.
- [x] Tests: Jest `dataBindingSchema.test.ts` (6), Core-Tests (Typprüfung, `FitsType`, `doc.`-Eigenschaften, Sprachschlüssel),
      Playwright-Datentest um Umbenennen, Typ und Schema-Import erweitert.
- [ ] Offen: SDK-Beispiele; Prüfung über alle Beispiele statt nur das aktive.
