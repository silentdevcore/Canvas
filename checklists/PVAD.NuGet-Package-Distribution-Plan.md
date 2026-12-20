# PVADE NuGet SDK – Distribution und Implementierung

Stand 19.12.2026 · Branch `feature/nuget-package-distribution` · Ausgangscommit `db18d735`

## 1. Produktentscheidung und Definition of Done

Das öffentliche SDK bietet ausschließlich Dokumenterstellung als .NET-Bibliotheken. Import, Migration, Image Import, OCR, allgemeine Konvertierung, Viewer, CodeWorker und visuelle Bearbeitung verbleiben in Designer und Server. Bildinhalte, Schrift-Shaping und Grafikverarbeitung innerhalb der Generatoren bleiben unterstützt. Die Serverarchitektur und bestehende separate Lizenzrechte bleiben erhalten.

| Kundenpaket | Umfang | Native Produktberechtigung |
|---|---|---|
| PVAD.Pdf | PDF erstellen, PDF/A, PDF/UA, E-Rechnung generieren und enthaltene Autorenfunktionen | pdf; vorhandene funktionsbezogene Grants zusätzlich beachten |
| PVAD.Word | DOCX erstellen, bestehende Autoren-/Signaturfunktionen soweit lizenziert | word |
| PVAD.Spreadsheet | XLSX, Tabellen, Formeln, Berechnungen, CSV/TSV als Spreadsheet-Funktion | spreadsheet |
| PVAD.Generator | Kompatibles Bundle aus PDF, Word und Spreadsheet | jeweilige Rechte aus der geladenen Lizenz |

Vier **kundenorientierte Installationspunkte**; technisch notwendige, gemeinsam versionierte Supportpakete sind zulässig. Installation oder transitive Abhängigkeiten erteilen keine Lizenz. Keine neue allgemeine Import- oder Konvertierungsfassade in den SDK-Paketen. In Spreadsheet notwendige bestehende Workbook-IO und in E-Invoice notwendige Validierungsfunktionen separat auf den ausdrücklich vorgesehenen Autoren-Workflow und die bestehende Berechtigung prüfen. Die in C geprüfte SDK-Create-Grenze wird in E erneut an den geschützten Paketen nachgewiesen.

.NET 10 LTS ist das erste Target (`net10.0`, aktuelle gepatchte Runtime, gegenwärtiger Repo-Mindeststand 10.0.16). .NET 11 als Kompatibilitätsprüfung, keine neuen Targets .NET 8, .NET Framework oder .NET Standard. P0 Windows x64, Linux x64 und macOS ARM64; P1 Linux ARM64, Windows ARM64 und macOS x64. Historische macOS-Intel-Paketprüfungen ersetzen keine ARM64-Abnahme. Docker Linux als eigener Consumer-Ausführungsweg. Siehe [Microsoft .NET Support Policy](https://dotnet.microsoft.com/en-us/platform/support/policy).

Fertig bedeutet: Installationsgraphen getrennt, notwendige Runtime-Dateien vorhanden, alle angebotenen APIs mit korrekten Produktrechten abgesichert, Paketidentität und Assembly-Kompatibilität nachgewiesen, Plattformmatrix und unabhängige Consumer-Szenarien bestanden, Lizenz-/Notices/SBOM und reguläre Hersteller- sowie Publisherfreigabe vorhanden. Erst dann freigegebene stabile Pakete veröffentlichen.

## 2. Phase 1 – aktuelle Architektur und verbindliche Zielrichtung

### Ausgangsprojektgraph vor B (19.12.2026)

Die rekursive Auswertung aller ProjectReference-Einträge sowie die vorhandene `validateProjectClosure`-Prüfung bestätigen:

| Einstieg im aktuellen Quellcode | Projektabschluss | Direkte und aus Projektgraphen geerbte NuGet-Referenzen (Auszug) |
|---|---|---|
| PVAD.Pdf (Engine) | 2: Licensing, Pdf | HarfBuzzSharp 14.4.0.100, HarfBuzzSharp.NativeAssets.Linux, Unicode.Bidi 0.4.0, Cryptography.Pkcs 10.0.16 |
| PVAD.Infrastructure.Pdf | 4: Core, Licensing, Pdf, Infrastructure.Pdf | zusätzlich SkiaSharp 3.119.2, NodaTime 3.3.7 |
| PVAD.Infrastructure.Word | 3: Core, Licensing, Infrastructure.Word | OpenXml 3.5.1, QRCoder 1.8.1, ZXing.Net 0.16.9, Cryptography.Xml 10.0.16, NodaTime |
| PVAD.Infrastructure.Spreadsheet | 5: Core, Domain, Application, Licensing, Infrastructure.Spreadsheet | ClosedXML 0.105.1, OpenXml 3.5.1, NPOI 2.8.0, Microsoft.Build.Tasks.Git (PrivateAssets), Cryptography.Xml, NodaTime |
| PVAD.Generator | 9: Vereinigung aller oben genannten Projekte plus Generator | alle Generatorabhängigkeiten, einschließlich NPOI |

Der statische Projektabschluss ist damit bewiesen. Das ist kein tatsächlicher restaurierter Consumer-Paketgraph und keine Aussage über alle transitiven Drittanbieter oder RID-Dateien.

Die vorhandenen Fassaden befinden sich in `src/Generation/PVAD.Generator`: Pdf.cs, Word.cs, Spreadsheet.cs, EInvoice*.cs und PvadPdfCodeBuilder.cs. PDF/E-Invoice verwenden Pdf und Licensing. Der Word-Einstieg verwendet Core und Infrastructure.Word, Spreadsheet verwendet Infrastructure.Spreadsheet. PvadPdfCodeBuilder baut neutrale Design-DTOs für den vertrauenswürdigen Host; er besitzt selbst keine Ausführungs- oder Rendererberechtigung. Die Trennung ist folglich auf Projektebene realistisch, erfordert aber API-/Assembly-Kompatibilität.

Die Schutzprofile vor B in `tools/native-licensing/joint-package-rehearsal.mjs` deckten 9, 13, 15 bzw. 53 Assemblies ab. Für das SDK war der Generatorgraph der Ausgangspunkt. Der erweiterte interne Designer-/Server-Test bleibt ein separates Rehearsal. Historische Paket-Rehearsals sind keine Freigabe einer neuen Paketstruktur.

### Zielarchitektur für Phase 2

1. Drei getrennte Fassadenprojekte mit den bestehenden öffentlichen Typen Pdf, Word und Spreadsheet im Namespace PVAD.Generator. PDF-Fassadenprojekt enthält PDF-/E-Invoice-Autorenfunktionen; PDF-Code-DTO-Typen müssen bei der Zuordnung auf bestehende Aufrufer und Lizenzgrenzen geprüft werden. Keine zyklischen ProjectReferences.
2. PDF-Engine behält Assemblyname `PVAD.Pdf.dll`. Da der Kunden-Paketname bereits PVAD.Pdf lauten soll, muss die Engine als technische Abhängigkeit unter eigenständiger PackageId (Vorschlag `PVAD.Pdf.Engine`) verpackt werden. Produktfassade unter `PVAD.Pdf`, Assembly `PVAD.Generator.Pdf`. Analog `PVAD.Word` / `PVAD.Generator.Word` und `PVAD.Spreadsheet` / `PVAD.Generator.Spreadsheet`. Paket-IDs und Assembly-Namen ausdrücklich getrennt im Katalog verwalten.
3. `PVAD.Generator.dll` bleibt die Kompatibilitätsassembly mit TypeForwardedTo für verschobene öffentliche Typen und Paketabhängigkeiten auf alle drei Fassaden. Bestehende Quellaufrufer und bereits kompilierte Consumer einschließlich CodeWorker/API prüfen; keine API-Änderung ohne bewusst dokumentiertes Release- und Migrationsverhalten.
4. `PVAD.Core`, `PVAD.Licensing`, erforderliche `PVAD.Infrastructure.*` sind technische PackageDependencies. Domain und Application werden im aktuellen SDK-Graph nicht benötigt. Jede einzelne Assembly wird exakt einmal pro Release ausgeliefert, keine DLL-Kopie in Bundles. Pack-Profil, PackageId-Zuordnung, Nuspec-Abhängigkeiten, Support-Artefakte, Public-API-Checks und XML-Dokumentation entsprechend anpassen.
5. Import-, Migrations-, Worker- und Serverprojekte dürfen in keinem öffentlichen SDK-Paketgraphen erscheinen. Historische Designer-Profile und deren Schutz weiterhin separat prüfen. NPOI wird aus allen vier SDK-Graphen ausgeschlossen. XLS bleibt bis zur gesonderten Lizenz- und Produktentscheidung zurückgestellt.

Die vorgeschlagenen Package IDs sind noch auf Namensrechte und Verfügbarkeit zu prüfen. Die produktive Paketgrundlage ist VERSION, nicht eine frei gewählte historische Beispielversion. Separate, nachvollziehbare lokale RC-Versionen im Feed verwenden.

### Sicherheit und offene technische Grenzen aus Phase 1

- P0: `PVAD.Pdf` als vorhandene Assembly und historisches PackageId kollidiert mit gewünschter Kundenprodukt-ID. Typweiterleitungen und alte Paketconsumer werden bewusst geprüft. Falls eine bereits ausgelieferte API eine inkompatible Umstellung erfordert, Major-Fragment und Upgrade-Anleitung vor Freigabe.
- P0: Der gemeinsame Generator zieht alle Produkte einschließlich NPOI. Einzelprodukt-Restore muss den Zielgraph beweisen; reine Namespacetrennung genügt nicht.
- P0: Licensing und PDF enthalten InternalsVisibleTo-Einträge, darunter Test-, Issuer-, WebApi- und Importer-Assemblies. Historische Probe erwartet sogar Friend-Metadaten. Produktions-SDK-Friends auf tatsächlich nötige, überprüfte Assembly-Identitäten beschränken. Unsignierte Namensgleichheit als Angriffsszenario testen. Strong-Name-Identität und Zugriffsschutz getrennt von Paket-/Lizenzsignatur behandeln; Strong Names sind kein Manipulationsschutz. Keine Test- oder Issuer-Friends in veröffentlichten SDK-Binaries; Designer-intern notwendige weitergehende Zugriffe in separatem geeigneten Build berücksichtigen, ohne doppelte inkompatible Lizenzinstanzen zu erzeugen.
- P0: Native Lizenzregister enthält derzeit keine Herstellerkeys. Ausschließlich synthetische isolierte Tests bis zur tatsächlichen genehmigten Herstellung. Private Signierschlüssel und Paket-Signaturschlüssel getrennt verwalten.
- P0: NPOI 2.8.0 Binary-EULA und zukünftiger XLS-Scope bleiben unentschieden. Der erste SDK-Kandidat wird ohne NPOI und XLS entwickelt. Die Freigabe der tatsächlichen SDK-Abhängigkeiten bleibt erforderlich. Siehe [NPOI-Entscheidung](PVAD.NPOI-License-Decision.md).
- P1: SkiaSharp Linux NativeAssets ist heute zusätzlich in einigen Consumer-/Testprojekten eingetragen, nicht automatisch in jedem produktiven Paketgraphen. NativeAssets pro Zielfeld und RID aus dem konkreten Restore bestimmen; erforderliche Linux-Dateien im echten Paketverbrauch testen. HarfBuzz-NativeAssets, Schriften, ICC-Profile und Lizenzdateien prüfen. OCR-Sprachmodelle, Tesseract und OCR-Worker werden nicht verteilt.
- P1: Historische Windows-Raster-Reproduzierbarkeit, Plattform-/Fuzz-/PDF-Trust-Abnahmen und Native-Asset-Provenienz sind getrennte Nachweise. Kein pauschales Übertragen historischer Pass-Zahlen auf den neuen Graph.
- P1: Spreadsheet- und PDF-Autoren-APIs enthalten potenziell Lese-/Analysefunktionen. Öffentliche API-Inventur muss unterscheiden, was für Dokumenterstellung benötigt wird und was allein dem Designer vorbehalten ist. Bestehende geschützte Funktionen niemals allein durch Packaging unkontrolliert umklassifizieren.

### Phase-1-Abnahme

- [x] 4/4 Projektgraphen mit bestehendem Validator verifiziert (PDF-Renderer 4, Word 3, Spreadsheet 5, Generator 9 Projekte).
- [x] Paket-Rehearsal-, Native-Assets- und Plattform-Vertragstests 37/37 erfolgreich. Dokumentationsprüfung 194/194 und Versionsprüfung erfolgreich.
- [x] Paket-ID-Konflikt, Lizenz-Friends, NPOI, Runtime-Assets und API-Grenzen dokumentiert.
- [x] Zielstruktur und Kompatibilitätsstrategie für Phase 2 festgelegt.
- [x] Tatsächliche Projekt-Restore- und Assembly-Graphen der neuen Fassaden in B und C verifiziert; externe NuGet-Consumer folgen in E.

## 3. Arbeitspakete, Abnahmekriterien und Prioritäten

| Phase | Implementierung | Abnahmekriterium |
|---|---|---|
| A / 1 | Architektur- und Projektgraphanalyse, Bestandsaufnahme vorhandener APIs, Testwerkzeuge und Freigabegates | statisch abgeschlossen wie oben; neue Consumer-Graphen in B |
| B / 2 | Modulare Fassaden, Paket-IDs, kompatibler Generator, gemeinsame technische Abhängigkeiten | Solution und bestehende Aufrufer bauen; nur benötigte Projekte pro Einzelprodukt; alte Binärconsumer mit Forwarders testen |
| C / 3 | SDK-API-Review: einheitliche Einstiege, Eingaben, Fehler, Ownership, Cancellation, Disposal, dokumentierte Formatgrenzen | öffentliche API-Baseline, API-Dokumentation, unabhängige C#-Consumer; keine unbeabsichtigten Import-/Serverfunktionen |
| D / 4 | Produktgrant-Matrix, gemeinsame Verification, Schutz kritischer Pfade, Friend-Audit, Obfuscation und Lizenz-Binärschutz | Fehl-/Falsch-/Ablauf-/Widerrufs-/Produktgrenzen, interne Fortsetzungen, Providertrennung, Reflection/impersonation und gemeinsame Installation geprüft |
| E / 5 | Geschützten Pack-Workflow aus bestehendem Rehearsal ableiten, vier Kundenpakete und Supportpakete | vollständige Nuspec-Graphen; keine ungeschützten DLLs, doppelte Assemblies, Worker, Testkeys, Source/PDB/Maps oder Designerpakete; lokale Offline-Installation |
| F / 6 | Third-Party-/Runtime-Asset-Inventar, SBOM, Lizenznachweise, NPOI/XLS-Entscheidung, Fonts/ICC und Datenquellen | je tatsächlichem Releasepaket dokumentierte Drittanbieter-/Native-Asset-Vertriebsfreigabe oder explizit blockiert |
| G / 7 | Plattform-, Consumer-, Sicherheits-, Performance- und Ressourcenprüfungen | konkrete Matrix je Releasecandidate; P0-Kombinationen erfolgreich für zugesagten Umfang; P1 erst nach Nachweis anbieten |
| H / 8 | API-XML, README, NuGet-Metadaten, Beispiele, Website und SDK-Dokumentation | alle Examples aus frischen Paketconsumer-Projekten ausgeführt, klare Lizenz-/Runtime-/Supportgrenzen |
| I / 9 | Reproduzierbarer Releasebuild, Herstellerkeys, Paketcode-Signing, SBOM, Publisher-Workflow | genehmigter Trust, Schlüsselkustodie, Signatur und Hashprüfung, Wiederherstellung/Rotation; Freigabe durch zuständige Stellen |
| J / 10 | Privater Testfeed, Abnahme und anschließende freigegebene NuGet.org-Veröffentlichung | exakt geprüfte und signierte Pakete, sichere Veröffentlichung, Upgrade von voriger Version, Support-/Rollback-Prozess |

- [x] A – Architektur und Ausgangsgraphen.
- [x] B – Modulare Fassaden und technische Paketgraphen; Create-API-Grenze in C.
- [x] C – SDK-API-Review und Create-Grenze (lokaler Quellprofil-Nachweis).
- [x] D – Lizenz-/Sicherheitsgrenzen und geschützte Assemblies (lokale synthetische Abnahme).
- [x] E – lokale geschützte Paketproduktion und unabhängige Offline-Consumer (synthetische Abnahme).
- [x] F – Technische Drittanbieter-/Runtime-Inventarisierung; Vertriebsfreigabe ausdrücklich blockiert.
- [ ] G – Plattform-/Consumer-Abnahme.
- [x] H – Beispiele und Dokumentation (technische Kandidatenabnahme).
- [ ] I – reguläre Schlüssel und Release-Signierung.
- [ ] J – private und öffentliche Distribution.

## 4. Lizenz und Schutz

Die vorhandenen signierten nativen Produkte pdf, word, spreadsheet bleiben maßgeblich. Der Bundle-Grant setzt sich aus den tatsächlichen Einzelrechten zusammen. Free-Launch-Vertrag laut [Manufacturer Setup](../operator-docs/PVAD.Native-Manufacturer-Setup.md): nach verifizierter Registrierung, Subscription-Lizenz drei Kalendermonate, kein Grace-Zeitraum, kostenlose Verlängerung auf ausdrücklichen Antrag am Ablauf, unabhängige Offline-Verifikation. Kein automatisches Weitervertriebsrecht. Kommerzielle Konditionen und Multi-User-Aktivierung sind später eigenständig zu entscheiden.

- Lizenz vor Engine-Nutzung ausdrücklich über bestehende PvadLicense.LoadFromFile/Stream laden. Genaue Aktivierungs-API und kundenseitige Fehlercodes anhand der veröffentlichten Implementierung dokumentieren.
- ECDSA-P256-Signaturen, Key-ID, Ablauf, signierter Produkt-/Feature-Scope, Widerruf und Lizenzwechsel prüfen. Externe Consumer erhalten nur verifizierbare Lizenzdatei und öffentliche Trust-Keys. Kein Private Key in SDK, CI-Paket oder Supportbundle.
- Bestehende Autorisierung am öffentlichen Engine-Einstieg und zulässige interne Fortsetzung bewahren. Lizenzprüfung nicht nur in der Fassade. Den gemeinsamen Lizenzzustand bei mehrfacher Installation, parallel laufenden Operationen, LoadFromStream, Ersetzen/Widerruf, benutzerdefinierten Callbacks und Rollback prüfen.
- Obfuskierung zusammenhängender Assemblies, öffentliche Typnamen, API- und Reflection-Kompatibilität, JSON und native Interop erhalten. Ursprüngliche und geschützte Ausgabe vergleichen. Zugriffe auf interne License-Authority, Friends und Reflection im Threat Model untersuchen. Offline ausgeführter Managed Code ist grundsätzlich manipulierbar; keine absolute Manipulationssicherheit versprechen.
- Reguläre Herstellertrust-/Schlüsselbereitstellung hängt von freigegebener Custody ab. Hosting-Entscheidung bleibt gemäß bestehender Owner-Deferral offen. Technische Entwicklung erfolgt weiterhin unabhängig mit isolierten synthetischen Schlüsseln.
- NuGet-Pakete separat mit gültigem Code-Signing-Zertifikat und vertrauenswürdigem RFC-3161-Zeitstempel signieren und verifizieren. Kein Schlüsselmaterial in Git. SDK-Assemblyidentität, NuGet-Paketintegrität und Herstellerlizenz sind drei verschiedene Schutzmechanismen.
- Reservierung des PVAD.*-Präfixes, Publisher-Berechtigungen, minimale zeitlich begrenzte Publishing-Credentials, kontrollierte Promotion des exakt geprüften Pakets. Restore-Test mit Package Source Mapping, frischem Cache und Signaturprüfung. Quellen: [NuGet Signing](https://learn.microsoft.com/nuget/create-packages/sign-a-package), [Prefix Reservation](https://learn.microsoft.com/nuget/nuget-org/id-prefix-reservation), [Supply Chain Security](https://learn.microsoft.com/nuget/concepts/security-best-practices).

## 5. Release- und Testmatrix

| Prüfbereich | Pflichtnachweis |
|---|---|
| Restore/Graph | pro Einzelpaket und Bundle frisches net10.0 Console-Projekt; mehrere Pakete gemeinsam; exakt eine Version jeder technischen Komponente; vollständige aufgelöste direkte/transitive Liste; keine Importer-/Migration-/OCR-/Worker-/Serverpakete; PDF und Word kein NPOI |
| API | aktuelle Quellbeispiele, bereits gegen vorherige Assembly kompilierte Probe, TypeForwarder, öffentliche Typen/Methoden/Enums, Ressourcen, DTOs und Reflection; ggf. Major-Migration |
| Native RIDs | Windows x64, Linux x64, macOS ARM64 P0; P1 separat. Installation aus Feed, native Grafik/Shaping, Fonts, ICC, Sprachen, AR/RTL, komplexe Texte, ohne Repository-Pfade. Consumer-Publish und Docker-Ausführung. .NET 11 Kompatibilität separat dokumentieren |
| PDF | Layout, Bilder, Fonts, Tabellen, PDF/A, PDF/UA, E-Rechnung; externe Validatoren und manuelle Accessibility-Nachweise; Signaturen/Verschlüsselung nur freigegebener Umfang |
| Word | DOCX-Autorenworkflow, Layout, Tabellen/Bilder, OpenXML-Validierung und unabhängiger Viewer; Signatur soweit angeboten |
| Spreadsheet | XLSX-Erstellung, Formeln, Zahlen-/Zeit-/Währungsformate, große Workbooks und CSV; XLS erst nach Freigabe; keine ungewollte allgemeine Importfunktion |
| Lizenz | fehlt, falsch, malformed, manipuliert, falscher Hersteller, abgelaufen, vor Gültigkeit, falscher Grant/Scope, revoked, Renewal, concurrent replacement, offline; direktes Engine-API, Fassade, Callback, öffentliche DTO-/Operationstrennung |
| Sicherheit | Fuzz-/Regression-Korpora für öffentlich verarbeitete Eingaben, Limits und Ressourcenfreigabe, untrusted Inputs, Friends-/Authority-Zugriff, Paketinhalt und Scan auf Secrets/Test-/Issuer-Artefakte |
| Performance | reproduzierbare Durchsatz-, Latenz-, Peak-Memory- und Allokationsbaseline: klein/mittel/groß, Fonts/Bilder, Seiten/Tabellen; parallele Erzeugung und unabhängige Dokumente. Schwellen anhand gemessener Ausgangsbaseline vor Optimierung festlegen; keine unbelegten Vergleichswerte |
| Thread-Safety | dokumentieren, welche Instanzen geteilt werden dürfen; parallele unabhängige Dokumente, Streams, Disposal, Cancellation, Fehlerpfade; Lizenzzustand bleibt konsistent |
| Integration | Console, ASP.NET Core und Worker Service; Linux-Container; tatsächlicher NuGet-Restore, Build, Publish, Ausführung, Update, Support-/Fehlerdiagnose ohne private Maps |
| Dokumentation | je Engine Startbeispiel mit Lizenzinit, Resultat generieren, speichern und prüfen; NuGet-README, API XML, Paket-Hilfe, Logo, Produkt-/Lizenzumfang, klarer Supportstatus und Website; Tests aus Paketconsumer statt Projektverweisen |
| Distribution | Paket- und Dependency-SBOM samt exakter Hashes und Notices, native RID-Provenienz, signierte Pakete, reproduzierbare Version, sicherer lokaler/privater Feed, unveränderte RC-Artefakte fördern |

## 6. Freigabeverfahren

1. Scope und API-Graph reviewen; Schutzprofil und PackageId manifestieren.
2. Releasecandidate aus freigegebenem Stand mit gemeinsamer VERSION bauen, obfuskieren, XML-API-Doku und Artefaktmanifest erzeugen.
3. Geschützte Pakete einschließlich aller benötigten Drittanbieter aus isoliertem Feed installieren. Kein Zugriff auf Quell-Projektverweise. Synthetische Kandidaten werden niemals veröffentlicht.
4. Produkt-/Lizenz-/Plattform- und Security-Nachweise, SBOM, Notices und verbleibende Abweichungen je Paket dokumentieren.
5. Produktionsherstellertrust, Signierschlüssel und tatsächliche Vertriebsrechte bereitstellen und reguläre reproduzierbare Kandidaten erneut abnehmen. Offene Gate-Entscheidungen nicht durch Test-Lizenzen oder CI-Erfolge ersetzen.
6. Paketcode-Signierung, Timestamp, Signaturverifikation und Publisher-Freigabe. Freigegebene stabile Versionsnummer anhand strukturierter Release-Fragmente; gemeinsamer Release-Eintrag für Designer, API und Dokumentation.
7. Zuerst privater Testfeed, dann nur nach expliziter Freigabe die exakt geprüften stabilen Pakete auf NuGet.org veröffentlichen. Paketsignierte Bytes nicht ändern. Bei Vorfall Paket unlisten, korrigierte neue Version veröffentlichen, betroffene Kunden und Support informieren. Keine Neuverwendung bereits veröffentlichter Versionen.
8. Wartung: LTS-Sicherheitsupdates, Dependency-Scan, periodische Consumer-/Plattformregression, Release Notes, dokumentierte Upgrade- und Supportgrenzen.

**Offene Produktionsentscheidungen:** NPOI/XLS für interne Verteilung und ein mögliches späteres SDK-Angebot, Hersteller- und Publisher-Kustodie, Namensreservierung, finaler EULA-/Notice-Review und Native-Asset-Freigabe. Die unabhängigen technischen Arbeitspakete können bereits umgesetzt werden. Dieser Plan dokumentiert die interne Entwicklung. Die vorgesehenen Paket-IDs sind lokal vorbereitet; Registrierung, reguläre Herstellerlizenzierung und öffentliche Veröffentlichung erfolgen erst nach den Freigabeschritten.

## Umsetzung B – modulare Fassaden (19.12.2026)

- Drei Assemblies `PVAD.Generator.Pdf`, `PVAD.Generator.Word` und
  `PVAD.Generator.Spreadsheet` kompilieren die vorhandenen Fassadenquellen getrennt.
  Die Quellen bleiben an ihren bestehenden Pfaden, damit geprüfte Source- und
  Dokumentationsreferenzen erhalten bleiben. Das Bundle referenziert alle drei
  Projekte und leitet die 31 bisherigen öffentlichen Top-Level-Typen weiter.
- Das explizite MSBuild-Profil `PvadSdkDistribution=true` liefert die geplanten
  Kunden-Paket-IDs und die technische ID `PVAD.Pdf.Engine`; die DLL-Identität
  `PVAD.Pdf` bleibt erhalten. Das interne Schutz-Rehearsal verwendet weiterhin
  die technischen IDs. Sein Generator-Graph ist nun 12 Assemblies groß
  (Importer 16, Execution 18, Migration 56).
- Der Lizenz-Friend der bisherigen Bundle-Assembly wurde auf die PDF-Fassade
  übertragen. Word und Spreadsheet benötigen keinen zusätzlichen Friend.
- Lokaler Restore mit SDK-Profil und Paketcache: PDF 5 Projekte, Word 4,
  Spreadsheet 6, Bundle 12. Die PDF- und Word-Graphen enthalten kein NPOI.
- 154/154 Generator-Tests mit synthetischer Lizenz bestanden; Testhost benötigte
  wegen der lokalen Socket-Sperre einen erneuten Lauf außerhalb der Sandbox.
  48/48 Paket-, Plattform- und Dokumentationscontract-Tests sowie 32/32
  Versionierungs-/Release-Tests bestanden. Doku-Prüfung 194/194; Audit ohne
  unzugeordnete Produktquellen.
- Alte binäre Probe (gegen die vorhandene DLL vom 17.12. kompiliert) löst nach
  Austausch der Assemblies und Aktualisierung der Runtime-Abhängigkeitsmetadaten
  PDF, Word, Spreadsheet, EInvoice und PvadPdfCodeBuilder korrekt auf.
  Dies belegt Typauflösung, keine vollständige historische API-Abnahme.
- **Offener Scope-Befund für C:** Der Spreadsheet-Graph enthält noch den
  öffentlichen `ExcelWorkbookImporter` in `PVAD.Infrastructure.Spreadsheet`.
  Die technische Paketgrenze muss vor Veröffentlichung so gezogen werden,
  dass allgemeine Importfunktionen beim Designer verbleiben. Auch die übrigen
  öffentlichen Engine-Typen, einschließlich E-Rechnungs-Erkennung und
  Validierung, sind an der vereinbarten Create-Grenze zu prüfen.
- **Release-Gate:** Die Paket-IDs sind vorbereitet, die öffentliche geschützte
  Paketproduktion und frische externe Consumer-Restores bleiben Phase E.
  Die NPOI-EULA-Warnung wurde bei der lokalen Kompilierung beobachtet; die
  Drittanbieterfreigabe bleibt offen. Der Online-NuGet-Audit war eingeschränkt;
  die lokale Projektgraphprüfung ist kein aktueller Vulnerability-Scan.

- Gesamtbuild `PVAD.sln` mit lokalem NuGet-Cache erfolgreich (0 Fehler,
  179 Warnungen); CodeWorker-Build erfolgreich (0 Fehler). Die Warnungen umfassen
  vorhandene Compiler-/Analyzer-Befunde und die offene NPOI-Lizenzbedingung.
- Internes Joint-Package-Rehearsal erfolgreich: 12 geschützte Assemblies,
  12 Paketabhängigkeiten im unabhängigen Offline-Consumer, 39 Einzelprodukt-
  Lizenzprüfungen und identische PDF-Pixel sowie Word-/Spreadsheet-Semantik.
  Nachweis: `artifacts/native-joint-packages/1797685690584-0ebf9130/report.json`.
  Temporäre Pakete und Testschlüssel wurden durch das Rehearsal entfernt.
- Negativprüfung: `dotnet pack -p:PvadSdkDistribution=true` ohne vorbereiteten
  Schutzworkflow endet mit der vorgesehenen Fehlermeldung. Der neue Pack-Guard
  betrifft die explizite SDK-Distribution.
- Das Release-Fragment `sdk-modular-generation-foundation` ist mit Impact
  `none` vorbereitet. Phase B ist lokal abgenommen; die öffentlichen
  Produktpakete werden erst nach C–J freigegeben.


## Umsetzung C – Create-API und Paketumfang (19.12.2026)

### Verbindlicher Umfang des SDK-Quellprofils

| Paket | Erlaubter Einstieg | Ausgabe und Ownership |
|---|---|---|
| PVAD.Pdf | `Pdf.CreateDocument`, `PvadPdfCodeBuilder`, E-Rechnungserstellung und Validierung eigener Ausgabe | PDF-Bytes oder `PdfDocument.Save` in Datei/Stream; Stream bleibt beim Aufrufer |
| PVAD.Word | `Word.Export(DesignExportDto, ExportOptions?)` | DOCX-Bytes, Stornierung über `ExportOptions.CancellationToken`; Aufrufer besitzt die Bytes |
| PVAD.Spreadsheet | `Spreadsheet.CreateWorkbook`, Workbook-/Sheet-/Cell-API, datenbasierter Aufbau und Formelberechnung | XLSX-Bytes oder Datei mit .xlsx, .csv, .tsv; `ToWorkbook` liefert das veränderliche PVADS-Modell |
| PVAD.Generator | gemeinsames Bundle | dieselben drei Fassaden und Lizenzzustand |

Die hierfür erzeugten technischen SDK-Assemblies nutzen getrennte
Build-Artefakte (`PvadSdkDistribution=true` und eigener `--artifacts-path`).
Ohne diesen Artefaktpfad bricht die SDK-Kompilierung bewusst ab. Die Produkt-
und technischen Paket-IDs werden beim Restore verifiziert; der interne
Designer-Graph benutzt seine bisherigen IDs und vollständigen Funktionen.

- Der SDK-Build von `PVAD.Infrastructure.Spreadsheet` (technische Paket-ID
  `PVAD.Spreadsheet.Engine`) enthält weder `ExcelWorkbookImporter`,
  `XlsWorkbookIo`, `SpreadsheetToDesignConverter` noch `CsvSheetIo.FromCsv`.
  NPOI und die nur dafür nötige Build-Task-Abhängigkeit sind aus dem SDK-Graph
  entfernt. Die ungenutzten Application-/Domain-Projekte werden im SDK-Profil
  ebenfalls nicht referenziert. Spreadsheet benötigt nun vier Projekte,
  das gemeinsame Bundle zehn; die internen Designer-Pfade bestehen fort.
- Der SDK-Build der PDF-Fassade hat keinen öffentlichen Standalone-E-Rechnungs-
  Erkennungseinstieg `EInvoice.Recognize`. Die interne Prüfung erzeugter XML,
  Validierung, Attachment und Konformitätsprüfung bleiben als Authoring-/Trust-
  Funktionen erhalten. Bildquellen für ein zu erzeugendes Dokument bleiben
  zulässige Eingaben. Passive DTOs mit Diagnose- und Importmetadaten erhalten
  ihre JSON-Verträge.
- XLS (BIFF8) ist für den ersten SDK-Kandidaten ausdrücklich zurückgestellt.
  `PvadWorkbook.Save` lehnt im SDK-Profil .xls, unbekannte und fehlende
  Erweiterungen vor dem Schreiben ab. Der Designer unterstützt seinen
  bisherigen XLS-/CSV-/XLSX-Import und XLS-Export weiterhin. Die offene
  NPOI-EULA-/Vertriebsentscheidung betrifft diesen internen Umfang; späteres
  XLS-Angebot braucht eine gesonderte Freigabe.
- Word und Spreadsheet weisen null-Eingaben mit `ArgumentNullException` ab.
  Word gibt den temporären MemoryStream frei, der ClosedXML-Builder gibt beim
  fehlgeschlagenen Aufbau das Workbook frei. Diese kompatiblen Fehlerkorrekturen
  sind im Release-Fragment `sdk-modular-generation-foundation` mit Impact
  `patch` erfasst (ersetzt den ursprünglichen rein internen Impact).
- Das öffentliche API-Inventar ist per bestehendem `ApiSurfaceProbe` ohne
  Lizenzaktivierung aus den tatsächlich kompilierten SDK- und internen DLLs
  erzeugt. Vergleich aller neun SDK-Fach-/Supportassemblies: genau drei
  entfernte Spreadsheet-Typen und zwei entfernte Import-/Erkennungsmethoden;
  keine weiteren Änderungen an öffentlichen Signaturen oder Metadaten.
  Application und Domain entfallen als SDK-Abhängigkeiten. Das Bundle ist eine
  Forwarder-Assembly; ihre Auflösung ist im SDK-Test geprüft.
  Lokaler Nachweis: `artifacts/sdk-api-review-2026-12-19.2EIhyC/summary.json`
  und die vollständigen einzelnen JSON-Inventare.
- SDK-Vertragstests prüfen Bibliotheksmetadaten und den tatsächlich aufgelösten
  .deps.json-Graph, drei Ausgabeformate, PDF-Streamownership, Word-Cancellation,
  null-Eingaben und Ablehnung unbekannter Dateiformate. Der Runner verwendet
  dafür synthetische Lizenzen mit eigenem Artefaktpfad; CI führt den
  spezifischen Test zusätzlich zu den bestehenden Designer-Tests aus.
- Lokale Abnahme: 4/4 SDK-Vertragstests, 15/15 Spreadsheet-, 6/6 Word- und
  154/154 Generator-Tests; 54/54 Native-Pack-/Runner-Contract-Tests,
  32/32 Versionierungs-/Release-Tests und 194/194 Doku-Prüfungen.
  Gesamtbuild der internen PVAD.sln erneut erfolgreich (0 Fehler, 179 Warnungen).
  Online-Vulnerability-Audit bleibt mangels verlässlichem Netz separat.
  Die Dokumentationsevidenz wurde für die MSBuild- und Word-Änderungen neu
  geprüft (98/98 Website-Tests); bestehende Review-Gates wurden nicht geschlossen.

### Noch zu prüfen in den nächsten Phasen

- Die bestehenden PDF- und Spreadsheet-Ausgabe-APIs sind synchron und bieten
  keinen allgemeinen CancellationToken wie Word. Keine Zusage einer
  einheitlichen Abbruchsemantik. Datenmodelle, Formellimits und
  Ressourcenverbrauch in Phase G weiter prüfen; Beispiele in H müssen
  die tatsächlichen Output-/Ownership-Verträge zeigen.
- In D die Produktgrant-Matrix speziell für das SDK-Profil, Lizenzwechsel,
  direkter Engine-Zugriff, Friends und Schutz der öffentlichen APIs prüfen.
  Das gemeinsame interne Rehearsal aus B ist keine Sicherheitsabnahme der
  veränderten SDK-Binärvarianten.
- In E den geschützten Pack-Workflow tatsächlich mit dem SDK-Profil ausführen,
  die erwarteten Paket-IDs, Assembly- und Inhaltsfingerprints, .nuspec-
  Abhängigkeiten, fehlende Importtypen und Offline-Consumer je Kundenpaket
  bestätigen. Die technische Paket-ID und das isolierte Buildprofil sind
  vorbereitet; externe Paketinstallation, Drittlizenzen und Veröffentlichung
  erhalten ihre eigenen Nachweise.


## Umsetzung D – Lizenzgrenzen und geschützte SDK-Assemblies (19.12.2026)

### Technische Sicherheitsentscheidungen

- Der öffentliche SDK-Quellbuild enthält **keine InternalsVisibleTo-Friends**
  in PVAD.Licensing, PVAD.Pdf oder der Spreadsheet-Engine. Die internen
  Designer-/Server-Builds behalten ihre geprüften Zugriffe. PDF-Importer-
  Regeneration, Blank-Page- und OCR-Fortsetzungen sowie die dazugehörigen
  internen PDF-Konstruktoren werden im SDK gar nicht kompiliert.
- Die SDK-Engines prüfen die tatsächliche signierte Produktberechtigung
  über den zentralen, synchronisierten Lizenzverifier. Die SDK-spezifische
  öffentliche Methode `PvadLicense.RequireCapability(product, capability, additionalCapability?)`
  prüft nur zu den drei Creation-Produkten gehörende Fähigkeiten und bei
  PDF/A die zusätzliche Compliance-Fähigkeit atomar mit der Exportfähigkeit.
  Ungültige oder produktfremde Capability-Kombinationen werden abgewiesen.
  Die interne Autorität, interne Operationskonstruktoren und Importer-Fortsetzungen
  werden dadurch nicht zu öffentlichen Zugriffspunkten.
- E-Rechnungserstellung, -validierung, -anhang (sowie Erkennung im internen
  Designer-Profil) verlangen neben der Fähigkeit einen tatsächlichen PDF-Grant.
  Vorher konnte die allgemeine Fähigkeitsprüfung allein bei unbeschränkten
  Fremdproduktlizenzen ausreichen. Spreadsheet-Autorenoperationen prüfen
  `document.create` bzw. `document.edit`; die tatsächliche Ausgabe verlangt
  den formatspezifischen Grant. Passive DTO-/Modellzugriffe bleiben möglich,
  während eine Ausgabe eine aktuelle Lizenzprüfung erfordert.
- Die SDK-Spreadsheet-Engine hält eine eigene nichtöffentliche, Capability-
  gebundene Fortsetzung für einen bereits zugelassenen Export oder eine
  Berechnung. Ohne aktive passende Fortsetzung werden auch direkte Reflection-
  Aufrufe der internen Exportmethoden abgewiesen. Eine einmal zugelassene
  Operation darf bei einem Lizenzwechsel fertig werden; neue öffentliche
  Aufrufe werden erneut geprüft. Geschlossene geerbte Kontexte sind ungültig.
- Die SDK-Assemblies behalten ihre bestehende Identität. Strong Names werden
  nicht als Sicherheitsgrenze eingeführt, da moderne .NET-Runtimes ihre
  Signaturen beim Laden nicht validieren ([Microsoft – Assembly signing and
  security options](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-options/security)).
  Die getrennte reguläre Herstellerlizenz- und NuGet-Paketsignierung bleibt I.
- Grenzen des Offline-Modells: Ein ausführender Prozessbesitzer mit beliebiger
  Reflection-, Debugger- oder IL-Manipulationsmöglichkeit kann Managed-Code-
  Prüfungen grundsätzlich umgehen. Die getesteten Kontrollen erfordern bei
  normalen öffentlichen Einstiegen und den geprüften internen Fortsetzungen
  gültige Produktrechte; Obfuskierung erschwert Analyse und Manipulation, ist
  aber kein absoluter Manipulationsschutz. Reguläre Paketintegrität, veröffentlichte
  Signaturen und Publisher-Vertrauen werden in I abgenommen.

### Abnahmen und Nachweise

- Neuer isolierter `node tools/native-licensing/sdk-security-rehearsal.mjs`:
  tatsächlicher SDK-Quellbuild mit zehn Assemblies, temporärer P-256-Trust,
  Produktlizenzen für PDF, Word, Spreadsheet und Importer, begrenzte signierte
  Capability-Scopes sowie abgelaufene, noch nicht gültige, manipulierte und
  widerrufene Lizenzen. Keine Aktivierung ohne ausdrückliches Laden.
- **101/101 Sicherheitsprüfungen** vor und nach gemeinsamer Obfuskierung.
  Einschließlich falscher Produktgrants in Fassaden und direkten Engines,
  PDF-E-Rechnung, E-Rechnungsanhang mit behaltenem Objekt, falscher
  Capability-Kombinationen, ungültiger Ersatzlizenzen ohne Verlust der aktiven
  Lizenz, atomarem Wechsel, gleichzeitiger Ersetzung, einem während des
  Exports gewechselten Grant, Reflection-Denials und geschlossenen
  Fortsetzungen. Acht nachgebildete frühere/fachliche Assembly-Identitäten
  können die interne Autorität und den internen Admission-Konstruktor nicht
  kompilierend aufrufen; der legale öffentliche Kontrollaufruf funktioniert.
- Für alle zehn gemeinsam obfuskierten Assemblies ist die vollständige
  öffentliche API-Metadatenstruktur gegenüber dem ungeschützten SDK-Build
  identisch. Die 31 Top-Level-Weiterleitungen des Bundles funktionieren.
  Private Typnamen von Lizenzautorität und PDF-Writer wurden nachweislich
  umbenannt. Nachweis:
  `artifacts/sdk-security/1797691726657-c9c35200/report.json` und
  `cleanup.json`. Bereinigte temporäre Artefakte, kein geänderter Source-
  Trust, keine veröffentlichten oder regulär provisionierten Kandidaten.
- Internes Joint-Package-Rehearsal erneut erfolgreich (12 Assemblies,
  unabhängiger Consumer und gleiche Ausgabe-/Lizenzsemantik).
  `artifacts/native-joint-packages/1797691557121-b682fad8/report.json`.
  Die aktualisierten internen WebApi-/CodeWorker-Profilzählungen (58 bzw. 13
  Assemblies) sind durch Vertragstests abgesichert; die komplette geschützte
  WebApi-/Migration-Plattformmatrix wurde in D nicht erneut ausgeführt.
- 241/241 Native-Licensing-, 154/154 Generator-, 15/15 Spreadsheet- und
  4/4 SDK-Vertragstests sowie 2/2 gezielte API-Capability-Tests bestanden.
  Native-/Paket-/Host-/Dokumentationscontract-Tests 59/59, Versionierung/
  Release-Tests 32/32, Doku-Prüfungen 194/194. Der neue Sicherheitstest
  ist in der bestehenden Native-Licensing-CI eingetragen. Gesamtbuild der
  PVAD.sln abgeschlossen (0 Fehler, 176 Warnungen). Aktueller
  Online-Vulnerability-Scan und plattformübergreifende Release-Abnahme
  bleiben G/F zugeordnet.

**Nächster Schritt E:** die zehn nach dem SDK-Profil geschützten Assemblies
mit den vier Kunden-Paket-IDs und ihren sechs Supportpaketen als tatsächliche
NuGet-Kandidaten verpacken. Je Produkt einen unabhängigen lokalen Offline-
Consumer installieren, Paketabhängigkeiten und API aus dem Artefakt prüfen,
die in D bewiesene Lizenzmatrix gegen exakt diese Paketbytes erneut ausführen.
Es gelten weiterhin die Freigabegates F–J und die zurückgestellte reguläre
Hersteller-/Publisher-Schlüsselkustodie.


## Umsetzung E – geschützte NuGet-Kandidaten und unabhängige Consumer (19.12.2026)

### Tatsächlicher Build und Feed

- Der Befehl `NuGetAudit=false node tools/native-licensing/sdk-security-rehearsal.mjs --packages`
  führt den SDK-Sicherheitslauf aus D aus und erzeugt anschließend die zehn
  NuGet-Pakete aus genau den gemeinsam obfuskierten DLLs. Das Profil
  `PvadSdkDistribution=true` benutzt einen isolierten Buildpfad.
  `PvadSdkPackageRehearsal=true` kennzeichnet die Testassemblies und
  Paketbeschreibungen ausdrücklich als synthetische Kandidaten.
- Letzter erfolgreicher Kandidat:
  `2.0.0-sdk-rehearsal.1797693432610.r53c16983`. Produkt- und Assemblyversion
  weiterhin aus VERSION (2.0.0). Die tatsächlichen First-Party-Abhängigkeiten
  jeder erzeugten Nuspec sind exakt auf diese Kandidatenversion gepinnt.
  Eine individuelle Installation und das Bundle ziehen jeweils nur die
  erforderlichen Supportpakete.
- Es wurden vier Kundenpakete und sechs Supportpakete gebaut. Jedes enthält
  genau seine eigene geschützte Assembly, öffentliches XML für IntelliSense,
  Paketdokumentation, den vorhandenen vorläufigen Lizenzbezug und die geprüften
  Abhängigkeits-/Notice-Inventare. Das Bundle enthält die Forwarder-Assembly
  und die drei Paketabhängigkeiten.
- Die Archive, 303 Paketdateien, XML-/Dokumentationsmanifeste und enthaltenen
  Lizenz-/Notice-Dateien wurden anhand einer Dateiliste und SHA-256-Prüfsummen
  überprüft. Auch die gesondert eingebetteten NodaTime- und Unicode.Bidi-
  Notices sind auf ihre Quellbytes geprüft. Unbekannte Paketdateien,
  ungeschützte DLLs, doppelte Libraries, Source/PDB/Maps, private Schlüssel,
  Importer-, Migration- und Worker-Projekte sind in dieser Paketstruktur
  ausgeschlossen.
- Der tatsächliche paketierte PDF-Graph enthält nun auch
  `SkiaSharp.NativeAssets.Linux.NoDependencies/3.119.2`. Diese SDK-spezifische
  Ergänzung behebt die in der ersten Paketprüfung erkannte fehlende Linux-
  NativeAssets-Abhängigkeit. Die PDF-Consumer erzeugen zusätzlich einen
  nativen Chart-Raster-Fallback und prüfen das eingebettete Bild im PDF.
  Linux-/Windows-Ausführung bleibt G zugeordnet.
- Die sieben Console-Consumer liegen während der Prüfung außerhalb des
  Repositorys, jeweils mit eigenem frischen NuGet-Cache. Restore ausschließlich
  aus lokalem geschütztem Feed und lokalem Drittanbieter-Feed; zweiter Restore
  im Locked-Mode mit unverändertem Lockfile. Alle First-Party-DLLs im
  Consumer haben genau die Prüfsummen der geschützten Paketdateien.
  Die tatsächlich aufgelösten Drittanbieter-Versionen stimmen mit den
  jeweiligen SDK-Quellprojektgraphen überein. NPOI und Test-Roslyn sind
  aus den regulären Kunden-Consumern ausgeschlossen; Roslyn ist allein im
  separaten Sicherheitsconsumer als Prüfwerkzeug vorhanden.

### Abnahme auf macOS ARM64

Lokaler Host: macOS ARM64, .NET SDK 10.0.405, .NET Runtime 10.0.16.

| Consumer | First-Party-Pakete einschließlich Support | Drittanbieter-Pakete | Checks |
|---|---:|---:|---:|
| PVAD.Pdf | 5 | 11 | 13/13 |
| PVAD.Word | 4 | 10 | 9/9 |
| PVAD.Spreadsheet | 4 | 11 | 13/13 |
| PVAD.Generator | 10 | 24 | 36/36 |
| Drei Einzelpakete gemeinsam | 9 | 24 | 35/35 |
| Bundle plus PVAD.Pdf | 10 | 24 | 36/36 |
| Bundle, unabhängiger Sicherheitstest | 10 | 27 (inklusive Testwerkzeug) | 101/101 |

**Alle 243 Consumer-Prüfungen bestanden.** Zusätzlich sind die 101
SDK-Sicherheitsprüfungen aus D sowohl vor als auch nach Obfuskierung bestanden.
Alle sieben Consumer besitzen einen eigenen geprüften Lockfile-Hash.
Die Paketarchive besitzen exakt eine SDK-DLL pro Paket, gemeinsame
Abhängigkeiten werden in gemischten Installationen nur einmal geladen.

Nachweis: `artifacts/sdk-packages/1797693432610-53c16983/report.json`
und `cleanup.json`. Die Berichte enthalten die Paket-, DLL-, Dokumentations-,
Drittanbieter-Feed- und Lockfile-Prüfsummen, alle Checknamen sowie
Native-Asset-/Notice-Inventare. Der synthetische Feed, die privaten temporären
Build-/Signierartefakte und Testlizenzen wurden nach der Abnahme entfernt.
Source-Trust und reguläre Build-Outputs sind unverändert. Der Kandidat wurde
nicht veröffentlicht.

- Interner geschützter Paketregressionstest erneut bestanden:
  `artifacts/native-joint-packages/1797693341392-87307404/report.json`.
- 242/242 Native-Licensing-Contract-Tests, 32/32 Versionierungs-/Release-Tests,
  194/194 Dokumentationsprüfungen. Die Native-Licensing-CI führt nun den
  vollständigen SDK-Paketlauf aus; als Artefakte werden ausschließlich
  Berichte und Cleanup-Evidenz hochgeladen.
- Release-Fragment `sdk-modular-generation-foundation` bleibt Impact
  `patch` aus den Korrekturen in C/D. Phase E ist eine interne
  Distributionsabnahme; kein öffentliches SDK-Release wurde erstellt.

### Befunde für F–J

- Fehlende vollständige Lizenztext-Nachweise im konkreten SDK-Inventar:
  `System.Security.Cryptography.Pkcs/10.0.16` und
  `System.Security.Cryptography.Xml/10.0.16`. In F die zugehörigen
  Upstream-Lizenzen und Notices versionsgebunden beschaffen und prüfen.
- Sieben Drittanbieterpakete mit deklarierter nativer Payload wurden im
  Paketarchiv-/Cache-Inventar erfasst, darunter HarfBuzz- und SkiaSharp-
  RuntimeAssets für Linux, Windows und macOS. Das ist kein vollständiger
  Architektur-, OS- oder Drittanbieter-Vertriebsnachweis. In F die
  Lizenztexte, Fonts, ICC, Native-Assets und SBOM pro Kundenpaket abnehmen.
- Auf dem lokalen macOS-ARM64-Host liefen Erstellung, Grafik-Fallback und
  Lizenzmatrix aus den Paketen. Windows x64, Linux x64, weitere RIDs,
  Docker, PDF/A-/PDF/UA-/E-Rechnungs-Konformität, Lasttests und .NET 11
  bleiben separate Abnahmeszenarien in G. Der PDF-FontLoader benötigt
  für eingebettete Sprach-/Compliance-Schriften geeignete Fontquellen;
  F/H bestimmen die tatsächliche Distribution und Dokumentation.
- Der Offline-Restore ist kein aktueller Vulnerability-Audit. Der
  Kandidat verwendet ausschließlich synthetische Trust-Keys. Reguläre
  Herstellerlizenz, Publisher-Kustodie, Paketsignierung und tatsächliche
  öffentliche Distribution bleiben I/J.


## Phase F – Drittanbieter, SBOM und Runtime-Assets (19.12.2026)

Die technische Abnahme ist abgeschlossen. Die rechtliche Vertriebsfreigabe
bleibt offen und blockiert die Veröffentlichung.

- 24 tatsächlich aufgelöste Drittanbieterpakete im Bundle, NPOI und
  Test-Roslyn ausgeschlossen. Alle erforderlichen Lizenztexte und Notices
  sind vorhanden. Die fehlenden Pkcs-/Xml-Nachweise wurden aus dem
  [versionsgebundenen Microsoft-Quellcommit](https://github.com/dotnet/dotnet/tree/70751fcf866e05a69b085a8d9e233b5da81aef80)
  übernommen und über SHA-256 an Paketarchive und Quellen gebunden.
- Vier SPDX-2.3-SBOMs aus den tatsächlichen Offline-Consumer-Graphen mit
  Paketprüfsummen, Abhängigkeiten und nativen Dateien. Alle vier gegen das
  [offizielle SPDX-Schema](https://github.com/spdx/spdx-spec/blob/v2.3/schemas/spdx-schema.json)
  validiert. Lizenzschluss bleibt NOASSERTION bis zur Freigabe.
- 41 native Payload-Dateien inventarisiert, davon 32 Shared-Library-Header
  mit RID-/Architekturabgleich und neun Begleitdateien. macOS-Universal-Slices
  geprüft. Hersteller-Quellrevisionen und referenzierte Abhängigkeiten für
  SkiaSharp/HarfBuzzSharp in sdk-native-source-evidence.v1.json erfasst.
  Tatsächlich einkompilierte Komponenten je RID und vollständige rechtliche
  Attribution sind weiterhin zu klären.
- SDK-Erstdistribution mit kundenseitig bereitgestellten Fonts über
  PdfFontLoader. Keine Font-Binärdateien in den SDK-Paketen. Die lokale
  Testausführung verwendet 13 registrierte und hashgeprüfte Fonts.
  Liberation Sans 1.07.4 bleibt wegen offener GPL-/Quellpflichten außerhalb
  der Distribution. PDF/A-2b Latin/Arabisch mit eingebetteten Fonts und
  erstparteilich erzeugtem ICC-OutputIntent geprüft. Externe Konformitätsprüfung
  folgt in G.
- Frischer Abruf des öffentlichen NuGet-Schwachstellenindex am 19.12.2026
  (Update 15:23:55 UTC), AuditMode all, AuditLevel low. Alle 24 Versionen
  stimmen mit dem Bundle-Consumer überein. Keine Befunde, Warnungen oder Fehler.
- Geschützte Paketabnahme auf macOS ARM64: 263/263 Prüfungen in sieben
  unabhängigen Offline-Consumern, 101/101 Sicherheitsprüfungen jeweils vor
  und nach Obfuskierung. 255/255 Contract-Tests, 40/40 Versionierungstests,
  194/194 Dokumentationsprüfungen, Doku-Audit ohne unzugeordnete Pfade.
  Versionsstand und Fragmentstruktur valide. validate-change gegen develop
  benötigt den Git-erfassten neuen Fragmentpfad und ist vor dem späteren
  Commit erneut zu prüfen.

| SDK | SPDX-Pakete (inkl. First Party) | Native Payload-Dateien |
|---|---:|---:|
| PVAD.Pdf | 16 | 38 |
| PVAD.Word | 14 | 3 |
| PVAD.Spreadsheet | 15 | 0 |
| PVAD.Generator | 34 | 41 |

Nachweise: artifacts/sdk-packages/1797710427814-9e4106e4/
(report.json, cleanup.json, sbom/, sbom-schema-validation.json,
sdk-vulnerability-audit.json). Die CI-Upload-Freigabe benennt die sechs
SBOM-/Lizenz-/Runtime-Berichte einzeln. Synthetische Pakete und temporäre
Trust-Keys wurden bereinigt.

G bleibt die nächste technische Abnahme: Windows x64, Linux x64,
macOS ARM64, Container, externe Formatkonformität, Last und .NET 11.
Herstellertrust, Paketsignierung, rechtliche Freigabe und Publishing bleiben
eigenständige Veröffentlichungsvoraussetzungen.

## Phase G – Plattform- und Consumer-Abnahme (19.12.2026)

Teilabnahme; die P0-Matrix bleibt offen, bis alle vorgesehenen Plattformen
tatsächlich ausgeführt wurden.

- Frameworkabhängiger Bundle-Publish aus dem unabhängigen NuGet-Consumer
  auf macOS ARM64. Alle 41 Prüfungen und DLL-Hashes stimmen mit dem
  ursprünglichen Consumer überein.
- Dieselben veröffentlichten Dateien im Linux-ARM64-Container mit .NET
  10.0.16 ausgeführt. 41/41 Prüfungen, identische SDK-DLL-Hashes, Netzwerk
  deaktiviert, schreibgeschützte Mounts. Nur vier synthetische Lizenzdateien
  und separat bereitgestellte Fonts waren im Container verfügbar.
- Nachweise: artifacts/sdk-packages/1797711028257-c2129b96/report.json
  und artifacts/sdk-packages/1797711113290-e2dbf97f/report.json sowie
  jeweilige cleanup.json. Beide geschützten Paketläufe vollständig bestanden.
- SDK-CI ergänzt um macOS-15 ARM64 mit Architektur-Guard. Windows x64,
  Linux x64 und Intel-macOS bleiben in der vorhandenen CI-Matrix; neue
  CI-Läufe sind noch nicht ausgeführt.
- 256/256 Native-Licensing-/Dependency-Contract-Tests bestanden,
  194/194 Dokumentationsprüfungen bestanden.
- Offene Abnahme: Windows x64, Linux x64, .NET 11, ASP.NET Core/Worker,
  Last-/Ressourcenbaseline, weitere externe Formatkonformität (u.a. PDF/A-3b
  und E-Rechnung), manuelle Accessibility-/Viewer-Abnahme und parallele Consumer.

- Erweiterte Paketabnahme: 275/275 Consumer-Prüfungen, 44/44 im
  veröffentlichten Bundle auf macOS ARM64 und im isolierten Linux-ARM64-Container.
  DOCX und XLSX mit OpenXmlValidator fehlerfrei. Erzeugtes PDF/A-2b mit
  lateinischen und arabischen Schriften sowie getaggtes PDF/UA-1 mit
  veraPDF 1.31.166 unabhängig validiert, beide bestanden. Das ist
  dokumentbezogene maschinelle Konformität; manuelle Accessibility und weitere
  Profile bleiben offen.
- Nachweis: artifacts/sdk-packages/1797711205299-ffc4a069/report.json,
  cleanup.json sowie die beiden SDK-Validierungsberichte im Unterordner sbom.
  Der optionale Validator-Lauf blockiert die Abnahme bei negativen Befunden.

### Last, Parallelität und Hosting (19.12.2026)

- Geschützter SDK-Paketlauf mit acht unabhängigen Consumern: 319/319
  Prüfungen und 101/101 Sicherheitsprüfungen vor und nach Obfuskierung.
  Unveränderte Paketgraphen der vier SDK-Einstiege; separater ASP.NET-Core-
  Consumer bezieht System.Security.Cryptography.Xml aus dem Shared Framework.
- Lastbaseline jeweils fünf Wiederholungen je Größe: PDF 1/10/50 Seiten,
  Word 1/10/50 Designseiten, XLSX 10/100/1000 Zeilen mit Formeln.
  Vier parallele Worker erzeugten pro Plattform insgesamt 36 unabhängige
  Dokumente mit gemeinsamem, gültigem und scoped Lizenzzustand.
  Alle Ausgaben wurden auf PDF-Header bzw. erwartete OpenXML-Parts geprüft.
- Gemessene Medianlatenzen der größten Größen: macOS ARM64 PDF 1,10 ms,
  Word 7,86 ms, XLSX 20,91 ms; Linux ARM64 Container PDF 3,58 ms, Word
  8,12 ms, XLSX 22,54 ms. Gemessener Resident-Speicher maximal 139,0 MB
  bzw. 119,7 MB. macOS meldet keinen OS-Peak über Process.PeakWorkingSet64,
  daher wird dort der höchste Stichprobenwert ausgewiesen. Prozessweite
  Allokationen, Ausgabebytes und Einzelmessungen im Bericht; keine SLA.
  Die Baseline erfasst einfache Text- und Formel-Workloads; komplexe
  Bilder-/Font-, Dauerlast-, Cancellation- und Fehlerpfadszenarien bleiben offen.
- Tatsächlicher HTTP-PDF-Export über Kestrel auf einem dynamischen
  Loopback-Port und XLSX-Erstellung über BackgroundService, jeweils auf
  macOS ARM64 und im isolierten Linux-ARM64-Container erfolgreich.
  PDF/A-2b und PDF/UA-1 erneut unabhängig validiert.
- Testbedingung: Das enge synthetische Profil ohne document.edit verweigert
  erwartungsgemäß das Workbook-Bearbeiten. Eigenes Create/Edit-Profil für
  Last und Hosting; die bisherigen Negativtests bleiben erhalten.
- Linux-x64-Runtime .NET 10.0.16 unter Emulation als linux-x64 verifiziert
  (Manifest sha256:48d998547a4ababd526e52f9d11420393ca8671648025978813ec7f46feae8b4).
  Der Bundle-Consumer endete in der emulierten Laufzeit mit FailFast
  in Regex3_Scan. Der temporäre Container wurde beendet. Die Ursache
  ist bisher nicht eingegrenzt; Linux-x64 bleibt ein offenes P0-Gate
  auf einem nativen Runner. Kein x64-Last- oder Hosting-Pass.
- Nachweis: artifacts/sdk-packages/1797713525063-e418662c/report.json,
  cleanup.json und sbom/. 256/256 Contract-Tests und 194/194
  Dokumentationsprüfungen bestanden. Ephemere Paketartefakte bereinigt.

Windows x64, natives Linux x64, .NET 11 und weitergehende Workloads sowie
E-Rechnungs-/Konformitäts- und manuelle Viewer-/Accessibility-Prüfungen
bleiben offen. Die technische Veröffentlichungssperre bleibt erhalten.

### Ergänzende Format- und .NET-11-Abnahme (19.12.2026)

- Geschützte SDK-Pakete: 349/349 Consumer-Prüfungen in acht getrennten
  Paketprojekten. Für Factur-X 1.09.2 (EN 16931), ZUGFeRD 2.5.2
  (EN 16931) und XRechnung 3.0.2 (XRECHNUNG) wurden aus dem PDF-Paket
  Hybrid-PDFs erzeugt und die eigenen XML-Ausgaben strukturell validiert.
  Alle drei bestanden unabhängig die PDF/A-3b-Prüfung mit veraPDF 1.31.166.
  PDF/A-2b und PDF/UA-1 ebenfalls bestanden. Amtliche XSD-/Schematron-
  Artefakte für die fachliche E-Rechnungskonformität bleiben eine
  eigenständige Freigabevoraussetzung; die Prüfung ist ausdrücklich
  `notEvaluated` und wird nicht als EN-16931-Konformität ausgegeben.
- .NET 11.0.1 Linux ARM64: bestehender net10.0-Bundle-Publish mit
  explizitem Major-Rollforward ausgeführt. 50/50 Consumer-Prüfungen,
  identische geschützte DLL-Hashes, neun Lastszenarien und 36 parallele
  Dokumente bestanden. Native net11.0-Kompilation und weitere Plattformen
  bleiben separat zu prüfen.
- Nachweise: artifacts/sdk-packages/1797713882216-173a0364/report.json,
  cleanup.json, sbom/ und net11-runtime-report.json.
- Die native Windows-/Linux-x64-Abnahme muss weiterhin auf geeigneten
  CI-Runnern erfolgen; der lokale x64-Emulationsfehler ist kein
  bestandener Plattformnachweis.

## Phase H – SDK-Beispiele und Dokumentation (19.12.2026)

- [Creation SDK Guide](../docs/examples/creation-sdk/README.md) mit
  vier vollständigen C#-Beispielen, exakten Paketnamen, Feed- und
  Lockfile-Konfiguration, ausdrücklicher nativer Lizenzinitialisierung,
  Stream-/Datei- und Fontanforderungen, Format-, Runtime- und Supportgrenzen.
- Alle vier publizierbaren Beispiel-Quelldateien separat aus frischen
  Paketconsumer-Projekten ohne Projektverweise ausgeführt. PDF, DOCX,
  XLSX sowie alle drei Bundle-Ausgaben erzeugt; Quell- und Ausgabehashes
  im Paketbericht verankert. Keine Testlizenz oder SDK-Binärdatei
  in den öffentlich vorgesehenen Website-Downloads.
- Get started verlinkt die Anleitung; die Website bezeichnet die
  NuGet-Distribution weiterhin als ausstehend. 99 Website-Tests,
  195 Dokumentationsprüfungen, Doku-Audit ohne unzugeordnete Pfade,
  Website-Build erfolgreich. Release-Fragment behält den Impact patch
  und verlinkt die neue Anleitung.
- Paket-README je Kundeneinstieg übernimmt den exakten Beispielquelltext
  und den synthetischen Versionspin. Technische Abhängigkeiten erhalten
  einen Hinweis auf transitive Installation. Die abschließende
  geschützte Paketabnahme prüft diese README-Dateien mit den übrigen
  Paketdateien über den Dokumentationsmanifest-Hash.

- Abschließende Kandidatenabnahme mit aktualisierten Paket-READMEs:
  artifacts/sdk-packages/1797714261031-58d6468e/report.json und cleanup.json.
  349/349 Consumer-Prüfungen, vier separat ausgeführte Beispiele,
  50/50 veröffentlichte Consumer-Prüfungen in .NET 10 und .NET 11
  Linux ARM64, Lastbaseline und 36 parallele Dokumente je Lauf.
  HTTP-PDF-Export und Worker-XLSX auch unter .NET 11.0.1 bestanden.
  Phase H technisch abgeschlossen. Die native .NET-11-Kompilation,
  native x64-Plattformabnahmen und rechtliche/operative Releasegates
  bleiben separat offen. Die PDF/A-/PDF/UA-Validierungen stammen aus
  dem vorherigen Paketlauf mit demselben Erzeugungscode;
  die abschließende Wiederholung fokussierte Paketdokumentation und Hosting.

## Gesamtreview vor Phase I (19.12.2026)

Geprüft wurden der gesamte Änderungsstand gegenüber develop
(einschließlich ungetrackter neuer Projekte), die SDK-Paketgraphen,
Creation-API-Grenze, Lizenzaufnahme, Capability-Prüfungen, Continuations,
Typweiterleitungen, Dokumentations-/SBOM-Integrität und CI-Abnahmewege.

### Befunde und Korrekturen

| Priorität | Befund | Korrektur |
|---|---|---|
| P2 | Workbook.Name und Worksheet.Name konnten bei behaltenen Builder-Objekten ohne document.edit bzw. mit falschem Produktgrant gesetzt werden. | Beide Setter prüfen Produkt und Capability vor Mutation. Negativtests für Produktwechsel und Export-only sowie Positivtest mit Create/Edit-Grant. Die bewusst öffentlich veränderbaren DTOs bleiben Datenmodelle; Export prüft separat. |
| P2 | Ein manuell aufgerufenes SDK-Pack mit expliziten Protection-Parametern war nicht zwingend als synthetischer Rehearsal markiert. | Pack-Target verlangt den derzeit einzigen unterstützten Rehearsal-Modus. Reguläre Hersteller-Paketproduktion muss in Phase I implementiert werden. Der direkte Target-Aufruf ohne Rehearsal wird nachweislich abgelehnt. |
| P2 | Native x64-SDK-Tests waren an die lange Import-/OCR-Abnahme gekoppelt; Änderungen an neuen Beispielen und Vendor-Nachweisen lösten die SDK-CI nicht zuverlässig aus. | Eigenständige Matrix mit Linux x64, Windows x64, macOS ARM64/Intel, Architektur-Guard, getrenntem Upload und passenden Triggern. Native Runner-Läufe bleiben tatsächlich auszuführen. |
| P3 | Zwei bestehende Compilerwarnungen in betroffenen Create-Exportern (nullable CellStyle, veraltete ClosedXML NamedRanges-API). | Äquivalente Nullprüfung und aktuelle DefinedNames-API. |

### Unabhängige Regression und Kompatibilität

- Lizenz 241/241, Generator 154/154, PDF-Infrastruktur 83/83,
  Word 6/6, Spreadsheet 15/15, Creation-Profil 4/4. Insgesamt 503/503.
  Generator, Word, Spreadsheet und Creation-Profil nach den Korrekturen
  erneut vollständig bestanden. Betroffene API-Tests vor Korrektur
  242/242; abschließende Wiederholung separat protokolliert.
- Binäre Kompatibilitätsprobe mit regulärem Generator-Graph: develop
  db18d7352e3236b248d09bf95ce05de7f9b3c49d aus Git archiviert und gebaut.
  Derselbe bereits kompilierte Consumer (SHA-256
  832a5df0c7f6477f194f6d5bf5ca7de92116d018b590c3240005d0d7f5a487dc)
  erzeugte in altem und neu aufgelöstem regulärem Assembly-Graph PDF,
  DOCX, XLSX; E-Rechnungs-Typidentität und Type.GetType-Auflösung bestanden.
  Nachweis artifacts/sdk-review/binary-compatibility-report.json.
  Dies prüft ausgewählte binäre Aufrufe, nicht die gesamte öffentliche
  API oder einen Austausch einzelner DLLs ohne aktualisierte Host-Abhängigkeiten.
- Echte net11.0-Kompilation: alle vier Kundeneinstiege separat mit
  offiziellem .NET-11-SDK im Linux-ARM64-Container aus den isolierten
  Feeds restauriert, kompiliert und ausgeführt. Sechs Ausgaben und identische
  geschützte DLL-Hashes. Graphprüfung ohne NPOI, passende First-Party-Versionen.
  Nachweis artifacts/sdk-packages/1797714759916-49f80d9d/report.json.
- 297/297 Node-Contract-/Versionierungsprüfungen, 195/195
  Dokumentationsprüfungen und 99/99 Website-Tests. Dokumentationsguide
  beschreibt die tatsächlich ausgeführte net11.0-Kompatibilität.
- Noch offen: native Windows-/Linux-x64-Ausführung (CI vorbereitet,
  ohne Push/Commit keine neuen Runner gestartet), vollständige fachliche
  E-Rechnungsvalidierung mit freigegebenen offiziellen Artefakten,
  manuelle Accessibility-/Viewer-Prüfung, erweiterte Dauerlast und
  rechtliche Lizenz-/Native-Asset-Freigabe. Die Hersteller- und
  Publisher-Custody bleibt eine eigenständige Owner-Entscheidung.

### Abschließender Review-Nachweis

- Finaler Kandidat: artifacts/sdk-packages/1797714916466-cfc8f13b/
  (report.json, cleanup.json, sbom/, sbom-schema-validation.json,
  sdk-vulnerability-audit.json). 355/355 Consumer-Prüfungen; 107/107
  Sicherheitsprüfungen vor und nach Obfuskierung einschließlich sechs
  neuer Namenssetter-Fälle. Alle vier net10.0- und net11.0-Beispiele
  erstellt; net11.0-Compiler 11.0.101. Alle fünf externen PDF-Validator-
  Fälle bestanden, inklusive drei PDF/A-3b-E-Rechnungen.
- 242/242 betroffene API-Regressionsfälle auch nach den Korrekturen
  bestanden (artifacts/native-engine-tests/1797714964149-c3f5fe7c/).
  503/503 Framework-/Lizenzregressionen, darunter die 179 betroffenen
  Generator-/Word-/Spreadsheet-/SDK-Tests nach der Korrektur erneut
  erfolgreich.
- Alle vier SPDX-Dokumente des finalen Kandidaten erneut gegen SPDX-2.3-
  Schema validiert. Frischer NuGet-Audit mit allen 24 tatsächlichen
  Bundle-Abhängigkeiten, Warnungen als Fehler, keine Befunde. Die
  SDK-Candidate- und Test-Trust-Artefakte wurden bereinigt.
- Offene Freigaben siehe oben. Phase G bleibt wegen der nativen x64-,
  offiziellen XML-Regel- und manuellen Abnahmen offen. Phase H bleibt
  technisch abgeschlossen. Kein Commit, Push oder Release durchgeführt.

## Phase I/J – technische Signierung und Feed-Vorbereitung (19.12.2026)

- Geprüfter Feature-Commit: `6eeee252e098d6f933c51567ccf5adf16f484fd6`,
  lokal und auf dem Remote-Featurebranch vorhanden. Release-Fragmentprüfung
  gegen develop bestanden. Plattform-CI direkt per workflow_dispatch
  gestartet, [Run 50541354111](https://github.com/silentdevcore/Canvas/actions/runs/50541354111).
- Native Linux-x64-Abnahme: 355/355 Consumer- und 107/107 Sicherheitsprüfungen
  bestanden, tatsächlicher Runner linux/x64. macOS ARM64 ebenfalls 355/355
  und 107/107 erfolgreich. Berichte unter artifacts/sdk-ci/50541354111/
  ubuntu-24.04 und macos-15. Der frühere Emulationsfehler ist damit
  für den nativen Linux-x64-SDK-Lauf nicht reproduziert.
- Hersteller-Preflight im Prepare-Modus erfolgreich, Deployment-Modus
  erwartungsgemäß blockiert. Produktionsprovider, Key-/Backup-Custody,
  Secret-Storage, authentische öffentliche Herstellertrust-Einträge und
  Live-Abnahme bleiben offen. Native Herstellerlizenz und NuGet-
  Author-Zertifikat verwenden getrennte Schlüssel.
- Interner [Distributions- und Signierungsleitfaden](../operator-docs/PVAD.Native-Sdk-Distribution.md)
  beschreibt Freigabe, Trust-Verantwortung, RFC-3161-Zeitstempel,
  Revocation, unveränderliche Paket-Promotion, Publisher- und private
  Repository-Voraussetzungen. Die bestehende Owner-Deferral gilt weiter.
- Technischer Probe-Lauf artifacts/sdk-packages/1797715585387-afa0d008:
  Alle zehn geschützten SDK-Paketarchive mit kurzlebiger synthetischer
  Author-Signatur versehen und verifiziert. Unsignierte Ausgangsarchive
  unverändert, nichtsignaturbezogene ZIP-Einträge identisch. Separater
  privater lokaler Feed mit `signatureValidationMode=require`, expliziten
  Author-/Repository-Fingerprints, Source Mapping, frischem Cache und
  Lockfile-Restore. Alle zehn signierten First-Party-Archive, DLL-Hashes
  sowie drei Bundle-Ausgaben geprüft. Falscher Signer, manipuliertes
  Archiv und unsignierter Feed wurden abgelehnt.
- Die temporäre Test-Root-Vertrauensstellung existiert ausschließlich
  im kurzlebigen Linux-Container; Host und eingebetteter Herstellertrust
  bleiben unverändert. Kein Timestamp und keine online CRL-Abfrage;
  NU3002/NU3018/NU3027 sind dokumentierte Grenzen des isolierten Tests.
  Keine synthetischen Schlüssel oder Paketbinärdateien dauerhaft behalten.
- Reale private oder öffentliche Repository-Einrichtung, Publisher-
  Zertifikatregistrierung, vertrauenswürdiger produktiver Timestamp und
  vollständige rechtliche/operative Freigabe bleiben offen. Keine
  öffentliche NuGet-Publikation oder produktive Schlüsselbereitstellung.

### Ergänzte Abnahme der signierten Kandidaten

- Abschlusslauf artifacts/sdk-packages/1797715767362-7faba57d/report.json,
  cleanup.json und sbom-schema-validation.json: 355/355 SDK- und
  107/107 Sicherheitsprüfungen. Alle zehn Author-signierten Pakete
  unverändert außer Signatureintrag, 24 Drittanbieterarchive im strikten
  Restore hashgenau abgeglichen, Bundle-Consumer erzeugt PDF/DOCX/XLSX.
  Falscher Signer, manipulierte und unsignierte Pakete abgelehnt.
  Vier ursprüngliche und vier signierte SPDX-Manifeste validiert;
  signierte SHA-256-Archivhashes entsprechen den jeweiligen SBOMs.
  Isolierte Trust- und Paketartefakte vollständig bereinigt.
- 298/298 Contract-/Versionierungstests und 195/195 Doku-Prüfungen.
- Windows-x64-SDK-CI bestanden: artifacts/sdk-ci/50541354111/windows-2025/
  1797715451696-4a17f1ce/report.json, 355/355 Consumer- und 107/107
  Sicherheitsprüfungen. Alle drei P0-SDK-Runner bestanden auf
  Commit 6eeee252. Native-Issuer-CI 69/69 Tests bestanden; echte
  Produktionsherstellung bleibt blockiert. Der umfassendere native
  Linux-Plattformlauf auf demselben Commit ist ebenfalls grün.
- Phase I/J lokal technisch vorbereitet. Die neuen optionalen
  Signatur-/Feed-Rehearsal-Dateien wurden nach dem oben genannten
  Feature-Commit entwickelt und sind noch nicht committet. Native
  CI-Nachweise beziehen sich auf den gepushten Commit; die lokale
  Signaturabnahme auf den anschließenden Arbeitsstand.

## Finales Review vor dem Merge (20.12.2026)

Der vollständige GitHub-Lauf 50541354111 auf 6eeee252 ist beendet:
13/16 Jobs erfolgreich. Alle vier SDK-Runner einschließlich macOS Intel
sowie alle geschützten Plattform-Paketläufe und der Hersteller-Issuer
bestanden. Die drei allgemeinen Licensing-Jobs stoppten am selben
Importer-Surface-Gate (Schritt 28), somit fehlen deren nachfolgende Tests.

- **P1 CI-Blocker:** PdfTextElement-Fingerprint war bereits auf develop
  veraltet. Commit 773fc354 ergänzte die drei öffentlichen Modelldaten
  CharacterSpacing, WordSpacing und HorizontalScaling. Neu kompiliertes
  Surface-Inventar von 335 Typen verglichen, genau ein Hash abweichend.
  Nach Entfernung der neun neuen Property-/Accessor-Einträge ergibt sich
  wieder exakt der alte Hash. Nur der überprüfte neue Hash wurde
  übernommen; Modellklassifikation und Admission-Coverage unverändert.
  Lokaler Verify-Lauf artifacts/native-test-sessions/82ed1aaf-19cf-487d-8fc0-80477a7aa6e1/
  erfasst 4.723 Member, 162 geschützte Member, 3.727 Importer- und 62
  Image-Prüfungen. Für 161/162 geschützte Member sind alle drei
  Lizenzphasen nachgewiesen; der reale Embedded-OCR-Positivtest bleibt
  auf macOS ARM64 offen und benötigt native CI.
- **P2 Signatur-Rehearsal-Isolation:** Der Consumer-Container erhielt
  vorher dasselbe Mount wie der Signer und konnte damit das synthetische
  PFX lesen; außerdem war der signierte Feed beschreibbar. Jetzt liegt
  das PFX in einem separaten Signer-only-Mount; Consumer prüft die
  Abwesenheit des PFX und erhält den signierten Feed read-only. Weitere
  Tests und Freigaben bleiben für die reale Produktion getrennt.
- 298/298 Contract-/Versionierungstests, 195/195 Doku-Prüfungen,
  Release-Fragmentprüfung gegen develop bestanden.
- Kein Merge vor abschließender CI-Korrekturabnahme und Nutzerfreigabe.
- Wiederholte lokale Signaturabnahme nach Isolation: 355/355 Package-
  Consumer-Checks, 107/107 Sicherheitschecks, zehn signierte Pakete,
  24 hashgeprüfte Abhängigkeiten und erfolgreiche strikte Feed-Restores.
  Alle drei Negativkontrollen bestanden; Consumer hatte keinen PFX-Mount.
  Nachweis artifacts/sdk-packages/1797749507614-3e161a63/report.json
  und cleanup.json. Die Produktions-Timestamp-/CRL-Gates bleiben offen.
