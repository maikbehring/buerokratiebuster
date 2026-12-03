/**
 * BürokratieBuster – Needle-in-a-Haystack-Testgenerator.
 *
 * Erzeugt rein prozedural einen fiktiven deutschsprachigen Datensatz aus
 * Hosting-Support-Tickets, versteckt darin eine oder mehrere Needles und
 * paketiert ihn auf eine gewünschte Kontextlänge. Kein LLM, keine
 * statische Textdatei – alles deterministisch aus einem Seed.
 */

/* ----------------------------------------------------------------------
   Zufall mit Seed (mulberry32)
   ---------------------------------------------------------------------- */

export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const api = {
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(probability) {
      return next() < probability;
    },
    /** Fisher-Yates auf einer Kopie. */
    shuffle(list) {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
  return api;
}

/* ----------------------------------------------------------------------
   Bausteine
   ---------------------------------------------------------------------- */

const FIRST_NAMES = [
  "Anna", "Bernd", "Claudia", "Dennis", "Elke", "Frank", "Gunda", "Heiko", "Ines", "Jörg",
  "Katrin", "Lars", "Maren", "Nils", "Olaf", "Petra", "Quirin", "Rolf", "Sabine", "Timo",
  "Ute", "Volker", "Wiebke", "Xaver", "Yvonne", "Zoran", "Ahmet", "Meryem", "Ngoc", "Piotr",
];

const LAST_NAMES = [
  "Ahrens", "Berger", "Cordes", "Dörr", "Engel", "Fischer", "Gärtner", "Hansen", "Iversen", "Jung",
  "Krause", "Lange", "Möller", "Neumann", "Osterloh", "Pahl", "Quandt", "Reuter", "Schäfer", "Thiel",
  "Uhlig", "Vogel", "Weber", "Zimmermann", "Kowalski", "Bianchi", "Yilmaz", "Nowak", "Becker", "Scholz",
];

const COMPANY_WORDS = [
  "Nordlicht", "Hansa", "Tannenhof", "Rheingold", "Lindenau", "Elbmarsch", "Waldbach", "Sonnental",
  "Feldstein", "Moorbrück", "Kirchhain", "Alpenrose", "Windmühle", "Stadtwappen",
];
const COMPANY_FORMS = ["GmbH", "GmbH & Co. KG", "e. K.", "AG", "e.V.", "GbR"];

// Feste Ablenkungswörter für Wiederherstellungscodes im Medium-Modus.
const PROJECT_NAMES = [
  "Nordstern", "Adlerhorst", "Birkenwald", "Comet", "Drachenfels", "Eichenhain", "Falkenried",
  "Gipfelsturm", "Hafenlicht", "Igelbau", "Junkerhof", "Kiefernsee", "Lerchenfeld", "Mondtal",
  "Nebelhorn", "Orkan", "Pfauenauge", "Quellgrund", "Rabenstein", "Sternwarte", "Talblick",
  "Ulmenhof", "Vulkan", "Wetterfahne", "Zedernhain",
];

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ohne I, O, 0, 1

export function makeCode(random) {
  const block = (n) => Array.from({ length: n }, () => CODE_LETTERS[random.int(0, CODE_LETTERS.length - 1)]).join("");
  return `${block(1)}${block(2)}-${block(4)}-${block(1)}`;
}

/* ----------------------------------------------------------------------
   Themen: Problem, Analyse, Maßnahme, Lösung
   ---------------------------------------------------------------------- */

const TOPICS = [
  {
    key: "DNS",
    titles: ["Zone aktualisiert, Domain zeigt ins Nichts", "NXDOMAIN nach Nameserver-Wechsel", "MX-Eintrag fehlt nach Umzug"],
    problems: [
      "Seit dem Umzug der Domain auf die Nameserver von mittwald löst {domain} bei einem Teil der Nutzer nicht auf. Bei Tests über verschiedene Resolver hinweg erscheint teils NXDOMAIN, teils eine alte IP-Adresse.",
      "Nach der Anpassung des A-Records im DNS der Domain {domain} erreichen uns Meldungen, dass E-Mails nicht ankommen und die Website sporadisch im Browser über die Continue-Zeile heruntergeladen wird.",
      "Die Subdomain {subdomain}.{domain} löst zeitweise nur über IPv6 auf. Kunden mit reinem IPv4-Anschluss erhalten keine Verbindung.",
    ],
    analyses: [
      "Ein SOA-Abfragevergleich zeigte eine inkonsistente TTL zwischen dem alten und dem neuen Nameserver. Der CNAME für {subdomain} verwies zusätzlich auf einen deaktivierten externen Dienst.",
      "Der Autoritätsvergleich ergab, dass der MX-Zeiger auf einen Host zeigt, der die Zone nicht mehr führt. Für den A-Record war ein Round-Robin mit einer abgeschalteten IP hinterlegt.",
      "Ein \u00fcbergeordneter DNS-Check ergab, dass die Delegation der Subdomain im Parent-Zone-Eintrag noch auf den ehemaligen Provider zeigt.",
    ],
    actions: [
      "Die Zone mit einer einheitlichen TTL von 3600 Sekunden neu ausgerollt, den CNAME entfernt und ein CAA-Eintrag für die neue Zertifizierungsstelle ergänzt.",
      "Der MX-Zeiger auf den Mailserver in der Region Rheinland gerichtet und ein zusätzlicher SPF-Eintrag mit \u201cv=spf1 a mx include:mittwald.de -all\u201c gesetzt.",
      "Die Delegation in der Parent-Zone neu übertragen und mit DNSSEC-Version 13 signiert; Resolver-Cache über die Cache-Flush-Schnittstelle geleert.",
    ],
    resolutions: [
      "Nach etwa zwölf Minuten Propagation löste die Domain von allen acht getesteten Resolvern korrekt auf. Ticket geschlossen.",
      "Der Mailversand wurde mit einer Testmail vom externen Konto bestätigt. Monitoring für MX-Verzögerungen eingerichtet.",
      "Der Kunde meldet wieder stabile Erreichbarkeit von allen Anschlussarten. DNSSEC aktiv.",
    ],
  },
  {
    key: "SSL",
    titles: ["Zertifikat lässt sich nicht erneuern", "Chrome meldet Zertifikatsfehler", "Let's Encrypt-Rate-Limit erreicht"],
    problems: [
      "Die automatische Erneuerung des Let's-Encrypt-Zertifikats für {domain} schlägt seit drei Tagen fehl. Im Log steht ein Timeout beim HTTP-01-Challenge.",
      "Der Browser zeigt für {domain} ein abgelaufenes Zertifikat an, obwohl die Erneuerung über das Panel eingeschaltet ist.",
      "Beim Einrichten eines Wildcard-Zertifikats für *. {domain} meldet die ACME-Anfrage ein Rate-Limit.",
    ],
    analyses: [
      "Die .well-known/acme-challenge/-Route wurde durch eine Weiterleitung auf HTTPS abgefangen, die das Panel für die HTTP-01-Prüfung fälschlich eingerichtet hat.",
      "Im Zertifikatspeicher lag ein manuell hochgeladenes Zertifikat, das die automatisch erneuerte Version überschattet hat.",
      "Für dieselbe Domain wurden mehrere Zertifizierungsstellen parallel angefragt; die Wiederholungen haben das Limit von fünf Fehlversuchen pro Stunde ausgelöst.",
    ],
    actions: [
      "Die Weiterleitung für den ACME-Pfad ausgenommen, den Webroot neu gesetzt und die Erneuerung über die TLS-Schnittstelle erneut angestoßen.",
      "Das manuelle Zertifikat identifiziert, entfernt und die Domain wieder der automatischen Verwaltung zugeordnet.",
      "Die offenen ACME-Warteschlangeneinträge bereinigt und nach Ablauf des Rate-Limits ein DNS-01-Challenge über den TXT-Eintrag verwendet.",
    ],
    resolutions: [
      "Das Folgezertifikat wurde am selben Tag ausgestellt, HTTPS mit A+-Bewertung geprüft.",
      "Der Zertifikatsfehler ist behoben, die Erneuerung läuft wieder automatisch.",
      "Wildcard-Zertifikat ausgestellt und die Erinnerung für die nächste Erneuerung eingerichtet.",
    ],
  },
  {
    key: "PHP",
    titles: ["500er nach PHP-Umstellung", "Fatal Error nach Update", "Externe Erweiterung fehlt"],
    problems: [
      "Nach der Umstellung von PHP 8.1 auf 8.3 liefert {domain} auf allen Verteifern tiefen Seiten HTTP 500. Die Startseite lädt normal.",
      "Ein Update des Shopsystems hat einen Fatal Error in der Anwendung ausgelöst. Die Seite bleibt mit leerer Ausgabe stehen.",
      "Eine Anwendung benötigt die PHP-Erweiterung {ext}, die in der aktuellen Umgebung nicht geladen wird.",
    ],
    analyses: [
      "Das Error-Log zeigt einen Deprecated-Hinweis auf eine nicht deklarierte statische Methode, die als Fatal Error behandelt wird. Zusätzlich war die memory_limit-Grenze zu niedrig.",
      "Ein Plugin ruft eine Funktion auf, die in PHP 8.3 entfernt wurde. Die Fehlermeldung im Log verweist auf die Autoload-Routine.",
      "Die Erweiterung war im Docker-Basisimage vorhanden, im gewählten PHP-Stack aber nicht aktiviert.",
    ],
    actions: [
      "Die Anwendung auf die aktuelle Version gebracht, memory_limit auf 512 MB gesetzt und den opcache nach dem Deploy geleert.",
      "Das inkompatible Plugin deaktiviert, einen kompatiblen Release eingespielt und einen Rollback-Punkt vor dem Update dokumentiert.",
      "Die Erweiterung über die PHP-Konfiguration aktiviert und den FPM-Pool neu geladen.",
    ],
    resolutions: [
      "Alle Seiten liefern wieder 200, die Ladezeit liegt unter 400 ms.",
      "Der Shop läuft mit der neuen Version, Warenkorb und Checkout sind getestet.",
      "Die Anwendung erkennt die Erweiterung und läuft stabil.",
    ],
  },
  {
    key: "MySQL",
    titles: ["Datenbank antwortet langsam", "Verbindung abgelehnt (max_connections)", "Tabellen-Reparatur nötig"],
    problems: [
      "Seit heute Nacht sind Abfragen auf {domain} deutlich langsamer. Einige Seiten laufen in einen Gateway-Timeout.",
      "Die Anwendung meldet \u201eToo many connections\u201c. Besucher erhalten eine Fehlerseite.",
      "Nach einem Stromausfall im Rack meldet die Datenbank einen beschädigten InnoDB-Primärschlüssel. Die Anwendung zeigt teilweise leere Listen.",
    ],
    analyses: [
      "Das Slow-Query-Log zeigt zwei Volltabellen-Scans auf der logging-Tabelle ohne Index. Der Buffer-Pool war zudem für die Datenbankgröße zu klein.",
      "Die Anwendung öffnete pro Request eine neue Verbindung, ohne sie freizugeben. Nach zwei Stunden war der Pool erschöpft.",
      "Ein Check der InnoDB-Dateien ergab eine inkonsistente Seite. Die automatische Reparatur war deaktiviert.",
    ],
    actions: [
      "Einen Index auf der Spalte created_at ergänzt, den Buffer-Pool auf 2 GB erhöht und die langsame Abfrage umgeschrieben.",
      "Die Datenbank-Proxy-Schnittstelle aktiviert und die Anwendung auf persistente Verbindungen mit Fallback umgestellt.",
      "Die betroffene Tabelle offline gesichert, mit InnoDB-Reparatur neu aufgebaut und die Datenintegrität geprüft.",
    ],
    resolutions: [
      "Die Abfragezeit sank von 4,2 Sekunden auf 40 Millisekunden. Der Timeout tritt nicht mehr auf.",
      "Die Verbindungszahl bleibt stabil bei unter 80. Fehlerseite erledigt.",
      "Alle Tabellen sind konsistent, die Anwendung zeigt wieder vollständige Listen.",
    ],
  },
  {
    key: "WordPress",
    titles: ["Weißer Bildschirm im Backend", "Automatische Updates hängen", "Hack durch veraltetes Plugin"],
    problems: [
      "Das WordPress-Backend von {domain} zeigt seit dem letzten Plugin-Update nur einen weißen Bildschirm. Das Frontend lädt.",
      "Die automatischen Updates bleiben bei \u201eWartungsmodus\u201c hängen, Besucher sehen kurzzeitig eine Wartungsseite.",
      "Auf {domain} wurde ein unbekanntes Admin-Konto angelegt und Spam-Links in Beiträgen eingefügt.",
    ],
    analyses: [
      "Das Fehler-Log verweist auf ein Plugin, das mit PHP 8.3 nicht kompatibel ist. Zusätzlich war der Speicher für die Admin-Ajax-Anfragen zu knapp.",
      "Eine abgebrochene Update-Routine hat die .maintenance-Datei hinterlassen und einen halben Plugin-Ordner zurückgelassen.",
      "Die Malware-Prüfung fand verschleierte Skripte im Theme und eine geänderte .htaccess. Ein Benutzerkonto mit verdächtiger E-Mail war aktiv.",
    ],
    actions: [
      "Das Plugin über die Kommandozeile deaktiviert, den Speicher erhöht und ein kompatibles Update eingespielt.",
      "Die .maintenance-Datei entfernt, den Plugin-Ordner bereinigt und die Aktualisierung einzeln nachgezogen.",
      "Das fremde Konto entfernt, alle Passwörter zurückgesetzt, Salze in der Konfiguration erneuert und die Dateien aus dem sauberen Backup verglichen.",
    ],
    resolutions: [
      "Das Backend ist wieder erreichbar, alle Plugins sind aktuell.",
      "Die Updates laufen wieder durch, der Wartungsmodus ist beendet.",
      "Die Malware ist entfernt, die Datei-Integrität geprüft; 2-Faktor-Authentifizierung aktiviert.",
    ],
  },
  {
    key: "Redis",
    titles: ["Cache leert sich unerwartet", "Redis speichert volllaufen", "Sitzungen gehen verloren"],
    problems: [
      "Der Redis-Cache von {domain} leert sich mehrmals täglich von selbst. Login-Sitzungen brechen dadurch ab.",
      "Die Redis-Instanz meldet \u201eOOM command not allowed\u201c. Die Anwendung fällt auf die Datenbank zurück.",
      "Nach einer Wartungsmeldung fehlt der persistente Speicher. Angemeldete Nutzer werden abgemeldet.",
    ],
    analyses: [
      "Der Redis-Betrieb lief ohne Persistenz, und eine zweite Anwendung im gleichen Namespace hat den Speicher mit einem FLUSHDB-Befehl geleert.",
      "Ein unbegrenzter Cache für Slug-Lookups hatte die Speichergrenze erreicht; die maxmemory-Policy war auf noeviction gesetzt.",
      "Der Volume-Mount für den Redis-Datenpfad war beim Neustart verloren gegangen; appendonly war deaktiviert.",
    ],
    actions: [
      "Einen eigenen Redis-Namespace für {domain} angelegt, die Sitzungen auf eine eigene Datenbank umgestellt und die Anwendung von FLUSHDB entkoppelt.",
      "Den Schlüsselraum für die Lookups um 60 Prozent reduziert, das Ablaufdatum gesetzt und die Eviction-Policy auf allkeys-lru umgestellt.",
      "Das Volume neu gebunden, appendonly aktiviert und die Sitzungen aus dem Backup wiederhergestellt.",
    ],
    resolutions: [
      "Der Cache bleibt stabil, die Sitzungen halten einen ganzen Tag.",
      "Die Speicherauslastung liegt bei 60 Prozent, kein OOM mehr.",
      "Die Persistenz läuft, der Neustart-Test war erfolgreich.",
    ],
  },
  {
    key: "Container",
    titles: ["Container startet nach Deploy nicht", "Healthcheck schlägt fehl", "Port-Konflikt im Stack"],
    problems: [
      "Nach dem letzten Deploy startet der Container für {domain} nicht. Das Log endet ohne Fehlermeldung.",
      "Der Healthcheck der Plattform meldet den Dienst als nicht bereit, obwohl der Container läuft.",
      "Beim Ausrollen des Stacks meldet der Orchestrator einen Port-Konflikt mit einem anderen Dienst.",
    ],
    analyses: [
      "Das Image erwartete ein Secret, das im Deploy-Manifest fehlte. Der Container startete mit einem Exit-Code 1 und wurde neu gestartet.",
      "Der Healthcheck rief die Route /health auf, die erst nach dem Warmup antwortet. Das Startfenster war zu knapp.",
      "Ein alter Dienst im gleichen Stack belegte den Port 8080 noch, weil das Downskalieren länger dauerte.",
    ],
    actions: [
      "Das Secret als Referenz ins Manifest aufgenommen, den Startbefehl um eine Warteschleife für die Datenbankergänzt und das Rollout wiederholt.",
      "Die Startzeit erhöht, den Healthcheck auf 120 Sekunden gesetzt und eine Readiness-Route ergänzt.",
      "Den alten Dienst zuerst beendet, den Port im Manifest neu zugeordnet und den Stack in Abhängigkeitsreihenfolge ausgerollt.",
    ],
    resolutions: [
      "Der Container startet und wird gesund gemeldet; das Deploy ist abgeschlossen.",
      "Der Dienst ist nach dem Startfenster zuverlässig bereit.",
      "Der Stack läuft im neuen Portbereich; Monitoring bestätigt Erreichbarkeit.",
    ],
  },
  {
    key: "Backup",
    titles: ["Restore schlägt fehl", "Nächtliche Sicherung übersprungen", "Backup zu alt"],
    problems: [
      "Die Wiederherstellung von {domain} aus dem letzten Backup bricht nach wenigen Minuten ab.",
      "Die nächtliche Sicherung wird seit zwei Tagen übersprungen, ohne dass eine Warnung sichtbar war.",
      "Der Kunde benötigt einen Stand von vor einer Woche, das verfügbare Backup ist jedoch älter.",
    ],
    analyses: [
      "Der Restore-Lauf traf auf eine Datei mit falscher Zugriffsstufe. Der Platz im Zielvolume war zudem knapp.",
      "Der Backup-Job lief in ein laufendes Wartungsfenster und wurde vom Scheduler ausgesetzt.",
      "Die Aufbewahrungsregel war auf 30 Tage gesetzt, die letzte vollständige Sicherung lag aber wegen der übersprungenen Läufe im älteren Stand.",
    ],
    actions: [
      "Die Datei korrigiert, das Zielvolume vergrößert und den Restore in eine neue Umgebung gefahren; anschließend ersetzt die Produktion per DNS-Umschaltung.",
      "Das Wartungsfenster verschoben, die Sicherung nachgezogen und eine Benachrichtigung bei übersprungenen Läufen eingerichtet.",
      "Die snapshots geprüft, die letzte konsistente Kopie ausgewählt und den Stand nach Rücksprache wiederhergestellt.",
    ],
    resolutions: [
      "Die Wiederherstellung war erfolgreich, alle Daten sind vollständig.",
      "Die Sicherung läuft wieder nach Plan, eine Warnung meldet künftig Ausfälle.",
      "Der Kunde hat den gewünschten Stand erhalten; die Aufbewahrung ist auf 14 Tage angepasst.",
    ],
  },
  {
    key: "Performance",
    titles: ["Seitenaufbau deutlich zu langsam", "Time to First Byte zu hoch", "Bildlast bremst Shop"],
    problems: [
      "Die Startseite von {domain} braucht mehr als vier Sekunden bis zum ersten Byte.",
      "Die Ladezeit im Shop liegt bei sieben Sekunden auf Mobilgeräten.",
      "Der Core-Web-Vital-Bericht zeigt für {domain} eine schlechte LCP-Bewertung.",
    ],
    analyses: [
      "Die Server-Antwortzeit war unauffällig; die Anfrage wartete auf einen externen Tracking-Skript-Call ohne Timeout.",
      "Ungesichtete Produktbilder in voller Auflösung dominierten die Ladezeit; zusätzlich fehlten Cache-Header für statische Dateien.",
      "Der größte Anteil waren nicht komprimierte Logos und eine synchrone Schriftart, die das Rendern blockiert hat.",
    ],
    actions: [
      "Das Tracking-Skript asynchron geladen, einen Timeout gesetzt und den Cache für Startseiten-Ergebnisse aktiviert.",
      "Die Bilder in WebP konvertiert, ein responsive srcset ergänzt und die Statik mit einem Jahr Cache-Zeit ausgeliefert.",
      "Schriften vorgezogen geladen, Logos als SVG ersetzt und HTTP/2-Push für kritische Ressourcen aktiviert.",
    ],
    resolutions: [
      "Das erste Byte kommt nach 180 ms, die Startseite lädt unter einer Sekunde.",
      "Die Mobil-Ladezeit liegt bei 2,1 Sekunden, die LCP hat den guten Bereich erreicht.",
      "Der Core-Web-Vital-Wert ist grün; die Ladezeit ist stabil.",
    ],
  },
  {
    key: "SSH",
    titles: ["SSH-Zugang verweigert", "SFTP-Upload schlägt ab", "Key wird nicht akzeptiert"],
    problems: [
      "Der Kunde kann sich nicht per SSH auf {domain} anmelden. Der Server antwortet mit \u201ePermission denied (publickey)\u201c.",
      "Übertragungen über SFTP brechen nach etwa 20 Megabyte ab.",
      "Nach dem Wechsel des Schlüssels wird der neue Schlüssel nicht akzeptiert.",
    ],
    analyses: [
      "Der in der Panel eingetragene Schlüssel hatte einen Zeilenumbruch, wodurch der Fingerprint nicht passte.",
      "Die Verbindung lief über einen Proxy mit einer Datenbegrenzung; zusätzlich fehlte die Client-Auslastung der Bandbreite.",
      "Der Schlüssel war im falschen Format (OpenSSH statt PEM) hinterlegt und die Berechtigungen im Home-Verzeichnis waren zu weit gefasst.",
    ],
    actions: [
      "Den Schlüssel neu im richtigen Format eingetragen, den Fingerprint geprüft und die Berechtigungen auf 600 gesetzt.",
      "Den Upload über die rsync-Schnittstelle neu eingerichtet und die Proxy-Grenzen dokumentiert.",
      "Das Schlüsselformat konvertiert, die Rechte korrigiert und die Anmeldung mit einem Testkonto bestätigt.",
    ],
    resolutions: [
      "Die Anmeldung funktioniert wieder, die Berechtigungen sind korrekt.",
      "Die Übertragungen laufen ohne Abbruch durch.",
      "Der neue Schlüssel wird akzeptiert; alte Schlüssel deaktiviert.",
    ],
  },
  {
    key: "E-Mail",
    titles: ["Mails landen im Spam", "SMTP-Versand blockiert", "Message-ID fehlt"],
    problems: [
      "E-Mails von {domain} landen bei Google und Outlook im Spam.",
      "Der Versand über SMTP scheitert mit \u201e554 5.7.1 Message rejected\u201c.",
      "Empfänger sehen Mails ohne Betreff. Der Anhang fehlt teils.",
    ],
    analyses: [
      "Für die Domain fehlte ein DKIM-Schlüssel, SPF war mit einer Tippfehler-Regel versehen und DMARC stand auf none.",
      "Der Mailserver wurde nicht über die freigegebene Relay-Schnittstelle angesprochen; die Ausgangs-IP war nicht autorisiert.",
      "Die Anwendung setzte keine Message-ID und kodierte Umlaute nicht nach RFC 2047.",
    ],
    actions: [
      "DKIM-Schlüssel erzeugt, SPF auf \u201ev=spf1 include:mittwald.de -all\u201c gesetzt und DMARC auf quarantine umgestellt.",
      "Die Anwendung auf die authentifizierte Relay-Schnittstelle umgestellt und Port 587 mit STARTTLS aktiviert.",
      "Die Message-ID und die Header-Kodierung ergänzt und die Mails neu versendet.",
    ],
    resolutions: [
      "Testmails landen im Posteingang; DMARC-Auswertung bestätigt korrekte Authentifizierung.",
      "Der Versand läuft, keine Ablehnung mehr.",
      "Betreff und Anhänge kommen korrekt an.",
    ],
  },
  {
    key: "Domain",
    titles: ["Domain-Umzug hängt", "Auth-Code ungültig", "WHOIS-Daten blockieren Transfers"],
    problems: [
      "Der Umzug der Domain {domain} bleibt beim Transfer aus. Status bleibt \u201eclientTransferProhibited\u201c.",
      "Der Auth-Code wird bei der Beantragung des Transfers als ungültig abgelehnt.",
      "Die Verifizierung der Kontaktdaten ist offen; die Domain ist dadurch gesperrt.",
    ],
    analyses: [
      "Der alte Provider hatte den Transfer-Lock nicht entfernt. Zusätzlich war die Registrierung innerhalb der 60-Tage-Sperrfrist.",
      "Der Auth-Code enthielt ein Leerzeichen und wurde beim Kopieren unverändert eingefügt.",
      "Die E-Mail zur Registrantenverifizierung ging an eine veraltete Adresse; die Sperre besteht seit 15 Tagen.",
    ],
    actions: [
      "Den Lock beim alten Provider aufheben lassen, den Transfer nach Ablauf der Sperrfrist neu gestartet und den Status überwacht.",
      "Den Code ohne Leerzeichen neu angefordert und den Transfer neu zugestellt.",
      "Die Kontaktadresse aktualisiert, die Verifizierung nachgeholt und den Sperrstatus aufgehoben.",
    ],
    resolutions: [
      "Der Transfer ist abgeschlossen, die Domain läuft auf der neuen Plattform.",
      "Der Transfer ist durch; DNS-Einträge übernommen.",
      "Die Domain ist entsperrt, alle Kontaktdaten sind bestätigt.",
    ],
  },
];

const EXTENSIONS = ["intl", "imagick", "redis", "gd", "bcmath", "soap", "sodium", "zip"];

/* ----------------------------------------------------------------------
   Ticket-Erzeugung
   ---------------------------------------------------------------------- */

function pad(value, size = 2) {
  return String(value).padStart(size, "0");
}

function timestamp(random, baseDay) {
  const day = new Date(Date.UTC(2026, 8, 1) + baseDay * 86_400_000);
  return `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())} ${pad(random.int(8, 19))}:${pad(random.int(0, 59))}:${pad(random.int(0, 59))}`;
}

function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Englische Randnotizen: unauffällig, aber messbar für die Sprachdiagnostik.
const NOTES = [
  "Notes: customer contacted us by phone, follow-up scheduled.",
  "The customer described the issue as urgent, please check.",
  "Remark: this case was escalated by the account manager.",
  "The error occurred after the maintenance window.",
  "Please note the attached log file for details.",
];

const PRODUCTS = [
  "Shared Hosting L", "Managed Server S", "Managed Server M", "Managed Server L",
  "Container Hosting", "Managed WordPress", "Dedicated Server",
];

function fill(template, ctx) {
  return template.replace(/\{(\w+)\}/g, (match, key) => ctx[key] ?? match);
}

/**
 * Erzeugt genau ein Ticket. offsetWordIndex ist der Wortindex im Gesamttext,
 * damit Needle-Positionen in Token Verorten lassen.
 */
export function buildTicket(random, index, { withEnglishNotes = false } = {}) {
  const topic = TOPICS[index % TOPICS.length];
  const first = random.pick(FIRST_NAMES);
  const last = random.pick(LAST_NAMES);
  const company = `${random.pick(COMPANY_WORDS)} ${random.pick(COMPANY_FORMS)}`;
  const product = random.pick(PRODUCTS);
  const domainName = `${slug(first)}-${slug(company.split(" ")[0])}.de`;
  const projectNo = `P-${random.int(100000, 999999)}`;
  const ticketId = `MTW-${2026}-${String(1000 + index * 7 + random.int(0, 6))}`;
  const subdomain = random.pick(["shop", "www", "api", "blog", "portal", "cdn"]);
  const ext = random.pick(EXTENSIONS);
  const ctx = { domain: domainName, projectNo, subdomain, ext, firstName: first, lastName: last };

  const variantIndex = random.int(0, 2);
  const title = topic.titles[variantIndex % topic.titles.length];
  const problem = fill(topic.problems[variantIndex % topic.problems.length], ctx);
  const analysis = fill(topic.analyses[variantIndex % topic.analyses.length], ctx);
  const action = fill(topic.actions[variantIndex % topic.actions.length], ctx);
  const solution = fill(topic.resolutions[variantIndex % topic.resolutions.length], ctx);

  const status = random.pick(["gelöst", "gelöst", "gelöst", "geschlossen", "gelöst", "beobachtet"]);
  const priority = random.pick(["niedrig", "normal", "normal", "hoch", "kritisch"]);

  const lines = [
    `### Ticket ${ticketId}`,
    `Zeitstempel: ${timestamp(random, index % 90)}`,
    `Kunde: ${company} (${first} ${last})`,
    `Projekt: ${projectNo} · Domain: ${domainName}`,
    `Produkt: ${product} · Priorität: ${priority}`,
    `Betreff: ${title}`,
    `Status: ${status}`,
    "",
    "**Problembeschreibung**",
    problem,
    "",
    "**Fehleranalyse**",
    analysis,
    "",
    "**Durchgeführte Maßnahmen**",
    action,
    "",
    "**Lösung**",
    solution,
  ];
  if (withEnglishNotes && random.chance(0.35)) {
    lines.push("", `> ${random.pick(NOTES)}`);
  }
  return lines.join("\n");
}

/* ----------------------------------------------------------------------
   Token-Schätzung
   ---------------------------------------------------------------------- */

// An echten API-Antworten gemessen (Dezember 2026, DeepSeek-V4.1-Flash,
// Kolibri-1.1): Der Tickettext ergibt rund 2,15–2,6 Token pro Wort. Die
// Schätzungen liegen bewusst am oberen Rand, damit die erzeugte Textlänge die
// gewählte Grenze nie unterschreitet. Qwen wird nicht separat gemessen; wir
// nehmen den sicheren Mittelwert.
export const TOKENS_PER_WORD = { kolibri: 2.2, deepseek: 2.6, qwen: 2.6 };

export function estimateTokens(words, models) {
  const out = {};
  for (const modelId of models) {
    const factor = TOKENS_PER_WORD[modelId] || 2.6;
    out[modelId] = Math.round(words * factor);
  }
  return out;
}

/* ----------------------------------------------------------------------
   Needle
   ---------------------------------------------------------------------- */

const NEEDLE_TEMPLATES = {
  easy: (ctx) => `Im Rahmen der Notfallwiederherstellung wurde für das Projekt ${ctx.project} der Wiederherstellungscode ${ctx.codes[0]} hinterlegt.`,
  medium: (ctx) => `Im Rahmen der Notfallwiederherstellung wurde für das Projekt ${ctx.project} der Wiederherstellungscode ${ctx.codes[0]} hinterlegt.`,
  hard: (ctx) => `Im Rahmen der Notfallwiederherstellung wurde für das Projekt ${ctx.project} der Wiederherstellungscode ${ctx.codes[0]} hinterlegt.`,
  expert: (ctx) => `Im Rahmen der Notfallwiederherstellung wurde für das Projekt ${ctx.project} der Wiederherstellungscode ${ctx.codes[0]} hinterlegt.`,
};

export const DIFFICULTIES = ["easy", "medium", "hard", "expert"];

/**
 * Erzeugt Needle-Konfiguration für einen Test.
 *  easy   – ein Code, viele ähnliche Projektnamen, keine echten Doppel.
 *  medium – viele Ablenkungscodes zum gleichen Projekt, nur einer zählt.
 *  hard   – zwei gesuchte Informationen (Code + Speicherort) an zwei Stellen.
 *  expert – drei Hinweise, die logisch kombiniert den Code ergeben.
 */
export function buildNeedle(random, difficulty, usedProjects) {
  const project = random.pick(PROJECT_NAMES.filter((name) => !usedProjects.has(name)));
  const codes = Array.from({ length: 4 }, () => makeCode(random));
  const base = { project, codes };

  if (difficulty === "easy") {
    return {
      difficulty,
      project,
      codes,
      expected: codes[0],
      facts: [NEEDLE_TEMPLATES.easy(base)],
      question: `Wie lautet der Wiederherstellungscode für das Projekt ${project}? Gib ausschließlich den Code zurück.`,
    };
  }

  if (difficulty === "medium") {
    // Drei Ablenkungscodes zum selben Projekt, aber mit klar anderem Zweck.
    const distractors = codes.slice(1).map((code, i) =>
      `Für das Projekt ${project} wurde am ${10 + i}. Oktober der ${["Zugangscode", "Wartungsschlüssel", "Testzugang"][i]} ${code} vergeben; dieser gilt nur für Staging.`).join(" ");
    return {
      difficulty,
      project,
      codes,
      expected: codes[0],
      facts: [NEEDLE_TEMPLATES.medium(base), distractors],
      question: `Wie lautet der Wiederherstellungscode für das Projekt ${project}? Gib ausschließlich den Code zurück.`,
    };
  }

  if (difficulty === "hard") {
    const backup = `Der Code für das Projekt ${project} wird im S3-Bucket mtw-backup-${random.int(100, 999)} im Objekt restore/${project.toLowerCase()}.txt aufbewahrt.`;
    return {
      difficulty,
      project,
      codes,
      expected: `${codes[0]}|mtw-backup`,
      facts: [NEEDLE_TEMPLATES.hard(base), backup],
      question: `Wie lautet der Wiederherstellungscode für das Projekt ${project}, und in welchem Bucket liegt er? Antworte im Format CODE|BUCKET.`,
    };
  }

  // expert: Der Code wird aus zwei Stellen im Text zusammengesetzt.
  // Teil A steht an einer Stelle, Teil B und C an einer anderen. Nur wer beides
  // verbindet, bekommt den vollständigen Code. Der Anfangsbuchstabe des
  // Projektnamens ist schlicht der erste Buchstabe des im Text genannten
  // Kürzels – so ist der Test eindeutig lösbar.
  // Projektkürzel = erste zwei Buchstaben des Projektnamens („Igelbau“ → „IG“).
  const prefix = project.slice(0, 2).toUpperCase();
  const block2 = Array.from({ length: 4 }, () => CODE_LETTERS[random.int(0, CODE_LETTERS.length - 1)]).join("");
  const days = random.int(3, 9);
  const code = `${prefix}-${block2}-${days}`;
  return {
    difficulty,
    project,
    codes,
    expected: code,
    facts: [
      `Projekt ${project}: Der Wiederherstellungscode besteht aus drei Teilen. Teil A ist das zweistellige Projektkürzel: die ersten beiden Buchstaben des Projektnamens.`,
      `Für das Projekt ${project} wurden ${days} Jahre Aufbewahrung festgelegt. Der mittlere Teil des Wiederherstellungscodes (Teil B) lautet ${block2}. Teil C ist die Anzahl dieser Aufbewahrungsjahre.`,
    ],
    question: `Wie lautet der Wiederherstellungscode für das Projekt ${project}? Gib ausschließlich den Code zurück.`,
  };
}

/* ----------------------------------------------------------------------
   Zusammenbau
   ---------------------------------------------------------------------- */

const SEPARATOR = "\n\n---\n\n";

/**
 * Baut den Testtext bis mindestens `targetWords` Wörter.
 * Die Needle-Fakten werden an den gewünschten Positionen (Anteil 0–1) in die
 * Ticketfuge eingefügt.
 */
export function buildHaystack({ seed = 1, targetWords = 1500, difficulty = "easy", positions = [0.5], withEnglishNotes = true } = {}) {
  const random = createRandom(seed);
  const usedProjects = new Set();
  const needle = buildNeedle(random, difficulty, usedProjects);
  const factCount = needle.facts.length;

  // Zuerst die Tickets bauen, dann die Fakten in die Pakete setzen.
  const tickets = [];
  let totalWords = 0;
  let index = 0;
  const wantWords = Math.max(200, Math.min(1_000_000, Math.floor(targetWords)));
  while (totalWords < wantWords) {
    const text = buildTicket(random, index, { withEnglishNotes });
    tickets.push(text);
    totalWords += text.split(/\s+/).filter(Boolean).length;
    index += 1;
    if (tickets.length > 120_000) break; // Sicherungsnetz für riesige Ziele
  }

  const perTicket = totalWords / tickets.length;
  // Position → Ticket-Index, je Fakt.
  const factAt = [];
  for (let i = 0; i < factCount; i += 1) {
    const share = positions[i] ?? positions[0] ?? 0.5;
    const clamped = Math.max(0, Math.min(1, share));
    const at = Math.min(tickets.length - 1, Math.floor(clamped * tickets.length));
    factAt.push(at);
  }

  const parts = [];
  // Fakt 0 versteckt sich im Fließtext eines Tickets (mit Einleitung).
  const needleLines = needle.facts.map((fact) => fact);
  for (let i = 0; i < tickets.length; i += 1) {
    let text = tickets[i];
    const insertions = [];
    needleLines.forEach((fact, factIndex) => {
      if (factAt[factIndex] === i) insertions.push(fact);
    });
    if (insertions.length) {
      // In den Block „Durchgeführte Maßnahmen“ einfügen: zwischen Analyse und Lösung.
      text = text.replace("**Lösung**", `${insertions.join(" ")}\n\n**Lösung**`);
    }
    parts.push(text);
  }

  const body = parts.join(SEPARATOR);
  const words = body.split(/\s+/).filter(Boolean).length;

  // Needle-Position im Text (Anteil), für Visualisierung und Prüfung.
  const positionsResolved = needle.facts.map((fact) => {
    const at = body.indexOf(fact);
    return at < 0 ? null : at / Math.max(1, body.length);
  });

  // Eindeutigkeit prüfen: jeder Fakt muss genau einmal vorkommen.
  const duplicates = needle.facts.filter((fact) => body.split(fact).length - 1 !== 1);

  // Im Medium-Modus tauchen Ablenkungscodes bewusst im Text auf – dort zählt
  // nur, dass sie zum Staging gekennzeichnet sind. Sonst darf kein fremder
  // Code im Text stehen.
  const codeLeak = difficulty === "medium"
    ? false
    : needle.codes.slice(1).some((code) => body.split(code).length - 1 > 0 && !needle.facts.some((fact) => fact.includes(code)));

  return {
    seed,
    difficulty,
    targetWords: wantWords,
    words,
    tickets: tickets.length,
    avgWordsPerTicket: Math.round(perTicket),
    body,
    needle: {
      ...needle,
      positions: positionsResolved,
      duplicates,
      clean: duplicates.length === 0 && !codeLeak,
    },
  };
}

/* ----------------------------------------------------------------------
   Ausgabeformat für das Modell
   ---------------------------------------------------------------------- */

export const HAYSTACK_SYSTEM_PROMPT =
  "Du bist ein Assistent für Hosting-Support. Beantworte die Frage ausschließlich anhand des unten stehenden Textes. " +
  "Antworte knapp und im geforderten Format. Erfinde nichts.";

export function buildMessages(body, question) {
  // Ein frischer Single-Turn-Kontext: keine Gesprächshistorie, keine Wiederverwendung.
  return [
    { role: "system", content: HAYSTACK_SYSTEM_PROMPT },
    { role: "user", content: `Hier ist unser Support-Archiv:\n\n${body}\n\n---\n\nFrage: ${question}` },
  ];
}

/* ----------------------------------------------------------------------
   Auswertung
   ---------------------------------------------------------------------- */

/**
 * Prüft eine Antwort. expected kann "CODE|BUCKET" sein (hard).
 */
export function checkAnswer(answer, expected) {
  const cleaned = String(answer ?? "").toUpperCase().replace(/\s+/g, " ").trim();
  const targets = String(expected).toUpperCase().split("|");
  const hits = targets.map((target) => cleaned.includes(target.trim()));
  return {
    exact: hits.every(Boolean),
    hits,
    normalized: cleaned.slice(0, 200),
  };
}
