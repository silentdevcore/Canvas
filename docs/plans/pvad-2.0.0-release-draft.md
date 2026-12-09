# PVADE 2.0.0 – Release-Entwurf

Stand: 2026-12-09. Entwurf zur Prüfung; nicht veröffentlicht, keine Produktionsfreigabe.
Die Produktversion bleibt bis zur eigentlichen Release-Vorbereitung nach dem Merge bei 1.1.0.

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

## Noch erforderliche redaktionelle Prüfung

Die automatische Vorschau enthielt bei der ersten Auswertung 397 ausstehende Fragmente, einschließlich interner
Einträge. Das ist keine Liste von 397 freigegebenen Neuerungen. Interne Fragmente gehören nicht in öffentliche
Release Notes. Einige ältere Texte beschreiben Übergangskompatibilität, die laut aktueller Umstellungsanleitung
bereits zurückgenommen wurde. Diese Aussagen vor Übernahme in den Release-Eintrag mit dem tatsächlichen Code
abgleichen und konsolidieren.

Insbesondere Zusagen zu Alias-Unterstützung, alten Exportwegen, abgeschlossener Lizenzabdeckung, PDF-Konformität
und Produktionsbetrieb nicht ungeprüft aus älteren Fragmenten übernehmen. Dieser Entwurf hebt die wesentlichen
Themen hervor und ersetzt nicht die abschließende Prüfung aller zu veröffentlichenden Aussagen.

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

## Abschluss nach dem Merge in develop

1. Auf dem aktuellen `develop` einen isolierten Release-Vorbereitungsbranch erstellen.
2. Release-Fragmente mit dem aktuellen Code abgleichen und veraltete beziehungsweise widersprüchliche Texte klären.
3. Den Dry Run erneut ausführen. Wenn `major` bestätigt bleibt, die Vorbereitung ausdrücklich mit
   `--confirm-major` ausführen; erst dabei Version und Manifest synchronisieren.
4. Release-Eintrag, Dokumentationsverweise, Umstellungshinweise und die erzeugten Frontend-/API-Buildinformationen
   prüfen. Noch kein Tag, keine GitHub-Veröffentlichung und kein Deployment aus diesem Entwurf erzeugen.
5. Die stabile Integration von `develop` nach `main` mit dem passenden Release-Label und erfolgreicher
   Prüfung separat zur Veröffentlichung freigeben.
