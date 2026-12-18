# PVAD – Technische Vorbereitung der endgültigen Löschung

Stand 18.12.2026 · Arbeitspaket D · Entwurf und technische Vorabnahme

Das Dokument konkretisiert das [Aufbewahrungs- und Löschkonzept](PVAD.Production-Retention-Readiness.md) sowie das [Detailinventar](PVAD.Production-Retention-Data-Inventory.md). Die endgültigen, personenbezogenen Aufbewahrungs- und Löschregeln stehen noch zur fachlichen Freigabe. Der vorgelagerte technische Schritt ist ein geschützter, ausschließlich lesender Erasure-Preflight. Eine vorgemerkte Schließung oder Archivierung ist ein eigener Status und kein Nachweis vollzogener Löschung.

## 1. Implementierter technischer Teilstand D.1

- Systemstatus in PVAD Admin bietet die Prüfung fälliger Schließungen mit Seitenbegrenzung sowie eines bestimmten Designer-Dokuments.
- [PvadErasurePreparationService](../PVAD.WebApi/Application/Retention/PvadErasurePreparationService.cs) ermittelt direkte FK-Verweise auf User, Organization beziehungsweise DesignerTemplate aus dem aktuellen EF-Modell. Die Anzahl wird je FK ermittelt, also kann ein Datensatz mehrfach gezählt werden. Die Anwendung liest keine Payload- oder Dokumentinhalte für die Anzeige. Zusätzliche logische Referenzen (Closure TargetId, kanonischer OAuth Subject) werden getrennt gezählt.
- Der User-Preflight berücksichtigt bekannte Organisationen aus den direkten FK-Verweisen einschließlich entfernter Memberships, SourceOrganizationId und der Ursprungsorganisation des Antrags. Ein Hold in einem solchen Bereich oder ein globaler Hold wird konservativ als Blocker ausgewiesen. Verknüpfungen durch Sekundärschlüssel, Freitext/JSON, externe Speicher, relationale Untergraphen und frühere Backup-Kopien sind noch gesondert zu untersuchen. Die Planprüfung ist eine Folge read-only Abfragen und keine atomare Ausführungsentscheidung.
- Die Dokumentprüfung zählt Versionen, Code-Workspaces und Code-Workspace-Versionen; sie erkennt widersprüchliche Mandanten-/Template-/Versionsbezüge und Publikationsreferenzen. Auch ein lange archiviertes Dokument benötigt einen ausdrücklichen Löschauftrag und eine genehmigte Frist. Benutzerlöschung darf Organisationsdokumente allein aufgrund eines Actor- oder Creator-Bezugs nicht entfernen.
- Der Preflight zeigt fehlende Approval-Entscheidungen, gehaltene Kategorien, geschützte Evidenz und FK-Restriktionen. Er liefert `CanExecute: false`; aktuell gibt es keinen finalen Executor oder Lösch-Endpunkt. Er ist über die bestehende SystemAdministrator- und No-Store-Grenze in [AdminRetentionController](../PVAD.WebApi/Controllers/AdminRetentionController.cs) erreichbar.
- Konto-Schließungsanträge betreffen die Identität global. Antrag und Storno sind nun für dieselbe authentifizierte Person auch nach Wechsel der Organisation auffindbar. Unternehmensanträge bleiben an die aktive Organisation und Berechtigung gebunden.

## 2. Ausführungsmodell zur Entscheidung D.2

Die folgenden Phasen sollen in einem dauerhaften Workflow zusammenarbeiten. Die Regeln, erlaubten Zustandsübergänge, Fristen und Ausnahmetatbestände sind bei der Umsetzung gegen B.2 abzugleichen.

| Phase | Eingabe und Übergang | Verbindliche Nachweisbedingung |
|---|---|---|
| Auftrag | Autorisierte Identität, Zieltyp und Ziel-ID, Tenant-Kontext, Regelversion, Zeitpunkt und fälliger Termin. Ein ausdrücklicher Dokument-Löschauftrag ist von Archive zu unterscheiden. Individuelles Löschbegehren mit gesonderter Berechtigungs-/Fristprüfung. | Authentifizierung, Berechtigung, Eigentümerschaft, CSRF und nachvollziehbare Minimal-Evidenz; je Ziel genau ein offener Auftrag. Historische Duplikate zur Entscheidung vorlegen. |
| Widerruf | Bestehendes Schließungsfenster, bis zur Fälligkeit widerrufbar. | Last-Admin-/Owner-Transfer, Exportmöglichkeiten und Zugang des rechtmäßigen Antragstellers zur Storno-Funktion prüfen. Nach Storno keine alten API-Keys oder Sessions wieder aktivieren. |
| Vorbereitung | Fälligen Auftrag erneut prüfen, Daten- und Speicherplan erstellen, Rechts-/Aufbewahrungsregel je Datenkategorie eindeutig bestimmen. | Referenzplan, aktueller Hold-Abgleich, Datenbesitzer, aktive Freigaben und Nachweisfristen; fehlende Entscheidungen blockieren Ausführung. |
| Sperren und Bearbeitung | Zugriff nach genehmigter Regel sperren, laufende Jobs koordinieren und neue Writes verhindern. Worker übernimmt exklusiv begrenzte Arbeit. | Gemeinsamer synchronisierter Zustandsübergang für Auftrag, Ziel und Hold-Entscheidung. Bei gleichzeitigem Hold oder Write darf keine veraltete Vorabnahme als Löschvollmacht dienen. |
| Datenbank | Löschbare Felder/Zeilen in referenziell gültiger Reihenfolge entfernen. Geschützte Belege nach genehmigter Regel minimieren und für verbleibende Zwecke beschränkt erhalten. | Atomare Transaktionen pro konsistenter Graph-Einheit; echte PostgreSQL-Constraints und Trigger bleiben wirksam. Identitätsbezüge mit verbleibendem Zweck dürfen kontrolliert pseudonymisiert werden, solange der Zweck und Zuordnungsbedarf dokumentiert sind. |
| Dateien und externe Systeme | Nachweise für Dateilöschung, Objekt-Versionen, Provider, Cache und Client-State. | Datenbank-/Storage-Teilfehler dauerhaft erfassen, Wiederholung muss idempotent sein. Kein Completed vor bestätigtem Abschluss aller auszuführenden Phasen. |
| Backup und Abschluss | Minimaljournal für Wiederherstellung, tatsächlicher Nachweis der aktuellen Löschung und der verbleibenden genehmigten Aufbewahrung. | Restore bleibt gesperrt, bis neuere Lösch- und Hold-Ereignisse wieder angewandt wurden. Backup-Auslauf und Provider-Bestätigungen berücksichtigen. |

Vorgeschlagene technische Form: den AccountClosureRequest um einen eindeutigen Ausführungszustand ergänzen oder ein zugeordnetes, dauerhaftes Ausführungsjournal verwenden. Dokument-Löschaufträge benötigen eigene Ziel- und Revisionssemantik. Regelversion, Arbeitsstatus, stabile Fehlercodes, Wiederholungszeitpunkt und Minimal-Evidenz speichern. Keine gelöschten Dokumentinhalte, Emailadressen oder freien Payloads im Ausführungsjournal. Ein Worker muss fällige Aufträge atomar übernehmen; vorhandene Job-Lease-Muster sind zu prüfen, ohne fällige account-closure und Dokumentjobs zu vermischen.

## 3. Reihenfolge und Grenzen je Ziel

### Persönliches Konto

1. Bestehende Sessions, Action Tokens, OAuth-/Identity-Zugänge und individuelle Präferenzen erfassen. Die derzeitige Konto-Schließung widerruft vorhandene Sessions. Ein erneutes Login ist im existierenden Ablauf weiterhin möglich; die endgültige Zugangssperre und eine begrenzte Wiederherstellungs-/Storno-Sitzung müssen konsistent entworfen werden.
2. Aktive und historische Mitgliedschaften, Seats, Rollen, persönlich besessene Native-Lizenzen, Anfragen und Actor-Bezüge prüfen. Organisationsdaten, an denen mehrere Personen beteiligt sind, verbleiben bei der Organisation. Unternehmensverantwortung/letzten Administrator vor endgültigem Austritt klären.
3. Nach Freigabe direkte Identifikatoren (Name, Email, Telefonnummer, Credentials usw.) entfernen oder ein minimal erforderliches, gesperrtes pseudonymes Referenzmodell vorsehen. Ein Pseudonym ist weiterhin personenbezogen, solange Zuordnung möglich ist. Aktive signierte Lizenzartefakte und rechtliche Evidenz können personenbezogene Inhalte enthalten; die tatsächliche Aufbewahrung/Minimierung ist je Klasse zu entscheiden.
4. Erst nach Freigabe sämtlicher abhängiger Nachweise endgültige Löschung der verbliebenen Referenzidentität. Die tatsächlichen Datenbank-Restriktionen bestimmen den zulässigen Zeitpunkt. Der Audit-Trigger verhindert sogar das durch SetNull ausgelöste Update eines Audit-Events, so dass ein einfacher User-Delete auch bei ansonsten leerem Graph scheitern kann. Die kontrollierte Behandlung solcher Evidenz ist eine eigene Design- und Rechtsentscheidung. Keine Triggerabschaltung.

### Organisation

1. Sicherstellen, dass die gültige Schließung zu dieser Organisation gehört, die fällige Phase erreicht ist und keine offene Eigentums-/Hold-Frage vorliegt.
2. API Keys, ServiceAccounts, Sessions und laufende Jobs kontrolliert ruhigstellen. Mitglieder, die anderen Organisationen angehören, behalten dort ihre Identität, Rechte und Inhalte. Seats, Rollen, Entitlements und weitere abhängige Zeilen gemäß Detailinventar ordnen.
3. Organisationsgebundene Dokumente, Versionen, Code-Workspaces, Objekte und Annotation-Sidecars nach bestätigter Policy bearbeiten. Private Kundenkopien und fremde Mandantendaten bleiben außerhalb des Zielumfangs.
4. Subscription-/Nutzungs-/Lizenz-/Evidenzdaten gesondert nach genehmigtem Zweck behalten, minimieren oder fristgerecht löschen. Solange unveränderliche Daten den Organisationsschlüssel benötigen, ist eine verbleibende minimale Referenzorganisation zu prüfen.
5. Der aktuelle Login schließt geschlossene Organisationen aus der aktiven Membership-Auswahl aus. Der Antragsteller kann die Organisation innerhalb einer bestehenden Sitzung stornieren; für einen erneuten Login nach Verlust dieser Sitzung oder nur einer geschlossenen Mitgliedschaft ist ein begrenzter Wiederherstellungs-/Stornoablauf erforderlich. Dieses Verhalten ist vor Aktivierung des Purge-Workers zu lösen.

### Designer-Dokument

1. Erst ausdrücklichen Löschauftrag, genehmigte Frist, erwartete Revision, Eigentümerschaft und Holds prüfen. Archive allein löst keine finale Löschung aus.
2. Alle zugehörigen Workspace-/Template-Versionen, den Publikationspointer und Originaldateien ermitteln. Inkonsistente Versionen, die von anderen Templates referenziert werden, blockieren. Referenzierte Assets können zwischen Templates geteilt werden; die endgültige Asset-Freigabe erfordert gesonderten Reverse-Reference-Nachweis innerhalb des Mandanten.
3. In einer konsistenten Datenbanktransaktion die erlaubte Publikationsreferenz lösen, dann abhängige Workspace-/Template-Versionen und Template entfernen. Die bereits konfigurierten Cascade-FKs werden in der realen Datenbankprobe mit einem synthetischen Graph getestet. Der Test rollt die gesamte Transaktion zurück.
4. Inhalte außerhalb dieses Graphs (Dateien, Viewer-Sidecars, Projekte, heruntergeladene PVADP/PVADS und Kopien) müssen nach ihrem eigenen Speicher- und Eigentumsmodell behandelt werden. Dateilöschung ist keine Datenbanktransaktion. Abschluss erst nach wiederaufnehmbarer Verarbeitung und Nachweis.

## 4. Noch zu entscheidende Implementierungsschritte

- [x] D.1: geschützter, read-only Account-/Organisation-/Dokument-Preflight implementieren, Referenzen und Hold-Blocker anzeigen, globale persönliche Anträge korrekt adressieren.
- [ ] D.2: Fristkatalog je Feld-/Zweckgruppe und Nachweis-Strategie nach B.2 bestätigen. Architekturentscheidung für dauerhafte Löschaufträge, geschützte Evidenzreferenzen, Pseudonymisierung und explizite Dokumentaufträge treffen.
- [x] D.3a: PostgreSQL-Zielsperre serialisiert neue Konto- und Organisationsanträge sowie Stornos. Ein Storno eines historischen Duplikats öffnet die Organisation erst wieder, wenn kein weiterer Pending-Antrag besteht. Gleichzeitige Anträge je Ziel ergeben einen erfolgreichen Antrag und einen Konflikt. Alte Duplikate bleiben sichtbar.
- [ ] D.3b: Beschränkte Wiederherstellungs-/Storno-Sitzung und zukünftigen Ausführungszustand einschließlich Hold-Synchronisation und dauerhafter Eindeutigkeit für alle Schreibpfade implementieren.
- [ ] D.4: Autorisierten Executor samt durable Work-/Retry-/Hold-Modell und Ausführung der genehmigten Datensätze implementieren. Keine automatische Migration vorhandener Archive in Löschaufträge.
- [ ] D.5: End-to-End-Abnahme mit echten authentifizierten Konten in isolierter Umgebung. Benutzer mit mehreren Organisationen, letzter Admin, persönliche/organisationsbezogene Lizenzen, geschützte Nachweise, Legacy- und Sidecar-Dateien, gleichzeitiger Hold, Write/Retry und Ergebnisexport prüfen.
- [ ] E: Backup-/Restore-Löschjournal, Ablauf und Betriebsfreigabe.

Der Preflight hat keine destruktive Route und ändert den Production-Freigabestatus nicht. Die bereits wirksamen Job-, Mail- und E-Invoice-Cleanup-Regeln bleiben in ihren bisherigen Grenzen aktiv.


## 5. Nachweise D.1 und D.3a

- 14/14 API-Tests mit temporärer nativer Testlizenz und PostgreSQL, keine übersprungen. Nachweis: `artifacts/native-engine-tests/1797608980035-800ada8b/licensed-tests.trx`.
- Der tatsächliche PostgreSQL-Audit-Trigger verweigert die indirekte Mutation durch User-DELETE. Der synthetische Dokumentgraph wurde innerhalb einer zurückgerollten Transaktion entfernt; fremde Dokumente blieben erhalten.
- 52/52 Admin-Tests, 63/63 Account-Tests, 194/194 Dokumentationstests, 32/32 Versionierungsprüfungen. Isolierter Admin-Produktionsbuild und Browserprobe mit synthetischen API-Antworten erfolgreich; alle drei Erasure-Requests verwenden GET.
- Dokumentationsaudit: Die zwei internen Retention-Anwendungsdienste sind nicht den öffentlichen Designer-/Handbook-Themen zugeordnet. Die Admin-Bedienung und die geschützten Routen stehen im Operator-Handbuch. Die bestehenden öffentlichen Dokumentationsverträge gelten weiter.
- Finale Ausführung, Frist-/Evidenzfreigabe und Restore-Löschjournal stehen weiterhin aus.
