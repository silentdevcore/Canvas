# PVADE 2.0.0 – Release-Entwurf

Stand: 2026-12-09. Entwurf zur Prüfung; nicht veröffentlicht, keine Produktionsfreigabe.
Die Version 2.0.0 ist auf dem isolierten Branch `release/prepare-v2.0.0` lokal vorbereitet.
Das ändert weder den veröffentlichten Stand noch erteilt es eine Produktionsfreigabe.

## Versionsentscheidung

Die Release-Vorschau berechnet 2.0.0 aus dem höchsten ausstehenden Semantic-Version-Impact: `major`.
Grundlage sind unter anderem die Fragmente `native-account-capability-enforcement`,
`native-personal-license-ownership`, `server-license-issuer-separation`, `pvad-technical-namespace-rename`
und `pvad-xml-export-envelope`. Dies ist keine reine Designversion: Integrationen, Lizenzclients und
Konfiguration können Anpassungen benötigen. Die Versionsnummer bestimmt keinen Verkaufspreis.

## Vorgeschlagene Kurzbeschreibung

PVADE 2.0 verbindet einen erweiterten Dokument-Designer mit überarbeiteten Produktwebsites,
übersichtlicher Dokumentation und verbesserten Account- und Admin-Arbeitsbereichen.
Überarbeitete Lizenz- und Integrationsverträge machen bei bestehenden Einbindungen eine gezielte
Umstellungsprüfung erforderlich.

## Für Anwender

- **Designer:** Konfigurierbare Bereiche für Elemente, Seiten und Ebenen, verschachtelte Gruppen,
  Gruppentransformationen, Hilfslinien, Einrasten sowie benannte Undo-/Redo-Schritte erleichtern die Arbeit
  an umfangreichen Dokumenten. Formen erhalten durch den Container-Vorschlag keine beliebigen Kindobjekte.
- **Code und E-Rechnungen:** Überarbeitete Arbeitsbereiche, Wiederherstellung von Codeentwürfen und getrennte
  Abläufe zum Erstellen, Prüfen und Anhängen elektronischer Rechnungsdaten.
- **Dokumentation:** Kapitelansicht, bestehende Sprungziele und eine Suche, die genaue und am Titelanfang
  passende Ergebnisse vor allgemeineren Treffern zeigt.
- **Websites:** Einheitliche Marken und Navigation; klarere Produkt-, Kontakt- und Supporteinstiege.
- **Account und Admin:** Gruppierte Navigation und mobile Menüs, kontextgebundene Dashboard-Daten sowie
  Hinweise mit Wiederholmöglichkeit bei technischen Abruffehlern. Fehlende Teilwerte werden nicht als
  vollständige Mail-Gesamtsumme dargestellt.
- **Beispiele:** Die Demo-Seite kennzeichnet illustrative Daten ausdrücklich. Eine vollständige öffentliche
  Live-Demo mit echter PDF-Erzeugung ist weiterhin ein separates Konzept.

## Für Entwickler und Betreiber

- Produkt-APIs benötigen ein authentifiziertes, berechtigtes Konto. Produktrechte, Rollen und native
  Bibliothekslizenzen sind getrennt zu prüfen.
- Native Verarbeitung benötigt passende signierte Produkt- beziehungsweise Providerrechte. Ein
  Benutzerabonnement allein ersetzt nicht die benötigte native Lizenz im Server oder Code-Worker.
- Persönliche native Lizenzen können direkt einem Nutzer gehören. Integrationen müssen persönliche
  Eigentümerschaft zusätzlich zur Organisationseigentümerschaft berücksichtigen.
- Kundensysteme prüfen Serverlizenzen mit öffentlichen Schlüsseln. Die Ausstellung benötigt einen
  separat eingerichteten und ausdrücklich aktivierten Aussteller.
- Kostenlose native Registrierungslizenzen sind auf drei Kalendermonate begrenzt und enden ohne Kulanz.
  Lizenzleser müssen die signierte strikte Ablaufregel unterstützen. Die Testversion ist davon getrennt.

## Umstellung bestehender Installationen

Vor einer Installation sind insbesondere folgende Punkte anhand der aktuellen technischen Anleitungen zu prüfen:

1. Datenbank, geschützte Daten und vorhandene Schlüsselablagen sichern; Schlüssel nicht ersetzen oder neu erzeugen.
2. Aktuelle technische Namen für Bibliotheken, Routen, Cookies, Header, Konfiguration und Projektdateien übernehmen.
3. Den dokumentierten Ablauf zur Reprotektion geschützter Daten prüfen und erforderliche Wartungsschritte mit
   dem Betreiber durchführen. Historische Kompatibilitätsbeschreibungen sind keine aktuelle Alias-Zusage.
4. Nutzer erneut anmelden und Account-, Organisations- und Providerrechte für die verwendeten Abläufe prüfen.
5. Lizenzclients und Aussteller an die aktuellen Eigentümer- und Signaturverträge anpassen.
6. XML-Verbraucher gegen den aktuellen Dokumentwurzel-Vertrag prüfen; keine nicht verifizierte Zusage zu alten
   Exportwegen übernehmen.
7. Eigene Konfiguration, Deployment-Bindings und Monitoring-Abfragen gegen die aktuellen Namen prüfen.
8. Native Projektdateien, Import/Export und fachliche Ausgaben mit eigenen nichtproduktiven Beispielen testen.

Weiterführend: [technische Umstellung](../pvad-rename-migration-notes.md),
[native Lizenzierung](../native-library-licensing.md),
[Bibliotheksaktivierung](../guides/PVAD.Native-Library-Activation.md).

## Redaktionelle Kurzfassung

Die 29 zuvor widersprüchlichen Fragmenttexte wurden abgeglichen; der Vergleich ist in
`pvad-2.0.0-release-summary-review.json` dokumentiert. Die öffentliche 2.0.0-Kurzfassung
steht in `product-metadata/release-notes/2.0.0.json` und umfasst fünf Hauptpunkte.
Die ausführlichen Arbeitsinformationen bleiben intern beziehungsweise in der Git-Historie.
Alle inkompatiblen Quellfragmente sind dem verlinkten Umstellungshinweis zugeordnet.
Die endgültige Release-Prüfung muss insbesondere Migration, native Einschränkungen und
Produktionsgrenzen berücksichtigen; kurze Texte ersetzen diese Prüfung nicht.

Regeln und Umsetzung: `docs/plans/pvad-concise-release-publication.md`.

## Prüfstand und offene Freigaben

- Die zuletzt unabhängig geprüften Account-/Admin-Korrekturen bestehen mit 82 Browserfällen und sechs Skips;
  114 Node-Tests, Account-Typecheck und beide Builds bestanden.
- Zuvor wurden Company, Dokumentation und Demo geprüft. Das ist keine erneute Gesamtprüfung des endgültigen
  Release-Commits und keine Firefox-/WebKit-Abnahme.
- Der zuvor offene Browser-Speicherkatalog-Befund ist korrigiert; alle 93 Company-Tests bestehen.
  In der nativen ImageAnalysis-Suite bleiben im letzten Remote-Lauf 40 Fehler unter Linux, 27 unter Windows und
  drei unter macOS bei jeweils 181 Tests offen. Daraus folgt keine vollständige native Produktfreigabe.
- Die Pflichtprüfungen von PR #218 müssen erfolgreich abgeschlossen sein. Dessen Freigabe allein ist noch
  keine Release- oder Produktionsfreigabe.
- Cloudanbieter, Produktionsschlüssel und Produktionsbereitstellung bleiben zurückgestellt.
- Spreadsheet- und XLS-Entscheidungen werden durch diesen Release-Entwurf nicht freigegeben.

## Abschluss vor einer Veröffentlichung

1. Den Release-Vorbereitungsbranch auf den tatsächlich integrierten Stand von `develop` bringen.
2. Die geprüfte Kurzfassung, Umstellungshinweise und aktuellen Testnachweise im Release-PR prüfen.
3. Die gemeinsamen Frontend-/API-Buildinformationen einschließlich Release-Inhalt abgleichen.
4. Offene Plattform-, native und Produktionsfreigaben separat behandeln. Noch kein Tag,
   keine GitHub-Veröffentlichung und kein Deployment aus diesem Entwurf erzeugen.
5. Die stabile Integration von `develop` nach `main` separat zur Veröffentlichung freigeben.
