# Dead Parrot: Anleitung

Dead Parrot gibt jedem Gerät in Home Assistant einen Zustand und meldet es,
wenn es länger offline ist, als seine Art erlaubt, seine Batterie schwach ist
oder einer seiner Sensoren eine Störung meldet. Eine volle Festplatte, ein
heisser Prozessor oder ein altes Backup zählen auch, ebenso eigene Prüfungen
auf beliebigen Sensoren. Bei Funkgeräten lernt es
zudem, welches Signal für jedes normal ist, und meldet nur echte
Veränderungen. Die englische Fassung ist die [README](../../README.md) mit
ihren Seiten unter [`docs/`](../reference.md).

> **Stand: Beta**, für Leute, die gerne testen. Was Ihnen auffällt, melden
> Sie bitte in den
> [Issues](https://github.com/chriguschneider/hass-dead-parrot/issues).

## Installation

Dead Parrot braucht Home Assistant **2026.10** oder neuer.

1. In HACS unter ⋮ → *Benutzerdefinierte Repositories* die Adresse
   `https://github.com/chriguschneider/hass-dead-parrot` als Typ
   *Integration* hinzufügen.
2. **Dead Parrot** herunterladen und Home Assistant neu starten. Betas sind
   Vorabversionen: HACS bietet sie an, sobald Sie für Dead Parrot in HACS
   Vorabversionen einschalten, oder Sie wählen die Version beim
   Herunterladen.
3. Einstellungen → Geräte & Dienste → **Integration hinzufügen** →
   *Dead Parrot*.

Von Hand: den Ordner `custom_components/dead_parrot/` der
[neusten Version](https://github.com/chriguschneider/hass-dead-parrot/releases)
nach `config/custom_components/` kopieren, Home Assistant neu starten und
die Integration wie in Schritt 3 hinzufügen.

Es gibt genau einen Eintrag; beim Hinzufügen ist nichts einzugeben.

## Was «üblich» heisst

Der übliche Wert eines Geräts ist der Median seiner täglichen Signalmittel der
letzten 60 Tage, ohne heute. Ein Gerät ist «schwächer als üblich», wenn sein
Mittel der letzten 24 Stunden **und** sein aktueller Wert mindestens 10 dB
darunter liegen (oder das Dreifache seiner üblichen Schwankung, falls das mehr
ist) und das Signal bei -65 dBm oder schwächer ist. Für diese Regel gibt es
keine Einstellung: Jedes Gerät wird mit sich selbst verglichen.

Ein Gerät braucht 7 Tage Verlauf, bevor es beurteilt wird; bis dahin ist es
`learning`. WLAN-Geräte nutzen den Verlauf, den Home Assistant schon hat, und
werden meist sofort beurteilt. Bluetooth-Geräte und neu aktivierte
Signalsensoren haben keinen solchen Verlauf und lernen zuerst 7 Tage. Solange ein Gerät ein Problem hat, bleibt sein üblicher Wert
eingefroren. Ein langer Ausfall wird also nie von selbst zum neuen Normal.

## Welche Geräte überwacht werden

**Offline** wird für jedes Gerät in Home Assistant geprüft, mit diesen
Ausnahmen:

- deaktivierte Geräte und Dienste (etwa die Sonne); ein Dienst erscheint,
  wenn eine Zeile der Störungstabelle mit einer Stufe oder der Wertetabelle
  unten einen seiner Sensoren erfasst, und dann nur mit diesen Sensoren (ein
  Backup etwa mit `value:backup`),
- Handys (`mobile_app`) und Bermuda, weil sie sich bewegen oder eine Distanz
  messen,
- Geräte ohne aktivierte Entität ihrer eigenen Integration (ein Gerät, das nur
  Entitäten von Helfern wie Battery Notes hat),
- Netzwerk-Clients, die keine andere Integration kennt (ein UniFi-Client),
- die Geräte in der Option `excluded_devices`.

Ein Gerät kann in Home Assistant mehrmals vorkommen: Eine WLAN-Steckdose etwa
hat ein Gerät ihrer eigenen Integration und eines von UniFi für dieselbe
MAC-Adresse. Dead Parrot behandelt sie als **ein** Gerät; sein Sensor Zustand
sitzt auf dem Gerät, das nicht der Netzwerk-Client ist. Netzwerkgeräte von
UniFi (Router, Switches, Access Points) werden überwacht.

Geräte unter einem anderen Gerät («untergeordnete Geräte» von Home
Assistant, ein logischer Teil eines übergeordneten Geräts) werden noch nicht
angeschaut: Ein Störungs- oder Batteriesensor dort warnt nicht. Ein Gerät,
das nur über ein anderes verbunden ist (eine Bridge), ist ein eigenes Gerät
und wird überwacht.

Ein Gerät ist **offline**, wenn alle aktivierten Entitäten seiner eigenen
Integration `unavailable` sind. Tasten, Ereignisse, Szenen und Updates sagen
darüber nichts; ein Gerät, das nur solche hat, ist unbekannt. Ein
Netzwerkgerät von UniFi ist offline, wenn sein Zustandssensor
`disconnected`, `heartbeat_missed`, `isolated` oder `adoption_failed` meldet;
ist dieser Sensor `unavailable`, fehlt der Controller, und die Antwort ist
unbekannt.

Manche Integrationen, darunter der Statussensor von ESPHome und der
Verbindungssensor von Home Connect, lassen einen Binärsensor der Klasse
`connectivity` verfügbar, während alles andere des Geräts weg ist. Für
`offline` zählt ein solcher Sensor, der `off` ist, wie `unavailable`: Der
Ausfall beginnt, wenn die letzte Entität wegging, und endet, wenn der Sensor
wieder `on` ist oder eine andere Entität zurück ist. Das gilt nur, wenn das
Gerät noch eine andere Entität hat, die zählt, und kein anderes überwachtes
Gerät an ihm hängt (`via_device`): Eine Bridge ist noch da, wenn sie ihre
eigene Verbindung verliert. Ein Gerät, dessen einzige Entität dieser Sensor
ist, wird wie bisher beurteilt.

Wie lange ein Gerät offline sein darf und wie dringend es dann ist, hängt von
seiner Gruppe ab. Jedes Gerät ist nach seiner Art in genau einer automatischen
Gruppe; es gilt die erste passende Zeile:

| Gruppe | Geräte | Offline ist ein Problem | Stufe |
|---|---|---|---|
| `pets` | `surepetcare`, auch eine Katzenklappe mit Schloss | nach 1 Stunde | `daily` |
| `often_off` | `cast`, `androidtv_remote`, `samsungtv`, `samsungtv_smart`, `music_assistant`, `prusalink`, `wake_on_lan` | nicht geprüft (`off`), meist absichtlich ausgeschaltet; mit einer Stufe nach 12 Stunden | - |
| `network` | Netzwerkgeräte von UniFi (Router, Switch, Access Point), `smlight` | nach 15 Minuten | `critical` |
| `locks` | ein Gerät mit einer `lock`-Entität | nach 15 Minuten | `critical` |
| `solar` | `huawei_solar` | nach 20 Stunden; die Module schlafen nachts | `daily` |
| `bluetooth` | `bthome` | nach 12 Stunden | `daily` |
| `matter` | `matter` | nach 12 Stunden | `daily` |
| `zwave` | `zwave_js` | nach 12 Stunden | `daily` |
| `zigbee` | `zha`, `deconz` und die `mqtt`-Geräte von Zigbee2MQTT (nicht seine Bridge oder Gruppen) | nach 12 Stunden | `daily` |
| `wifi` | `shelly`, `esphome`, `localtuya`, `tasmota`, `wled`, `tplink` | nach 12 Stunden | `daily` |
| `other` | alles andere | nach 12 Stunden | `daily` |

Warum 12 Stunden: Mit einer Stunde gab es an 6 von 10 Tagen etwas Neues,
meist Lampen, die eine Weile keinen Strom hatten; mit 12 Stunden blieben in 10
Tagen zwei echte Ausfälle. Ein Zigbee- oder Thread-Funkmodul (`smlight`) nimmt
alle seine Geräte mit, wie ein Access Point. Ein Gerät ganz ohne Prüfung hat
keinen Sensor Zustand.

Jede Gruppe mit einem Gerät hat eine eigene Seite unter dem Gerät Dead
Parrot, wo Stufe und Wartezeit für alle ihre Geräte geändert werden; siehe
[Gruppen](#gruppen).

Die Wartezeit, die gilt, steht auf der Geräteseite als *Offline nach* und wird
dort oder mit `dead_parrot.set_check` geändert. Ein Gerät mit `critical` ohne
eigene Wartezeit wartet höchstens 15 Minuten, so lange wie Netzwerkgeräte und
Schlösser (ADR-0010); siehe [Auf der Geräteseite](#auf-der-geräteseite).

Solange die Wartezeit läuft, antwortet die Prüfung `ok` mit `reason: waiting`
und `since`, damit ein Dashboard es zeigen kann. Der Beginn eines Ausfalls
übersteht einen Neustart. In den ersten zehn Minuten nach dem Start von Home
Assistant und solange die Integration des Geräts nicht geladen ist, beginnt
und endet nichts. Hinzugefügte, entfernte, umbenannte, aktivierte oder
deaktivierte Geräte werden ohne Neustart erkannt.

Ein Funkgerät, dessen Signalsensor `gone_after` Minuten nicht verfügbar ist,
gilt für die Vorfälle als weg. Für seinen Zustand sagt das allein nichts: Es
entscheidet die Wartezeit oben. Nur wenn es Teil eines gemeinsamen Vorfalls ist
(viele Geräte einer Funkart verschwinden zusammen), ist es sofort `daily`.

### Aussetzer

Ein Netzwerkgerät von UniFi, das immer wieder kurz aussetzt, ist nie 15 Minuten
am Stück offline und trotzdem kaputt. Die Prüfung `dropouts` zählt jeden Wechsel
seines Zustandssensors von online zu offline (`disconnected`,
`heartbeat_missed`, `isolated`, `adoption_failed`); `unavailable` und
`unknown` dazwischen sind kein Aussetzer. Fünf Aussetzer innert einer Stunde
sind ein Problem der Stufe `critical`, mit den Aussetzern der letzten Stunde als
`value` und dem ersten davon als `since`. Es endet nach 3 Stunden ohne
Aussetzer. Gemessen auf einem System: Ein Access Point setzte etwa 7 Mal pro
Stunde für eine Minute aus, die sechs anderen nie. Andere Geräte werden noch
nicht auf Aussetzer geprüft.

### Batterie

Ein Gerät mit Batterie erhält die Prüfung `battery`, aus der ersten dieser
Quellen, die es hat:

1. der Batteriesensor, den Battery Notes dem Gerät hinzufügt,
2. ein Sensor mit Geräteklasse `battery` der eigenen Integration des Geräts,
3. ein binärer Sensor mit Geräteklasse `battery` (`on` ist `daily`, ohne
   Wert).

Bei mehreren Sensoren einer Quelle zählt der tiefste; `value` ist in Prozent.

| Batterie | Stufe |
|---|---|
| unter 10 % | `daily` |
| unter 30 % | `info` |

Ein Problem endet erst 5 Punkte über seiner Grenze (bei 15 % und 35 %), damit
ein Wert, der um eine Grenze schwankt, nicht kommt und geht. Eine Batterie, die
`unavailable` ist, ist unbekannt, ausser solange das ganze Gerät offline ist:
Dann bleibt eine schwache Batterie ein Problem mit ihrem letzten Wert, weil das
der Grund ist, warum es weg ist, auch über einen Neustart. `huawei_solar`
(Hausspeicher), `mobile_app`, `familylink`, `husqvarna_automower`,
`dreame_vacuum` und `aiper` haben keine Batterie zum Wechseln und werden nicht
geprüft.

### Störungen

Jeder Störungssensor eines Geräts erhält eine eigene Prüfung namens
`fault:<Übersetzungsschlüssel, Geräteklasse oder Domäne>` (zum Beispiel
`fault:smoke` oder, bei einem Schloss, `fault:lock`), mit der Entitäts-ID des Sensors als `entity`. Hat ein Gerät
zwei Sensoren mit demselben Namen, behält der erste den einfachen Namen, die
späteren erhalten ihre Registry-ID angehängt; ein einmal vergebener Name
ändert sich nicht. Störungssensoren sind
binäre Sensoren mit Geräteklasse `problem`, `safety`, `smoke`, `gas`,
`carbon_monoxide`, `heat` oder `moisture` sowie das, was die Tabelle nennt. Es
zählen nur Sensoren der eigenen Integration des Geräts, nicht solche von
Helfern. Es gilt die erste passende Zeile:

| Integration | Sensor | Stufe | Hält an für |
|---|---|---|---|
| jede | Klasse `smoke`, `gas`, `carbon_monoxide`, `heat` | `critical` | sofort |
| `unifiprotect` | `smoke_alarm_detected`, `co_alarm_detected` | `critical` | sofort |
| `shelly` | `overheating`, `overpowering`, `overcurrent`, `overvoltage`, je auch mit `_with_channel_name` | `critical` | sofort |
| `shelly` | `restart_required` | `info` | 1 Stunde |
| jede | ein Schloss im Zustand `jammed` | `critical` | 1 Minute |
| `synology_dsm` | `disk_exceed_bad_sector_thr`, `disk_below_remain_life_thr` | `critical` | 5 Minuten |
| `synology_dsm` | `status` (Rat zu Einstellungen, kein Defekt) | `info` | 1 Stunde |
| `brother` | jeder binäre Sensor einer Störungsklasse oben | `info` | 1 Stunde |
| `miele` | `notification_active` | nicht überwacht, meldet auch ein beendetes Programm | |
| `miele`, `vzug`, `bright_side`, `bora_dryer`, `rpi_power`, `aquaforte_dm_vario_local`, `unifiprotect` | Klasse `problem` | `daily` | 5 Minuten |
| `dreame_vacuum`, `husqvarna_automower` | Sensor `error`, alles ausser `no_error` (und `wait_updating` beim Mäher) | `daily` | 5 Minuten |
| `huawei_solar` | Sensoren `alarm`, `alarms`, alles ausser `None` | `daily` | 5 Minuten |
| jede | Klasse `moisture` | kein Standard: ein Leck oder einfach Regen | |
| jede andere | Klasse `problem`, `safety` | kein Standard | |
| `aiper`; jede mit dem Schlüssel `cloud`, `internet` oder `vpn` | Klasse `connectivity` | nicht überwacht | |
| jede andere | Klasse `connectivity`, `off` ist das Problem ([Verbindung verloren](#verbindung-verloren)) | `daily`, `critical` bei einer Bridge | 15 Minuten |
| `hassio` | Klasse `running`, `off` ist das Problem ([eine App ist gestoppt](#eine-app-ist-gestoppt)) | `daily` | 15 Minuten |

Der Sensor muss die ganze Zeit der letzten Spalte im Störungszustand sein
(`on`, `jammed`, ein Fehler); bis dahin antwortet die Prüfung `ok` mit
`reason: waiting` und `since`, und der Beginn übersteht einen Neustart. Warum:
Ein Schloss meldete beim Abschliessen viermal weniger als 2 Sekunden lang
`jammed` und einmal fast 8 Stunden lang; Saugroboter melden bei jeder Rückkehr
zur Station für Sekunden einen Fehler; ein Tumbler hatte 43 Sekunden lang ein
Problem. Ein Störungssensor, der `unavailable` ist, ist unbekannt.

Ein Störungssensor ohne Standard antwortet `unset`: Er wird aufgeführt, hat
keine Stufe und ändert den Zustand des Geräts nie. `sensor.dead_parrot_health`
zählt solche Sensoren in `unset`.

#### Verbindung verloren

Ein Gerät, das da ist, aber seine Verbindung verloren hat, ist ein Problem: zum
Beispiel die Bridge von Zigbee2MQTT, deren *Connection state* `off` ist,
während Home Assistant und MQTT laufen. Jeder binäre Sensor der Klasse
`connectivity` der eigenen Integration des Geräts ist ein Störungssensor, dessen
Störungszustand `off` ist, benannt wie die anderen (`fault:connectivity`,
`fault:ethernet`). Es braucht keine Einrichtung.

- Er ist nach 15 Minuten `daily`, und nach 15 Minuten `critical`, wenn ein
  anderes überwachtes Gerät am Gerät hängt (eine Bridge), mit `reason:
  connection_lost`. Die Meldungen sagen, dass die Verbindung verloren ist.
- **Nur, was sonst `on` ist:** Die Prüfung gibt es, sobald der Sensor 7 Tage
  lang `on` war. Ein `off`, das kürzer ist als seine Wartezeit, unterbricht die
  7 Tage nicht, `unavailable` und `unknown` auch nicht; ein längeres beginnt
  sie von vorn. Ein unbenutzter Netzwerkanschluss ist nie `on` und meldet darum
  nie etwas. Eine Stufe für diesen einen Sensor mit `dead_parrot.set_check`
  (`entity_id`) startet die Prüfung sofort.
- Nicht überwacht: `aiper` (ein Poolroboter ist unter Wasser nicht erreichbar),
  die Schlüssel `cloud`, `internet` und `vpn` jeder Integration (ein Dienst
  oder eine Wahl, nicht das Gerät), Telefone, Sensoren von Helfern, Sensoren
  ohne Gerät und die Verbindungen von Diensten.
- **Nicht doppelt:** Solange das Gerät offline ist (Wartezeit oder Problem),
  antwortet die Prüfung `unknown` mit `reason: offline`. Das gilt auch, wenn
  `offline` für das Gerät aus ist: ein stumm geschalteter Ausfall bleibt
  stumm. Ein Sensor, den eine
  eigene Prüfung verwendet, hat keine solche Prüfung; wird die eigene Prüfung
  entfernt, ist sie wieder da.
- Eine verlorene Verbindung erklärt das `offline` dessen, was am Gerät hängt,
  wie [unten](#woran-ein-gerät-hängt).

Die 7 Tage, die 15 Minuten, die Stufen und was nicht überwacht wird, sind
Annahmen, nicht gemessen (ADR-0008, Nachtrag 2026-12-31).

#### Eine App ist gestoppt

Eine App von Home Assistant (Add-on), die sonst läuft und gestoppt ist, ist
ein Problem: `fault:running`, nach 15 Minuten `daily`, auf dem Gerät der App.
Die Meldung sagt, dass sie nicht läuft.

- **Zuerst den Sensor aktivieren.** Home Assistant legt für jede App einen
  binären Sensor *Running* an, aber deaktiviert. Öffne das Gerät der App
  (Integration *Home Assistant Supervisor*) und aktiviere seinen Sensor
  *Running*. Überwacht werden nur Apps, deren Sensor du aktiviert hast; Dead
  Parrot aktiviert nichts.
- **Nur, was sonst läuft:** Wie bei einer
  [verlorenen Verbindung](#verbindung-verloren) gibt es die Prüfung, sobald der
  Sensor 7 Tage lang `on` war, oder sofort, wenn du mit `dead_parrot.set_check`
  (`entity_id`) eine Stufe für diesen Sensor setzt. Home Assistant sagt nicht,
  ob eine App von selbst startet; eine App, die nur bei Bedarf läuft, eine
  Stunde am Tag, bekommt die Prüfung darum nie. Ein Stopp unter 15 Minuten, etwa
  für ein Update oder ein Backup, bleibt still.
- Das Gerät der App hat kein `offline` und bekommt seinen Health-Sensor erst,
  wenn es die Prüfung gibt. Solange der Supervisor weg ist, ist der Sensor
  `unavailable` und die Prüfung antwortet `unknown`, ohne Meldung.
- Eine App, die du für immer gestoppt hast: Schalte die Prüfung mit `set_check`
  (`level: off`) aus oder stelle sie stumm. Für eine wichtige App setze
  `level: critical` und `urgent: true`.
- Ein Sensor, den eine eigene Prüfung verwendet, hat keine solche Prüfung.

Die 7 Tage, die 15 Minuten und die Stufe sind Annahmen, nicht gemessen
(ADR-0008, Nachtrag 2026-12-31).

#### Offene Updates

Wie viele Updates warten, ist eine Zahl für das ganze Haus, keine Prüfung: das
Attribut `updates` von `sensor.dead_parrot_health`, mit `count` und
`by_integration` (`integration`, `count`, die höchste zuerst). Gezählt wird
jede aktivierte `update`-Entität, die `on` ist; eine übersprungene Version ist
`off` und zählt nicht, ebenso wenig `unavailable` oder ein Gerät, das du
ausgelassen hast.

Es ist nur eine Information: keine Meldung, kein Ereignis, keine Zeile in einer
Zusammenfassung, keine Prüfung auf einem Gerät, und es ändert weder den
Health-Zustand eines Geräts noch den Zustand des Hauses. Ein Haus mit Hunderten
von Update-Entitäten würde sonst verdecken, was zählt. Die Liste der Updates
steht in Home Assistant unter *Einstellungen*. Die Zahl bleibt eine
Information; ein Update, das fehlgeschlagen ist, ist die Prüfung
[unten](#fehlgeschlagene-updates).

#### Fehlgeschlagene Updates

Die Prüfung `update` meldet ein **automatisches** Update, das nicht geklappt hat
([ADR-0013](../adr/0013-updates-one-after-the-other.md) Abschnitt 6). Sie ist
ein Problem, standardmässig `daily`: Es steht in der nächsten
Zusammenfassung, sofort wird nichts gesendet.

| `reason` | Wann | `value` | `since` |
|---|---|---|---|
| `failed` | der dritte fehlgeschlagene Versuch in Folge mit einer Version | die Versuche | der erste fehlgeschlagene Versuch |
| `not_back` | das Gerät ist nicht innerhalb der Zeit seiner Integration zurück | | der Moment, in dem es herausgegeben wurde |
| `hangs` | es sagt danach noch `in_progress` | | der Moment, in dem es herausgegeben wurde |

Ein oder zwei fehlgeschlagene Versuche halten die Warteschlange an, sind aber
noch kein Problem. Die Meldung sagt *3-mal beim Update fehlgeschlagen* oder
*nach einem Update nicht zurück, kein weiteres Gerät wird aktualisiert, bis es
wieder da ist* (und dasselbe für eines, das hängt).

- **Nur solange es ein Problem ist,** nie als `ok` oder `unknown`, auch auf
  einem Gerät ohne andere Prüfung (`offline` aus, noch kein Health). Wenn es
  endet, hat ein solches Gerät wieder kein Health, statt eines `ok`, von dem
  sonst nichts bekannt ist.
- **Es endet** mit einer Installation (auch von Hand), einer neueren Version
  (nicht, solange der Versuch noch läuft, wie bei `hangs` und `not_back`),
  einer übersprungenen Version oder wenn das Gerät auf *Von Hand* gestellt
  wird. Die Meldung verschwindet dann, ohne «Wieder gut». Ein Update, das wartet, fällig ist oder von Hand geht, ist nie ein
  Problem.
- **Stufe:** `dead_parrot.set_check` mit `check: update` und `level`
  (`critical` sendet sofort, `off` blendet es aus und ändert nichts an
  Installieren und Anhalten). `dead_parrot.mute` und `unmute` nehmen `update`
  an.
- Die Seite in der Seitenleiste zeigt es wie jedes andere Problem, mit denselben
  Worten und *Stumm*; es hat keinen Ausdruck des Papageis.

### Das System und andere Werte

Einige Sensoren von Home Assistant selbst und von wenigen Integrationen
erhalten nach ihrem Übersetzungsschlüssel eine Prüfung `value:<key>`. Es zählt
die höchste Stufe, die gilt; der Wert muss die ganze Wartezeit lang gelten.

| Integration | Sensor | Prüfung | `daily` | `critical` | Wartet |
|---|---|---|---|---|---|
| `systemmonitor` | `disk_use_percent` | `value:disk` | über 85 % | über 90 % | 5 Minuten |
| `systemmonitor` | `memory_use_percent` | `value:memory` | über 90 % | über 95 % | 5 Minuten |
| `systemmonitor` | `processor_temperature` | `value:temperature` | über 75 °C | über 82 °C | 5 Minuten |
| `systemmonitor` | `memory_pressure_some_avg60` | `value:memory_pressure` | über 10 % | über 20 % | 5 Minuten |
| `systemmonitor` | `io_pressure_some_avg60` | `value:io_pressure` | über 30 % | über 50 % | 10 Minuten |
| `systemmonitor` | `cpu_pressure_some_avg60` | `value:cpu_pressure` | über 30 % | über 50 % | 10 Minuten |
| `smlight` | `zigbee_temperature` | `value:chip_temperature` | über 75 °C | über 85 °C | 5 Minuten |
| `backup` | `last_successful_automatic_backup` | `value:backup` | älter als 36 Stunden | älter als 72 Stunden | nicht |
| `dreame_vacuum` | `main_brush_left`, `side_brush_left`, `filter_left`, `sensor_dirty_left`, `wheel_dirty_left` | `value:<key>` | unter 1 | | 1 Stunde |
| `dreame_vacuum` | `detergent_status` | `value:detergent` | `low_detergent` | | 1 Stunde |

- Eine Festplatte ist ein Einhängepunkt: Jeder Sensor `disk_use_percent` ist
  eine eigene Prüfung; ein zweiter Sensor mit demselben Schlüssel an einem
  Gerät erhält seine Registry-ID angehängt, wie bei Störungssensoren.
- `above` und `below` enden erst 2 % der Grenze auf der anderen Seite
  (mindestens 0.1): Eine Festplatte über 85 % ist bei 83.3 % oder weniger
  wieder in Ordnung.
- Systemmonitor und Backup legen ihr Gerät als Dienst an. Ein solches Gerät
  erscheint, wenn eine Zeile der Tabelle zu einem seiner Sensoren passt, ohne
  `offline`.
- `dead_parrot.set_check` nimmt `limits` in der Einheit des Sensors für alle
  ausser `value:detergent`, und `level` (auch `off`); siehe unten.

### Woran ein Gerät hängt

Ein Gerät hängt an seiner Bridge (dem Gerät, über das es in Home Assistant
verbunden ist) und, bei einem WLAN-Gerät, das UniFi auch als Client sieht, am
Access Point, mit dem der Client zuletzt verbunden war. Begann das Problem
`offline` oder `weaker` des Geräts höchstens 30 Minuten vor dem Problem
(`offline`, `dropouts` oder eine [verlorene Verbindung](#verbindung-verloren))
dessen, woran es hängt, oder währenddessen, ist es
erklärt: Es erhält `cause` mit der Geräte-ID der Bridge oder des Access Points,
und seine Stufe sinkt auf `info`. Ein solches Gerät zählt in
`sensor.dead_parrot_health` als `affected`, nicht unter einer Stufe; seine
übrigen Prüfungen zählen wie gewohnt. Ist die Ursache vorbei, haben ihre Geräte
15 Minuten Zeit, zurückzukommen.

Ist die Integration eines Geräts 15 Minuten lang nicht geladen (die
Einrichtung schlug fehl oder wartet auf einen neuen Versuch), ist `offline` ihrer
Geräte unbekannt mit `reason: integration`, und `sensor.dead_parrot_health`
führt die Integration in `integrations` auf und ist mindestens `daily`. Das
gilt für einen Integrationseintrag mit mehreren Geräten, von denen mindestens
eines `offline` geprüft hat. Viele Integrationen haben einen Eintrag pro Gerät
(ein Relais, ein Drucker, ein Fernseher): Ist ein solcher Eintrag nicht
geladen, ist schlicht sein Gerät offline und wird mit seiner Wartezeit und
Stufe wie oben beurteilt. Ein Relais ohne Strom beim Start von Home Assistant
ist offline ab dem Beginn, der vor dem Neustart gespeichert wurde, sonst ab
dem Moment, in dem sein Eintrag nach den ersten zehn Minuten zum ersten Mal
als nicht geladen gesehen wurde; ein Gerät, dessen `offline` nicht geprüft
wird, bleibt ungeprüft.

Ist **jeder** Eintrag einer Integration mit je einem Gerät nicht geladen, etwa
bei drei Staubsaugern, deren Herstellercloud nicht antwortet, ist die
Integration die Ursache. Mit drei oder mehr solchen Einträgen (jeder mit
geprüftem `offline`, deaktivierte zählen nicht), die alle seit 15 Minuten nicht
geladen sind, wird sie in `integrations` aufgeführt, mit dem Moment, ab dem alle
nicht geladen waren, und `offline` ihrer Geräte ist unbekannt mit
`reason: integration`. Ein Gerät, dessen `offline` `critical` ist, etwa ein
Schloss, wird weiter wie oben beurteilt und sofort gemeldet. Sobald ein Eintrag
wieder lädt, wird jedes Gerät für sich beurteilt, ab dem echten Beginn seines
Ausfalls.

Eine Integration wird einmal aufgeführt, mit ihrem frühesten `since`, auch wenn
sie mehrere Einträge hat. Ein neuer Versuch, einen Eintrag einzurichten
(`setup_in_progress`), startet die 15 Minuten nicht neu; ein Eintrag, der lädt,
entladen, deaktiviert oder entfernt wird, beendet sie.

### Neue Geräte

Alles, was beim ersten Lauf von Dead Parrot vorhanden ist, gilt als bekannt.
Ein später gesehenes Gerät erhält sofort seine Standardwerte und hat auf
seinem Sensor Zustand `new: true`, bis Sie es mit `dead_parrot.confirm`
bestätigen.

### Auf der Geräteseite

Geräte haben auf ihrer Geräteseite unter *Konfiguration* bis zu drei
Bedienelemente für Einstellungen und sechs für die Batterie, nur für
Administratoren. Sie zeigen und
ändern dieselben Einstellungen wie die Aktionen unten: Eine Änderung per
Aktion zeigt sich dort sofort, und umgekehrt.

- **Wenn offline** (`select.<device>_when_offline`): die Stufe von `offline`,
  auf jedem Gerät, das nicht ausgelassen ist, auch auf einem, das standardmässig
  nicht geprüft wird (etwa einem Fernseher), und auf einem, wo sie
  ausgeschaltet ist.
  Die erste Auswahl ist der Standard und sagt, welcher es ist, etwa
  *Vorgabe: morgen*: die Stufe der Gruppe des Geräts, nach einer Einstellung
  für die Gruppe oder für alle Geräte und nach der Gerätebibliothek, wo sie
  das Modell kennt. Dann
  `critical`, `daily`, `info` und `off`. Eine Stufe zu wählen ist
  `dead_parrot.set_check` mit `check: offline`, diesem Gerät und dieser
  Stufe als `level` und behält eine für dieses Gerät gesetzte Wartezeit; der
  Standard nimmt Stufe und Wartezeit dieses Geräts zurück, dann gelten die
  Werte der Bibliothek wieder. Das Attribut `after` zeigt die Wartezeit, die
  jetzt gilt, in Minuten; `source` ist `library`, wenn die Bibliothek die
  Stufe oder die Wartezeit gibt, die der Standard zurückbringt, sonst
  `default`.
- **Offline nach** (`number.<device>_offline_after`), auf denselben Geräten:
  die Wartezeit von `offline`, die für dieses Gerät gilt, in Minuten, 1 bis
  20160 (14 Tage). Sie zu setzen ist `dead_parrot.set_check` mit
  `check: offline`, diesem Gerät und dieser Zeit als `after`. Nicht
  verfügbar, solange die Prüfung aus ist; eine hier gesetzte Zeit kommt
  zurück, wenn sie wieder eingeschaltet wird.
- **Stummgeschaltet** (`switch.<device>_muted`), auf jedem Gerät mit einem
  Zustandssensor: Ein schaltet das ganze Gerät
  stumm, bis Sie es wieder ausschalten. Eine Stummschaltung mit Datum
  (`dead_parrot.mute` mit `until`) schaltet ihn auch ein, mit dem Attribut
  `until`, und er geht von selbst aus, wenn sie endet. Aus beendet die
  Stummschaltung des Geräts; die einer einzelnen Prüfung zeigt er nicht, und
  sie bleibt.

Ein Gerät, dessen einzige Prüfung ausgeschaltet ist, hat keinen
Zustandssensor, weil niemand es prüft, und nichts stummzuschalten: Es behält
*Wenn offline* allein. Dessen Standard, oder eine andere Stufe, schaltet die
Prüfung wieder ein und bringt den Zustandssensor und *Stummgeschaltet* zurück.
Wartezeiten für alle Geräte, Batteriegrenzen und Stummschaltungen mit Datum
ändern die Aktionen.

### Gruppen

Jedes überwachte Gerät ist nach seiner Art in einer automatischen Gruppe,
etwa `locks`, `zigbee` oder `other`; die Tabelle steht unter
[Welche Geräte überwacht werden](#welche-geräte-überwacht-werden). Jede Gruppe mit einem Gerät erhält eine eigene Seite
unter dem Gerät Dead Parrot, unter *Geräte*, mit:

- **Wenn offline** (`select.dead_parrot_<group>_when_offline`): die Stufe von
  `offline` für alle Geräte der Gruppe. Die erste Auswahl ist der Standard,
  die Stufe der Tabelle nach einer Einstellung für alle Geräte, etwa
  *Vorgabe: kritisch*. Eine Stufe zu wählen ist `dead_parrot.set_check` mit
  `check: offline`, `group_id` und dieser Stufe als `level`; der Standard
  nimmt Stufe und Wartezeit der Gruppe zurück. Das Attribut `after` ist die
  Wartezeit, die für ihre Geräte gilt, in Minuten.
- **Offline nach** (`number.dead_parrot_<group>_offline_after`): diese
  Wartezeit, 1 bis 20160 Minuten. Sie zu setzen ist `dead_parrot.set_check`
  mit `check: offline`, `group_id` und `after`.
- **Geräte** (`sensor.dead_parrot_<group>_devices`, Diagnose): wie viele
  Geräte in der Gruppe sind. Die eigenen Geräte von Dead Parrot werden nie
  gezählt oder überwacht.

`<group>` ist der Schlüssel der Gruppe, oder der Name einer eigenen Gruppe in
Kleinbuchstaben mit `_` statt Leerzeichen (`Back garden` wird `back_garden`).
Beide Einstellungen sind nur für Administratoren. Stufe und Wartezeit kommen
je für sich vom ersten, der sie setzt: das Gerät, seine Gruppe, alle Geräte,
die Gerätebibliothek, die Vorgabe der Gruppe (die Tabelle). Eine Einstellung
eines Geräts gilt also vor seiner Gruppe, eine Gruppe vor allen Geräten und
jede eigene Einstellung vor der Bibliothek. Eine Stufe oder Wartezeit auf der
Seite einer Gruppe verdeckt, was die Bibliothek über ein Modell darin weiss;
der Ausweg ist eine Einstellung auf dem Gerät. Die Bibliothek verschiebt nie
ein Gerät in eine andere Gruppe. `off` aus der Bibliothek schaltet die Prüfung
für ein Modell aus, etwa für eine Art Gerät, die den grössten Teil des Tages
weg ist; `critical` aus der Bibliothek ohne eigene Wartezeit wartet höchstens
15 Minuten. Die mitgelieferte Bibliothek hat noch keinen solchen Wert. Eine
Änderung einer Gruppe gilt sofort und lädt Dead Parrot nicht neu, die ruhigen
zehn Minuten nach einem Start beginnen also nicht von vorn, und ein Problem,
das schon gemeldet ist, wird nicht noch einmal gesendet.

#### Eigene Gruppen

Unter *Einstellungen → Geräte & Dienste → Dead Parrot* legt **Gruppe
hinzufügen** eine eigene Gruppe an:

- **Name**: nicht leer und nicht der Name einer anderen Gruppe.
- **Geräte**: beliebige Geräte. Ein Gerät ist nur in einer Gruppe: eines, das
  hier gewählt wird, verlässt eine andere eigene Gruppe. Eine eigene Gruppe
  geht den automatischen Gruppen vor.
- **Wenn offline** und **Offline nach (Minuten)**: wie auf der Seite der
  Gruppe. Ohne eigene Stufe ist eine eigene Gruppe *Vorgabe: morgen*, nach 720
  Minuten, wie `other`. `critical` mit der Wartezeit, wie sie angezeigt wird,
  wartet höchstens 15 Minuten.

Das Zahnrad einer Gruppe ändert dasselbe: Name, Geräte, Stufe und Wartezeit
einer eigenen Gruppe; Stufe und Wartezeit einer automatischen Gruppe. Stufe
und Wartezeit sind nur einmal gespeichert, wie die Seite der Gruppe und
`dead_parrot.set_check` sie speichern; das Formular zeigt, was gerade gilt.

Ein Gerät, das aus Home Assistant gelöscht wird, verlässt seine Gruppe; ein
Gerät, dessen Haupteintrag gelöscht wird, bleibt mit dem Eintrag darin, der es
jetzt trägt, wie seine Einstellungen.

Jede Gruppe ist ein Untereintrag (config subentry) von Dead Parrot. Wird eine
Gruppe gelöscht, sind ihre Einstellungen und ihre Seite weg, und ihre Geräte
sind wieder in ihrer automatischen Gruppe. Eine gelöschte automatische Gruppe
kommt beim nächsten Start mit ihren Standards zurück.

### Batterietyp und Wechsel

Jedes Gerät mit der Prüfung `battery` hat sechs weitere Bedienelemente unter
*Konfiguration*, nur für Administratoren. Sie ersetzen, wofür viele Battery
Notes brauchen.

- **Batterietyp** (`select.<device>_battery_type`): einer der üblichen Typen
  (`AAA`, `AA`, `C`, `D`, `9V`, `CR2032`, `CR2450`, `CR2477`, `CR123A`, `CR2`,
  `CR1632`, `CR2430`, `LR44`, `18650`), `Rechargeable` (Akku), jeder andere
  Typ, der im Haus gespeichert ist oder von einem Gerät oder der Bibliothek
  für ein Gerät im Haus genannt wird, und
  `not_entered` (*Nicht eingetragen*), das Typ und Anzahl zurücknimmt. Einen
  Typ, der nicht in der Liste steht, tragen Sie mit `dead_parrot.set_battery`
  ein; danach ist er eine Option. Solange nichts eingetragen ist, zeigt er,
  was das Gerät selbst nennt (Matter), sonst den Typ, der bei einem anderen
  Gerät desselben Herstellers und Modells im Haus eingetragen ist, sonst den
  Typ der Gerätebibliothek und danach der Bibliothek von Battery Notes; dann
  hat er das Attribut `source` (`sensor`, `same_model` oder `library`). Sonst
  ist er unbekannt. Einen eingetragenen Typ ändert die Bibliothek nie. Ein Typ
  der Bibliothek, der nicht in der Liste steht, ist ebenfalls eine Option.
- **Batterieanzahl** (`number.<device>_battery_quantity`): wie viele, eine
  ganze Zahl von 1 bis 100. Ein gewählter Typ behält die angezeigte Anzahl
  und umgekehrt. Solange nichts eingetragen ist, kommt sie mit dem Typ, mit
  derselben `source`.
- **Batterie gewechselt** (`date.<device>_battery_replaced`): der Tag des
  letzten Wechsels. Ein Datum hier korrigiert den letzten Wechsel, oder ist
  der erste. Das Attribut `source` ist `detected`, wenn Dead Parrot den
  Wechsel selbst eingetragen hat.
- **Batterie jetzt gewechselt** (`button.<device>_battery_replaced_now`): ein
  Wechsel jetzt. Jeder Wechsel bleibt gespeichert, keiner wird überschrieben.
- **Batteriewechsel: ja** und **Batteriewechsel: nein**
  (`button.<device>_battery_change_yes`, `button.<device>_battery_change_no`):
  die Antwort auf einen erkannten Wechsel, siehe unten.

Mit `dead_parrot.set_battery` setzen Sie Typ (`type`), Anzahl (`quantity`),
Notiz (`note`) und alle Wechsel (`replaced`, Zeitpunkte mit Zeitzone; ersetzt
die gespeicherten) eines Geräts; so übernehmen Sie die Daten von Battery
Notes, Gerät für Gerät. `dead_parrot.get_batteries` liefert jedes Gerät mit
Batterie mit Stand, Typ, Anzahl, Notiz und allen Wechseln, zum Vergleichen
nach der Übernahme oder für eine Liste im Dashboard. Die Daten liegen in
`.storage/dead_parrot.batteries`. Sie ziehen mit dem Gerät um wie die
Einstellungen und bleiben 30 Tage, wenn das Gerät gelöscht wird: So lange
gibt Home Assistant einem wieder hinzugefügten Gerät seine alte ID zurück.

Solange Battery Notes seinen Sensor `battery_plus` an ein Gerät hängt, liest
Dead Parrot den Stand dort. Fehlt er, übernimmt der eigene Batteriesensor des
Geräts, ohne Meldung und ohne dass ein laufendes Problem neu beginnt.

#### Erkannte Batteriewechsel

Einmal am Tag, zur Zeit der Zusammenfassung (Option `summary_time`, auch ohne
Ziel für Meldungen), liest Dead Parrot die stündlichen Statistiken der letzten
60 Tage jedes Batteriesensors und sucht nach einer neuen Batterie. Nicht dabei
sind binäre Batteriesensoren, der Typ `Rechargeable`, Geräte, die sich selbst
laden, und Sensoren ohne Statistik. Lief Home Assistant zu dieser Zeit nicht,
wird die Suche nach der Schonfrist beim Start einmal nachgeholt.

- **Ein gefundener Wechsel ist eine Frage.** *Batteriewechsel: ja* trägt ihn
  zum gefundenen Zeitpunkt ein, *Batteriewechsel: nein* trägt nichts ein.
  Ohne Frage sind beide nicht verfügbar; eine Frage schliesst sich nach 14
  Tagen von selbst. `dead_parrot.get_batteries` zeigt sie als `question`,
  `dead_parrot.answer_battery_change` beantwortet sie. Mit einem Ziel für Meldungen kommt die Frage auch aufs Telefon
  ([Meldungen](#meldungen)).
- **Ausgelernt hört das Fragen auf.** Nach 5 Ja hintereinander auf `sure`-Fragen,
  im ganzen Haus, wird ein `sure`-Wechsel ohne Frage eingetragen; das Datum
  hat dann `source: detected`. *Batteriewechsel: nein* nimmt einen solchen
  Eintrag 30 Tage lang zurück, ebenso, wenn er in `replaced` von
  `dead_parrot.set_battery` fehlt; beides setzt die Zählung auf 0. Ein
  `unsure`-Wechsel wird immer gefragt, ebenso drei oder mehr Geräte eines
  Modells, deren Batterie innerhalb von 24 Stunden anstieg: Sie werden nie
  von selbst eingetragen, und ihre Antworten zählen nicht.
- **Nie doppelt.** Ein von Hand eingetragener Wechsel innerhalb von 3 Tagen
  um einen gefundenen ist derselbe: Er wird weder gefragt noch nochmals
  eingetragen. Das Datum oder *Batterie jetzt gewechselt* innerhalb von 3
  Tagen um eine offene Frage beantworten sie mit Ja, zum gefundenen
  Zeitpunkt. Nach einer Frage oder einem Eintrag bleibt das Gerät 14 Tage in
  Ruhe.
- **Neue Firmware** innerhalb eines Tages um den Anstieg macht einen Wechsel
  nie `sure`: Dead Parrot behält den Zeitpunkt der letzten neuen
  Firmware-Version eines Geräts 14 Tage.

### Eine Prüfung ändern

Jede eingebaute Prüfung lässt sich für einen Störungs- oder Wertsensor, ein
Gerät oder alle Geräte ändern, mit `dead_parrot.set_check` (nur
Administratoren); `offline` auch für eine Gruppe (`group_id`). Es zählt die
genauste Einstellung, Feld für Feld: Sensor, dann Gerät, dann Gruppe, dann
alle, dann für `offline` die Gerätebibliothek, dann der eingebaute Standard.
Ein Gerät, das nur seine Wartezeit ändert, behält die Stufe, die für alle
Geräte gesetzt ist.

| Feld | Für | Bedeutung |
|---|---|---|
| `level` | jede Prüfung | `critical`, `daily`, `info` oder `off`: Die Prüfung gibt es nicht. `signal` kennt nur `off`. |
| `after` | `offline`, `fault:…` | Minuten, bis es ein Problem ist (0 bis 20160, 14 Tage). |
| `limits` | `battery`, `value:…` | `battery`: Prozent pro Stufe, ersetzt die Tabelle oben. `value:…`: die Grenze pro Stufe in der Einheit des Sensors (Stunden bei `value:backup`), jede Stufe wartet so lange wie die eingebaute Stufe ihres Levels, bei einem Level ohne eingebaute Stufe so lange wie die erste. Eine fehlende Stufe wird nicht verwendet. Nicht zusammen mit `level`, ausser `off`. `level` allein gibt jeder Batteriestufe dieses Level; eine Wertprüfung behält eine Stufe, die zuerst gilt, mit diesem Level. |
| `count` | `dropouts` | Aussetzer innerhalb einer Stunde (2 bis 100). |
| `urgent` | alle ausser `signal` | Ein kritisches Problem durchbricht ein stummes Telefon (siehe [Meldungen](#meldungen)). |

- `check` ist `offline`, `dropouts`, `battery`, `signal`, `fault:<key>` oder
  `value:<key>`, wie es der Health-Sensor aufführt, ohne angehängte
  Registry-ID. `entity_id` gibt es nur für einen Störungs- oder Wertsensor,
  `device_id` darf jedes Gerät einer Gruppe sein; ohne beides gilt die
  Einstellung für alle Geräte. `group_id` ist die ID des Untereintrags der
  Gruppe oder der Schlüssel einer automatischen Gruppe, etwa `locks`. Eigene
  Prüfungen ändert
  `dead_parrot.set_own_check`, siehe unten.
- Ein Störungssensor ohne Standard wird zu einer normalen Prüfung, sobald er
  eine Stufe hat, und wartet 5 Minuten, ausser `after` ist gesetzt. Bei einem
  Dienst geht das nicht: Einer, dessen Störungssensoren alle keinen Standard
  haben, erscheint gar nicht. `offline`
  eines Geräts, das standardmässig nicht geprüft wird, braucht eine Stufe und
  wartet dann so lange wie seine Gruppe (12 Stunden), ausser `after` ist
  gesetzt. Dasselbe gilt, wo die Bibliothek `offline` für ein Modell
  ausschaltet; wo sie eine Stufe nennt, ist die Prüfung eingeschaltet. Ein
  Dienst hat kein `offline`: Eine Stufe für seine Gruppe oder für alle Geräte
  erreicht ihn nicht, erst eine mit seiner `device_id` schaltet die Prüfung
  ein.
- **Kritisch ist schnell.** Wo `offline` die Stufe `critical` ohne `after` in
  derselben Einstellung (oder einer genaueren) erhält, gelten höchstens 15
  Minuten: Ein Gerät, das 12 Stunden warten würde, wartet 15 Minuten, eines
  mit 5 Minuten weiter 5. Ein `after`, das mit ihr gesetzt ist, oder für das
  Gerät unter `critical` für alle Geräte, gilt immer.
- `signal: off` lässt das Signal aus dem Health weg; der übliche Pegel wird
  weiter gelernt, und seine Vorfälle bleiben.
- Eine Änderung gilt sofort. Eine geänderte Wartezeit zählt ab dem
  gespeicherten Beginn des Ausfalls oder der Störung, nicht ab der Änderung.
  Eine neue Stufe oder `urgent` behält ein laufendes Problem und seinen
  Beginn; `daily` zu `critical` schickt also eine kritische Meldung und kein
  «Wieder in Ordnung». Eine neue Grenze oder Anzahl wird neu beurteilt, ohne die 2 %
  oder 5 Punkte der alten: Eine Festplatte mit 86 % ist mit der Grenze 87 in
  Ordnung, mit der Grenze 80 geht ihr Problem mit dem alten Beginn weiter;
  eine Wartezeit, die erst läuft, beginnt mit einer neuen Grenze von vorn.
  Auch eine Stufe, die erst die neue Grenze erreicht, wartet ihre Zeit ab der
  Änderung, selbst wenn schon eine andere Stufe läuft. Dasselbe gilt für `dead_parrot.reset_check` und für eine geänderte eigene
  Prüfung.
- `dead_parrot.reset_check` entfernt die Einstellung für einen Sensor, ein
  Gerät, eine Gruppe oder alle: Was darunter liegt, gilt wieder.
- `dead_parrot.get_settings` liefert jede Einstellung mit Registry-ID, Name
  und Entity-ID und dem eingebauten Standard, den sie ersetzt, und jede
  Stummschaltung mit Geräte-ID, Name, Prüfung und Ende (`until`, null ohne
  Ende). Eine Einstellung einer Gruppe hat `group_id`, ihren Schlüssel
  (`group`) und ihren Namen (`name`). Für `offline` eines Geräts, dessen
  Modell die Bibliothek kennt, sind Stufe und Wartezeit der Bibliothek über
  denen seiner Gruppe der Standard, mit `source: library`. Unter `defaults`
  stehen die eingebauten Standards für alle Geräte von `offline` (die Zeile
  «alles andere»), `dropouts`, `battery` und `signal` sowie die Wartezeit
  eines Störungssensors ohne Standard. Die Störungs- und die Wertetabelle und
  die übrigen Zeilen der Offline-Tabelle stehen nicht darin, sondern oben;
  eine Einstellung einer solchen Prüfung nennt den Standard, den sie ersetzt.
- Einstellungen liegen in `.storage/dead_parrot.settings`, nach Registry-ID:
  Ein Umbenennen behält sie, ein gelöschtes Gerät oder ein gelöschter Sensor
  nimmt sie mit (ein deaktiviertes nicht). Wird die Integration entfernt, wird
  die Datei gelöscht.

Beispiele (erfundene Namen):

```yaml
# Ein Gerät, das zwei Tage aus sein darf.
action: dead_parrot.set_check
data:
  check: offline
  device_id: 0123456789abcdef0123456789abcdef  # Ferienlampe
  after: 2880
---
# Ein Störungssensor ohne Standard erhält eine Stufe.
action: dead_parrot.set_check
data:
  check: fault:problem
  entity_id: binary_sensor.garden_pump_problem
  level: daily
---
# Batteriegrenzen für alle Geräte.
action: dead_parrot.set_check
data:
  check: battery
  limits:
    daily: 20
    info: 40
---
# Eine Festplatte über 80 % ist heute wissenswert, über 90 % sofort.
action: dead_parrot.set_check
data:
  check: value:disk
  entity_id: sensor.system_monitor_disk_usage
  limits:
    daily: 80
    critical: 90
```

### Updates

Die Prüfung `update` sagt, ob die Updates eines Geräts automatisch installiert
werden dürfen und wie lange eine neue Version zuerst wartet
([ADR-0013](../adr/0013-updates-one-after-the-other.md)). Dead Parrot
installiert nie selbst etwas. Die Einstellung zeigt sich in `mode`, `due` und
`position` von `dead_parrot.get_updates` und in
`sensor.dead_parrot_next_update` (der Probelauf: `idle`, `waiting`, `due`,
`running`, `stopped`); `dead_parrot.take_update` gibt das nächste fällige
Update an eine Automation heraus, die es installiert.

| Feld | Bedeutung |
|---|---|
| `install` | `automatic` oder `manual`. |
| `wait` | Ganze Tage, die eine Version wartet, bevor sie installiert werden darf, 0 bis 60. |
| `level` | `critical`, `daily`, `info` oder `off`: die Stufe eines fehlgeschlagenen Updates ([Fehlgeschlagene Updates](#fehlgeschlagene-updates)). |

- Sie lässt sich für ein Gerät, eine Gruppe (eine automatische mit ihrem
  Schlüssel, eine eigene mit ihrer ID) oder alle Geräte setzen. Jedes Feld
  kommt vom ersten, das es setzt: Gerät, Gruppe, alle; sonst `manual`, 7 Tage
  und `daily`. `after`, `limits`, `count` und `urgent` werden für `update`
  abgelehnt, `install` und `wait` für jede andere Prüfung. Ein Gerät ohne
  Update-Entität hat keine Prüfung `update`.
- **Am Anfang ist alles `manual`,** auch nach einem Update von Dead Parrot mit
  früher gespeicherten Einstellungen: Kein Gerät wird aktualisiert, nur weil
  Dead Parrot installiert oder aktualisiert wurde.
- **Manche Geräte sind nie automatisch,** was auch eingestellt ist: Schlösser,
  Garagentore und Tore, Ventile, Thermostate und Warmwasserbereiter sowie jedes
  Gerät, das nicht zu einer bekannten Integration gehört oder an dem andere
  hängen. In einer Gruppe auf `automatic` bleibt ein solches Gerät `manual`,
  und `why` von `get_updates` nennt den Grund; die anderen Geräte sind
  `automatic`.
- **Was als Nächstes käme.** Ein Update ist `due` (fällig), wenn es automatisch
  sein darf, auf `automatic` steht und seit dem ersten Sehen dieser Version
  `wait` Tage gewartet hat. Unter den fälligen kommt zuerst die kürzere
  Installationszeit (WLAN vor Thread, Zigbee und Z-Wave), dann die am längsten
  fällige, dann nach Name; `position` 1 ist das nächste. Ein Gerät mit einem
  Problem der Stufe `daily` oder `critical` wird übergangen, bis es vorbei ist,
  und hält die anderen nicht auf.
- **Auf der Geräteseite.** Eine Gruppe zeigt `select.dead_parrot_<group>_updates`
  (*Updates*: `default_manual` oder `default_automatic`, `automatic`, `manual`)
  und `number.dead_parrot_<group>_update_waiting_time` (0 bis 60 Tage), ein
  Gerät nur `select.<device>_updates`, dessen Attribut `wait` die Wartezeit
  ist, die gilt. Beide stehen unter *Konfiguration*, nur für Administratoren,
  und zeigen dasselbe wie `set_check`, in beide Richtungen. Die erste Auswahl
  sagt, welcher Standard gilt; ihn zu wählen nimmt `install` dieses Bereichs
  zurück, bei einer Gruppe auch `wait`. Eine Änderung an einer Gruppe ändert
  die Standard-Auswahl ihrer Geräte, und nichts wird neu geladen. Ein Gerät hat
  den Select nur, solange es automatisch installiert werden könnte (kein
  Schloss, Ventil, Thermostat, Warmwasserspeicher, Garagentor, Tor oder Tür,
  keine Bridge, keine unbekannte Integration); eine Gruppe hat beide nur,
  solange sie ein solches Gerät hat. Ein Ventil, das einem Gerät hinzugefügt
  wird, nimmt seinen Select weg, und entfernt bringt es ihn zurück; was
  gesetzt war, bleibt gespeichert und wirkt derweil nicht.
- **Eines nach dem anderen.** `dead_parrot.take_update` (Administratoren, mit
  Antwort) liefert das nächste fällige Update und speichert es als laufend,
  bevor es antwortet; ein Neustart verliert es nicht. Wer es übernimmt, muss
  es installieren, etwa mit `update.install`. Nichts weiter wird
  herausgegeben, solange es läuft, solange eine von Hand gestartete
  Installation auf irgendeinem Gerät `in_progress` sagt (höchstens 12 Stunden),
  und in den ersten zehn Minuten nach dem Start von Home Assistant: `entity_id`
  ist null und `reason` ist `running` oder `starting`; `nothing_due`, wenn
  nichts fällig ist, was immer so ist, solange alles `manual` ist.
- **Durch, fehlgeschlagen oder hängend.** Eine Installation ist durch, wenn
  das Gerät 5 Minuten lang mit einer anderen Version oder ohne Angebot zurück
  ist. Wird nach 15 Minuten noch die alte Version angeboten, ist sie
  fehlgeschlagen: Die Reihe ist `stopped` (`reason: failed`), und nur dieses
  Gerät wird 24 Stunden später wieder herausgegeben; nach drei
  fehlgeschlagenen Versuchen mit einer Version nicht mehr. Ein Gerät, das
  innerhalb der Zeit seiner Integration nicht zurück ist oder noch
  `in_progress` sagt, hält sie auch an (`not_back`, `hangs`); sie geht von
  selbst weiter, wenn das Gerät das Update hat. Ein Neustart gibt einer
  laufenden Installation ihre Zeit neu.
- **Was einen Halt beendet.** Das Update von Hand installieren, die Version
  überspringen, eine neuere Version (sie wartet zuerst ihre `wait` Tage), das
  Gerät auf `manual` stellen, es ausnehmen, es oder seine Update-Entität
  deaktivieren oder löschen. Die letzten lassen auch eine herausgegebene
  Installation fallen. Das Gerät wieder auf `automatic` stellen beginnt die
  Zählung der fehlgeschlagenen Versuche neu.
- **Auf der Seite in der Seitenleiste.** Die Seite einer Gruppe unter
  *Einrichten → Gruppen* hat die Listen **Updates** (*Von Hand* oder
  *Automatisch*, der Standard zuerst) und, nur solange *Automatisch* gilt,
  **Wartezeit für Updates** (0, 1, 3, 7, 14, 30 und 60 Tage und der gesetzte
  Wert, wenn er ein anderer ist), neben *Wenn offline*. Jede wirkt sofort,
  über `set_check` und `reset_check` mit `check: update`; der Standard nimmt
  `install` und `wait` zurück. Eine Gruppe ohne Gerät, das automatisch
  installiert werden könnte, hat stattdessen eine Zeile, *Updates werden von
  Hand eingespielt*, mit dem Grund. Darunter steht, was nie automatisch
  geschieht und dass ohne die Automation aus der Blueprint nichts eingespielt
  wird. Die Zeile der Gruppe in der Liste sagt *Updates automatisch*, wenn es
  so ist. Die Seite zeigt, was die Geräteseite zeigt, und umgekehrt.

#### Vom Probelauf zur Automation

Der Weg in fünf Schritten; dieselbe Anleitung steht auf Englisch in
[updates.md](../updates.md).

1. **Alles beginnt als *Von Hand*.** Stellen Sie eine Gruppe auf der
   Geräteseite auf *Automatisch*. Ohne die Blueprint wird nichts installiert:
   Das ist der Probelauf. Ansehen können Sie ihn in
   `sensor.dead_parrot_next_update` und mit `dead_parrot.get_updates`.
2. **Was nie automatisch ist,** steht oben. Ein Relais hinter einem Ventil oder
   Garagentor wird nicht erkannt, es ist ein gewöhnlicher Schalter: Stellen Sie
   dieses Gerät auf *Von Hand*, oder machen Sie eine eigene Gruppe, die für alle
   solchen Geräte *Von Hand* bleibt. Ein Schalter, den Sie mit dem Hilfsmittel
   *Gerätetyp eines Schalters ändern* von Home Assistant als Schloss oder Ventil
   anzeigen lassen, wird erkannt.
3. **Die Blueprint importieren,** mit ihrer Adresse oder dem Knopf in
   [updates.md](../updates.md):
   `https://github.com/chriguschneider/hass-dead-parrot/blob/master/blueprints/automation/dead_parrot/install_updates.yaml`.
   Schalten Sie jede andere Automation aus, die Updates installiert, und die
   automatische Aktualisierung eines Geräts selbst: Sie geht an der Wartezeit
   vorbei.
4. **Ein Fehler hält alles an.** Schlägt ein Update fehl oder kommt ein Gerät
   nicht zurück, steht `sensor.dead_parrot_next_update` auf `stopped` und
   nichts Weiteres wird installiert. Weiter geht es, wenn Sie das Update von
   Hand installieren, das Gerät auf *Von Hand* stellen oder die Version
   überspringen; das fehlgeschlagene Gerät wird sonst nach 24 Stunden wieder
   versucht, höchstens dreimal mit derselben Version. Nach dem dritten
   Fehlversuch hilft Warten nicht mehr: Alles bleibt angehalten, bis Sie eines
   davon tun oder eine neuere Version kommt. *Ausführen* im Menü der Automation
   überspringt deren Bedingungen und installiert auch ausserhalb des
   Zeitfensters; was fällig ist und dass nur eines aufs Mal läuft, entscheidet
   weiterhin Dead Parrot.
5. **Wie lange es dauert.** Eines nach dem anderen, schnelle Geräte zuerst; ein
   Gerät an Thread braucht Stunden. Nichts unterbricht eine laufende
   Installation, auch nicht das Ende des Zeitfensters (09:00 bis 21:00, wenn Sie
   es nicht ändern).

```yaml
# Jedes Z-Wave-Gerät der Gartengruppe wartet 3 Tage und darf dann automatisch sein.
action: dead_parrot.set_check
data:
  check: update
  group_id: 0123456789abcdef0123456789abcdef  # Garten
  install: automatic
  wait: 3
```

### Bekanntes stummschalten

`dead_parrot.mute` schaltet ein ganzes Gerät oder eine seiner Prüfungen
(`check`, wie es der Health-Sensor aufführt) stumm, bis zu einem Datum (der
Beginn dieses Tages, Ortszeit) oder einem Datum mit Uhrzeit in der Zukunft;
ohne `until`, bis die Stummschaltung beendet wird, mit `muted_until: null`.
**Ein stummes Problem bleibt sichtbar:** Der Zustand des Geräts ändert sich
nicht, und die Prüfung erhält `muted_until`. Nur `sensor.dead_parrot_health`
lässt es weg: Ein stummes Problem zählt unter keiner Stufe und bestimmt
seinen Zustand nicht, und das Attribut `muted` zählt die Geräte mit
mindestens einem stummen Problem. Eine Stummschaltung endet von selbst zu
diesem Zeitpunkt, innerhalb einer Minute bemerkt; `dead_parrot.unmute`
beendet sie früher, ohne `check` jede Stummschaltung des Geräts. Beides nur
für Administratoren.

```yaml
# Der Gartensensor ist über den Winter weggeräumt.
action: dead_parrot.mute
data:
  device_id: fedcba9876543210fedcba9876543210  # Garden sensor
  until: "2027-03-21"
```

### Eigene Prüfungen

`dead_parrot.set_own_check` legt eine eigene Prüfung auf einem beliebigen
Sensor an (nur Administratoren). Sie hat einen Namen (`name`), einen Sensor
(`entity_id`), eine Bedingung (`condition`) und eine oder mehrere Stufen, jede
mit einem Wert (`value`), einer Stufe (`level`) und einer Wartezeit `after` in
Minuten:

| `condition` | `value` | Ein Problem, wenn |
|---|---|---|
| `on`, `off` | keiner | der Zustand `on` / `off` ist |
| `above`, `below` | eine Zahl | der Zustand eine Zahl darüber / darunter ist |
| `equal`, `not_equal` | ein oder mehrere Texte | der Zustand einer davon / keiner davon ist |
| `older_than` | Stunden | der Zustand ein Zeitpunkt ist und weiter zurückliegt |
| `not_reported` | Minuten | keiner der gewählten Sensoren (einer bis zehn) sich so lange gemeldet hat |

- Eine Stufe wird als `value`, `level` und `after` angegeben, mehrere als
  `steps`, eine Liste davon. Es zählt die höchste Stufe, die gilt. `on`, `off`
  und Texte haben eine Stufe; jede Stufe hat ein eigenes `level`, und ein
  höheres `level` braucht einen schlechteren Wert. Eine falsche Kombination
  wird mit einer Meldung abgelehnt, die sagt, was falsch ist.
- `above` und `below` enden 2 % der Grenze auf der anderen Seite, mindestens
  0.1.
- `unavailable` und `unknown` sind unbekannt, ausser bei `not_reported`, wo
  sie keine Meldung sind. Solange `after` läuft, ist die Prüfung `ok` mit
  `reason: waiting`; der Beginn übersteht einen Neustart.
- `not_reported` liest einmal pro Minute, wann sich jeder Sensor zuletzt
  gemeldet hat, auch mit demselben Wert. Manche Netze lassen die letzten Werte
  toter Geräte stehen, und ein Sensor, der sich alle paar Sekunden meldet, ist
  dann das einzige Zeichen. Die letzte Meldung wird gespeichert. Ein Problem
  bleibt über ein Neuladen (das Speichern einer Option ist eines) und über
  einen Neustart, bis sich ein Sensor wirklich wieder meldet: Nach einem
  Start schreiben viele Integrationen den letzten bekannten Zustand noch
  einmal, darum ist der erste Zustand eines Sensors nach einem Start keine
  Meldung, der nächste schon. Ohne Problem zählt die Stille über ein
  Neuladen weiter; nach einem Neustart zählt sie ab dem Start von Home
  Assistant, so löst eine Nacht mit ausgeschaltetem Home Assistant keinen
  Alarm aus.
- Die Prüfung heisst `own:<id>`; die Antwort der Aktion nennt sie, und die ID
  bleibt. Sie gehört zum Gerät ihres (ersten) Sensors und erscheint in dessen
  Zustand, auch wenn das Gerät vorher keinen hatte. Stummschalten, `off` und
  die Meldungen gehen wie bei jeder anderen Prüfung; `urgent: true`
  durchbricht ein stummes Telefon.
- Ein Sensor **ohne Gerät** hat keinen Zustandssensor. Seine Prüfung zählt in
  `sensor.dead_parrot_health` wie ein eigenes Gerät und steht in dessen
  Attribut `own`; `dead_parrot.mute` und `dead_parrot.unmute` nehmen dann nur
  ihr `check`.
- Mit `check` auf ihrem Schlüssel ändert `dead_parrot.set_own_check` eine
  eigene Prüfung; `dead_parrot.remove_own_check` entfernt sie samt ihren
  Stummschaltungen. `dead_parrot.get_settings` führt sie unter `own` auf. Sie
  liegen in `.storage/dead_parrot.settings`. Ein gelöschter Sensor lässt seine
  Prüfung `unknown` mit `reason: missing`; sie wird nicht von selbst entfernt.

Beispiele (erfundene Namen):

```yaml
# Ein Fehlertext, der nicht "no_error" ist, nach 10 Minuten.
action: dead_parrot.set_own_check
data:
  name: Poolpumpe Fehler
  entity_id: sensor.pool_pump_error
  condition: not_equal
  value: no_error
  level: daily
  after: 10
---
# Ein Sensor ohne Gerät: die Feuchtigkeit im Keller, in zwei Stufen.
action: dead_parrot.set_own_check
data:
  name: Keller zu feucht
  entity_id: sensor.cellar_humidity
  condition: above
  steps:
    - value: 70
      level: daily
      after: 30
    - value: 80
      level: critical
      after: 30
---
# Ein Netz, dessen Sensoren verstummen, während ihre Werte stehen bleiben.
action: dead_parrot.set_own_check
data:
  name: Zigbee-Netz still
  entity_id:
    - sensor.hall_motion_illuminance
    - sensor.garden_sensor_temperature
    - sensor.attic_power
  condition: not_reported
  value: 30
  level: critical
```

### Signal

Das Signal wird für jedes Gerät mit einem Signalsensor in dBm verglichen, über
WLAN (das Gerät hat eine MAC-Verbindung), Bluetooth oder Z-Wave. Die Option
`radios` gilt nur für diesen Vergleich und für Vorfälle. Vorfälle, Ereignisse
und die Karte kommen weiterhin nur von diesen Funkgeräten.

Ein **Z-Wave**-Knoten zählt mit seinem RSSI-Sensor (bei Z-Wave JS englisch
*Signal strength*), mit derselben Regel und aus seinem eigenen
Verlauf wie bei WLAN. Die Sensoren für das Grundrauschen des Controllers sind
nicht das Signal eines Geräts und werden ausgelassen. Z-Wave JS liefert den
Sensor des Knotens deaktiviert aus.

Bei einem **Zigbee**-Gerät von Zigbee2MQTT wird die Verbindungsqualität
(`lqi`, 0 bis 255) gelernt: übliches Niveau und Streuung stehen mit der
Einheit `lqi` in `dead_parrot.get_devices`. Eine Regel dafür gibt es noch
nicht. Die Prüfung `signal` sagt darum immer `unknown` mit dem Grund
`learning_rule`, was auch immer der Wert ist: kein Vorfall, kein Ereignis,
keine Meldung, kein «besser als üblich», und der Zustand des Geräts bleibt
davon unberührt. Solange seine Regel gelernt wird, zählt das Gerät in
`watched` und `learning` von `sensor.dead_parrot_incidents` und damit auf der
Karte unter «lernt noch». Zigbee2MQTT liefert den Sensor deaktiviert aus. ZHA und
deCONZ werden noch nicht gelesen.

Viele Integrationen liefern ihren Signalsensor **deaktiviert** aus. Um ein
solches Gerät zu überwachen, öffnen Sie dessen Seite in Home Assistant, wählen
die deaktivierte Signal-Entität, öffnen deren Einstellungen und schalten
**Aktiviert** ein. Dead Parrot erkennt sie ohne Neustart. Home Assistant
führt Statistiken erst ab dem Einschalten, ein neu aktivierter Sensor lernt
also zuerst 7 Tage.

### Bluetooth

Bei einem Bluetooth-Gerät wird der Wert hier gemessen und nicht aus seinem
Signalsensor gelesen: Es ist das stärkste Signal, mit dem einer Ihrer
Bluetooth-Empfänger (Adapter und Proxys) das Gerät gerade hört. Seit Home
Assistant 2026.12 zeigt ein batteriebetriebener BTHome-Sensor den Wert des
Empfängers, der die letzte Nachricht zuerst weitergab; das kann 20 bis 50 dB
schwächer sein als beim besten
([ADR-0006](../adr/0006-measure-bluetooth-at-the-strongest-scanner.md)).

- Das Gerät braucht weiterhin einen aktivierten Signalsensor, um überwacht zu
  werden, und dieser Sensor ist die angezeigte `entity`. `usual` und `current`
  sind die gemessenen Werte.
- Dead Parrot führt die Stundenmittel dieser Messung als eigene
  Statistik in der Datenbank von Home Assistant (keine zusätzlichen
  Entitäten). Wird die Integration entfernt, wird sie gelöscht.
- Der eigene Verlauf des Signalsensors wird nicht verwendet, jedes
  Bluetooth-Gerät ist also in seinen ersten 7 Tagen `learning`.
- Ohne die Bluetooth-Integration haben Bluetooth-Geräte keinen Wert; WLAN
  funktioniert auch ohne sie.

## Zustand

Jedes überwachte Gerät erhält auf seiner eigenen Geräteseite einen Sensor
**Zustand** (zum Beispiel *Garden sensor Zustand*); Dead Parrot legt
dafür kein eigenes Gerät an. Sein Zustand beantwortet die Frage *Was passiert,
wenn ich es bis morgen liegen lasse?*

| Zustand | Bedeutung |
|---|---|
| `critical` (Kritisch) | Sofort handeln: Ein Netzwerkgerät oder ein Schloss ist offline, ein Netzwerkgerät setzt immer wieder aus, ein Störungssensor meldet Rauch, Gas, Kohlenmonoxid, Hitze, Überhitzung, Überlast, Überstrom, Überspannung, ein blockiertes Schloss oder eine defekte Festplatte, ein Wert von Festplatte, Speicher, Prozessortemperatur, Druck oder Zigbee-Chip ist über seiner zweiten Grenze oder das letzte Backup älter als 72 Stunden, oder eine eigene oder geänderte Prüfung sagt `critical`. |
| `daily` (Morgen) | Kaputt, kann aber bis morgen warten: Das Gerät ist länger offline, als seine Art erlaubt, seine Batterie ist unter 10 % (oder ein binärer Batteriesensor ist `on`), ein Störungssensor meldet eine Störung, ein Wert von Festplatte, Speicher, Prozessortemperatur, Druck oder Zigbee-Chip ist über seiner ersten Grenze, das letzte Backup ist älter als 36 Stunden, eine Bürste, ein Filter oder ein Sensor eines Saugroboters ist verbraucht oder sein Reinigungsmittel knapp, eine eigene oder geänderte Prüfung sagt `daily`, oder es ist zusammen mit vielen anderen Geräten weg oder schwächer als üblich. |
| `info` (Info) | Gut zu wissen: Die Batterie ist unter 30 %, das Signal ist schwächer als üblich, oder es ist schwach (-75 dBm oder weniger in den letzten 24 Stunden, auch wenn das üblich ist), ein Shelly braucht einen Neustart, ein Synology hat einen Rat zu seinen Einstellungen, ein Brother-Drucker meldet eine Störung, das Problem ist durch das erklärt, woran das Gerät hängt, oder eine eigene oder geänderte Prüfung sagt `info`. |
| `ok` (In Ordnung) | Keine Prüfung fand ein Problem, und mindestens eine konnte es beurteilen. |
| unbekannt | Noch nichts messbar: lernt noch, kein Wert, nichts, was es sagen kann, oder die Integration meldet das Gerät nie als weg (`bthome`). Unbekannt ist nie in Ordnung. |

Die Seite in der Seitenleiste nennt die Stufen einer Prüfung anders: *Sofort
melden* ist `critical` (*Kritisch* auf einer Geräteseite), *Einmal am Tag
melden* ist `daily` (*Morgen*), *Nur anzeigen* ist `info` und *Nicht prüfen* ist
`off`.

Der Zustand ist die höchste Stufe der Prüfungen des Geräts. Das Attribut
`checks` listet sie auf (`signal`, `offline`, `dropouts`, `battery`,
`fault:…`, `value:…`, `own:…`), je mit `answer` (`problem`, `ok`, `unknown`,
oder `unset` für einen Störungssensor ohne Standard), `level`, `reason`
(`weaker`, `weak`, `learning_rule`, `gone`, `waiting`, `dropouts`, `integration`, `low`,
`fault`, `connection_lost`, `offline`, `missing` oder die Bedingung einer Wert- oder eigenen Prüfung:
`above`, `below`, `on`, `off`, `equal`, `not_equal`, `older_than`,
`not_reported`), `value` (dBm, `lqi` bei Zigbee, Aussetzer der letzten Stunde, Batterie in
Prozent, die Zahl einer Wertprüfung oder das Alter eines Zeitpunkts in
Stunden) und `since`, dazu `cause`, wenn das Problem durch das erklärt ist,
woran das Gerät hängt, und `entity` bei einer Störungs-, Wert- oder eigenen
Prüfung; `adjusted: true`, wenn eine Einstellung gilt,
`urgent: true`, wenn es dringend ist, und `muted_until`, solange es stumm ist
(null, solange es ohne Ende stumm ist).
Es wird nicht in der Datenbank gespeichert. Ein neuer `value` allein
aktualisiert den Sensor höchstens einmal pro Stunde, jede andere Änderung
sofort. Das Attribut `new` ist bei einem
neuen Gerät `true`, bis es bestätigt ist, `muted_until` ist da, solange das
ganze Gerät stumm ist, null ohne Ende. Ein
Gerät, das nicht
mehr überwacht wird, verliert den Sensor; ein Sensor, den Sie deaktiviert
haben, bleibt deaktiviert.

«Schwach» ist absichtlich eine feste Grenze: Sie sagt, dass der Empfang dort
dünn ist, nicht, dass sich etwas verändert hat. Daraus wird nie ein Vorfall,
und es löst kein Ereignis aus.

## Entitäten

| Entität | Was sie ist |
|---|---|
| `sensor.dead_parrot_health` | Der höchste Zustand aller überwachten Geräte, mindestens `daily`, solange eine Integration nicht geladen ist. Die Attribute `critical`, `daily`, `info`, `ok`, `unknown` und `affected` (nur Probleme, die durch das erklärt sind, woran das Gerät hängt) zählen die Geräte; jedes Gerät zählt einmal. `muted` zählt die Geräte mit einem stummen Problem; eines, dessen Probleme alle stumm oder erklärt sind, zählt unter keiner Stufe, auch nicht unter `ok` oder `unknown`. `integrations` listet die Integrationen auf, die seit 15 Minuten nicht geladen sind (`domain`, `since`). `new` zählt die noch nicht bestätigten Geräte, `unset` die Störungssensoren ohne Standard. `own` listet die eigenen Prüfungen auf Sensoren ohne Gerät auf, jede gezählt wie ein Gerät (`check`, `name`, `entity_id`, `area` der Entität oder keiner, und die Attribute der Prüfung); es wird nicht in der Datenbank gespeichert. `updates` sagt, wie viele Updates offen sind: `count`, und `by_integration` mit `integration` und `count`, die höchste zuerst; gezählt werden aktivierte `update`-Entitäten, die `on` sind (eine übersprungene Version ist `off`), nicht die eines ausgelassenen Geräts. Es ist nur eine Information: Es ändert weder den Zustand noch einen Health-Sensor, sendet nichts und wird nicht in der Datenbank gespeichert ([Offene Updates](#offene-updates)). |
| `sensor.dead_parrot_incidents` | Anzahl offener Vorfälle, die nicht andauernd sind. Das Attribut `incidents` listet jeden offenen Vorfall auf, auch die andauernden (`id`, `kind`, `radio`, `since`, `ongoing`, `shared`, `devices` mit `device_id`, `name`, `area`, `entity`, `usual`, `current`, `kind`, `since`, `recovered`). `better` listet Geräte, die seit weniger als 14 Tagen deutlich besser verbunden sind als üblich (`device_id`, `name`, `area`, `entity`, `usual`, `current`, `since`), die grösste Verbesserung zuerst; sie zählen nie und lösen kein Ereignis aus. `normal` und `learning` zählen die Funkgeräte, die wie üblich sind und die noch lernen; `watched` zählt alle: `normal` + `learning` + die in `better` + die mit einem offenen Problem. Ein Zigbee-Gerät zählt in `learning` (und damit in `watched`), solange seine Regel gelernt wird ([Signal](#signal)). Die Listen werden nicht in der Datenbank gespeichert. |
| `event.dead_parrot_incident` | Ein Ereignis pro Schritt eines Vorfalls: `opened`, `grown`, `closed`, `accepted`. Der Vorfall hängt als Attribute daran. Für Automationen. |
| `button.dead_parrot_accept_all` | «Das ist jetzt normal» für alle offenen Vorfälle. |
| `select.<device>_when_offline` | Auf der Geräteseite jedes Geräts, das nicht ausgelassen ist, mit oder ohne Zustandssensor, unter *Konfiguration*: die Stufe von `offline`. Der Standard dieses Geräts (`default_critical`, `default_daily`, `default_info` oder `default_off`: die Stufe seiner Gruppe, nach einer Einstellung für die Gruppe oder für alle Geräte und nach der Gerätebibliothek), dann `critical`, `daily`, `info`, `off`. Das Attribut `after` ist die Wartezeit, die jetzt gilt, in Minuten, null, solange die Prüfung aus ist; `source` ist `library`, wenn die Bibliothek die Stufe oder die Wartezeit gibt, die der Standard zurückbringt, sonst `default`. Eine Stufe behält die für dieses Gerät gesetzte Wartezeit; der Standard nimmt Stufe und Wartezeit zurück. Nur Administratoren; siehe [Auf der Geräteseite](#auf-der-geräteseite). |
| `number.<device>_offline_after` | Auf denselben Geräten, unter *Konfiguration*: die Wartezeit von `offline`, die für dieses Gerät gilt, in Minuten, 1 bis 20160. Sie setzt `after` dieses Geräts. Nicht verfügbar, solange die Prüfung aus ist. Nur Administratoren. |
| `select.<device>_updates` | Auf der Geräteseite eines Geräts, das automatisch installiert werden könnte, unter *Konfiguration*: ein Gerät, an dem nichts hängt, einer bekannten Integration, ohne Schloss, Ventil, Thermostat, Warmwasserspeicher oder Garagentor, Tor oder Tür unter seinen Entitäten. Optionen: der Standard (`default_manual` oder `default_automatic`, nur der, der gilt: seine Gruppe, nach einer Einstellung für alle Geräte), `automatic`, `manual`. Alles beginnt mit `default_manual`. Das Attribut `wait` ist die Wartezeit, die gilt, in Tagen. Eine Auswahl ist `dead_parrot.set_check` mit `check: update`, diesem Gerät und `install`; der Standard nimmt `install` dieses Geräts zurück. Sie fehlt, solange das Gerät etwa ein Ventil hat, und kommt ohne es zurück; eine Einstellung bleibt gespeichert und wirkt derweil nicht. Eine Wartezeit für ein einzelnes Gerät setzt `set_check` mit `wait`. Nur Administratoren; siehe [Auf der Geräteseite](#auf-der-geräteseite). |
| `switch.<device>_muted` | Auf der Geräteseite jedes Geräts mit Zustandssensor, unter *Konfiguration*: ein, solange das ganze Gerät stumm ist, mit dem Attribut `until` (null ohne Ende). Ein schaltet es stumm, bis es ausgeschaltet wird; aus beendet die Stummschaltung des Geräts, nicht die seiner Prüfungen. Nur Administratoren. |
| `select.<device>_battery_type` | Auf der Geräteseite jedes Geräts mit der Prüfung `battery`, unter *Konfiguration*: der Batterietyp, den es braucht; unbekannt, solange nichts einen nennt. Optionen: die üblichen Typen, `Rechargeable`, jeder andere Typ, der im Haus gespeichert ist oder von einem Gerät oder der Bibliothek für ein Gerät im Haus genannt wird, und `not_entered`, das Typ und Anzahl zurücknimmt. Ein nicht eingetragener Typ hat das Attribut `source` (`sensor`, `same_model` oder `library`). Nur Administratoren; siehe [Batterietyp und Wechsel](#batterietyp-und-wechsel). |
| `number.<device>_battery_quantity` | Auf denselben Geräten: wie viele Batterien, 1 bis 100; unbekannt, solange nichts eine Anzahl nennt. Eine nicht eingetragene Anzahl kommt mit dem Typ und hat dieselbe `source`. Nur Administratoren. |
| `date.<device>_battery_replaced` | Auf denselben Geräten: der Tag des letzten Batteriewechsels. Ein Datum hier korrigiert den letzten Wechsel; innerhalb von 3 Tagen um eine offene Frage beantwortet es sie mit Ja. Das Attribut `source` ist `detected`, wenn Dead Parrot den Wechsel selbst eingetragen hat, sonst null. Nur Administratoren. |
| `button.<device>_battery_replaced_now` | Auf denselben Geräten: ein Batteriewechsel jetzt. Jeder Wechsel bleibt. Innerhalb von 3 Tagen um eine offene Frage beantwortet er sie mit Ja. Nur Administratoren. |
| `button.<device>_battery_change_yes` | Auf denselben Geräten: Ja auf die Frage, ob die Batterie gewechselt wurde; der Wechsel wird zum gefundenen Zeitpunkt eingetragen. Ohne offene Frage nicht verfügbar. Nur Administratoren; siehe [Erkannte Batteriewechsel](#erkannte-batteriewechsel). |
| `button.<device>_battery_change_no` | Auf denselben Geräten: Nein auf die offene Frage, nichts wird eingetragen. Ohne Frage nimmt er einen Wechsel, den Dead Parrot selbst eingetragen hat, 30 Tage lang zurück. Sonst nicht verfügbar. Nur Administratoren. |
| `select.dead_parrot_<group>_when_offline` | Auf der Seite jeder Gruppe, unter dem Gerät Dead Parrot, unter *Konfiguration*: die Stufe von `offline` für ihre Geräte. Der Standard der Gruppe (`default_…`: die Tabelle nach einer Einstellung für alle Geräte), dann `critical`, `daily`, `info`, `off`. Das Attribut `after` ist die Wartezeit, die für ihre Geräte gilt, in Minuten. Der Standard nimmt Stufe und Wartezeit der Gruppe zurück. Nur Administratoren; siehe [Gruppen](#gruppen). |
| `number.dead_parrot_<group>_offline_after` | Auf derselben Seite: die Wartezeit von `offline` für ihre Geräte, in Minuten, 1 bis 20160. Sie setzt `after` der Gruppe. Nur Administratoren. |
| `select.dead_parrot_<group>_updates` | Auf der Seite jeder Gruppe mit einem Gerät, das automatisch installiert werden könnte ([ADR-0013](../adr/0013-updates-one-after-the-other.md)), unter *Konfiguration*: `automatic` oder `manual` für ihre Geräte. Die erste Auswahl ist der Standard (`default_manual` oder `default_automatic`, nur der, der gilt). Alles beginnt mit `default_manual`. Eine Auswahl ist `dead_parrot.set_check` mit `check: update`, `group_id` und `install`; der Standard nimmt `install` und `wait` der Gruppe zurück. Sie kommt mit dem ersten solchen Gerät und geht mit dem letzten. Nur Administratoren; siehe [Auf der Geräteseite](#auf-der-geräteseite). |
| `number.dead_parrot_<group>_update_waiting_time` | Auf derselben Seite, mit demselben Select: die Wartezeit der Updates für ihre Geräte, in ganzen Tagen, 0 bis 60. Sie setzt `wait` der Gruppe. Nur Administratoren. |
| `sensor.dead_parrot_<group>_devices` | Auf derselben Seite, Diagnose: wie viele Geräte in der Gruppe sind. |

Ein Vorfall, der 14 Tage offen ist, bleibt in der Liste (`ongoing`), zählt aber
nicht mehr.

Die Entitäts-IDs sind in jeder Sprache von Home Assistant die englischen oben,
und die IDs des Zustandssensors und der Bedienelemente eines Geräts enden nach
dem Namen des Geräts auf `_health`, `_when_offline`, `_offline_after`, `_updates`, `_muted`,
`_battery_type`, `_battery_quantity`, `_battery_replaced`,
`_battery_replaced_now`, `_battery_change_yes` und `_battery_change_no`; die
angezeigten Namen sind übersetzt. `<group>` ist der Schlüssel einer Gruppe:
`pets`, `often_off`, `network`, `locks`, `solar`, `bluetooth`, `matter`,
`zwave`, `zigbee`, `wifi` oder `other`.

## Aktionen

| Aktion | Was sie tut |
|---|---|
| `dead_parrot.accept` | Administratoren: «Das ist jetzt normal» für einen Vorfall (`incident_id`) oder ein Gerät (`device_id`). Eine Automation hat keinen Benutzer und darf sie aufrufen. |
| `dead_parrot.confirm` | Administratoren: «Dieses Gerät kenne ich»: ein neues Gerät (`device_id`) oder ohne Gerät alle neuen. Eine Automation hat keinen Benutzer und darf sie aufrufen. |
| `dead_parrot.get_devices` | Gibt jedes überwachte Gerät zurück, mit `device_id`, `name`, `area`, `health` (der Zustand seines Zustandssensors, `null` für unbekannt), `new`, `muted` (`true`, solange das ganze Gerät stumm ist), `muted_until` (null, wenn es nicht oder ohne Ende stumm ist) und `checks` wie auf dem Zustandssensor. Ein Gerät mit Signalsensor hat dazu `signal`: `radio`, `entity`, `usual`, `spread`, `current`, `unit` (`dBm`, oder `lqi` bei Zigbee) und `status` (`normal`, `better`, `weaker`, `gone`, `learning`, so wie der Sensor der Vorfälle es zählt). |
| `dead_parrot.set_check` | Administratoren: eine Prüfung (`check`) für einen Störungs- oder Wertsensor (`entity_id`), ein Gerät (`device_id`), eine Gruppe (`group_id`, die ID ihres Untereintrags oder ihr Schlüssel; nur `offline` und `update`) oder alle ändern, mit `level`, `after`, `limits`, `count`, `urgent`, und für `update` `install` und `wait`. Ersetzt nur die angegebenen Felder. |
| `dead_parrot.reset_check` | Administratoren: die Einstellung einer Prüfung für einen Störungs- oder Wertsensor, ein Gerät, eine Gruppe (`group_id`) oder alle entfernen. Mit `fields` (`level`, `after`, `install`, `wait`; eines oder mehrere) gehen nur diese auf den Standard zurück, der Rest der Einstellung bleibt. |
| `dead_parrot.mute` | Administratoren: ein Gerät (`device_id`, eines oder eine Liste) oder eine seiner Prüfungen (`check`, dieselbe auf jedem Gerät der Liste) bis `until` stummschalten, ein Datum oder ein Zeitpunkt, ohne `until` bis zum Beenden; eine eigene Prüfung ohne Gerät nur mit ihrem `check`. Alles oder nichts: ein unbekanntes Gerät oder eines ohne die Prüfung lehnt die ganze Liste ab, und die Meldung nennt es. |
| `dead_parrot.unmute` | Administratoren: eine Stummschaltung früher beenden, eines Geräts oder einer Liste; ohne `check` jede des Geräts. |
| `dead_parrot.get_settings` | Administratoren: gibt jede Einstellung mit dem eingebauten Standard zurück, den sie ersetzt (für `offline` eines Geräts die Werte der Bibliothek über denen seiner Gruppe, dann mit `source: library`; eine Einstellung einer Gruppe mit `group_id`, ihrem Schlüssel `group` und `name`), jede Stummschaltung (`until` null ohne Ende), die eigenen Prüfungen (`own`, wenn es eine gibt) und unter `defaults` die eingebauten Standards für alle Geräte von `offline` (die Zeile «alles andere»), `dropouts`, `battery`, `signal` und die Wartezeit eines Störungssensors ohne Standard. Die Störungs- und die Wertetabelle stehen nicht in `defaults`, sondern oben. |
| `dead_parrot.test_message` | Administratoren: sendet eine klar markierte Testmeldung an jedes Meldungsziel; mit `urgent: true` als dringende, solange `urgent_breaks_through` eingeschaltet ist. Die Antwort nennt unter `failed` die Ziele, bei denen es nicht ging. |
| `dead_parrot.set_own_check` | Administratoren: eine eigene Prüfung anlegen (`name`, `entity_id`, `condition`, `value`, `level`, `after` oder `steps`, `urgent`) oder mit `check` eine ändern. Die Antwort nennt ihr `check`. |
| `dead_parrot.remove_own_check` | Administratoren: eine eigene Prüfung (`check`) samt ihren Stummschaltungen entfernen. |
| `dead_parrot.set_battery` | Administratoren: die Batterie eines Geräts (`device_id`) setzen, mit `type` (`2x AAA` setzt auch die Anzahl), `quantity`, `note` und `replaced` (ein oder mehrere Zeitpunkte mit Zeitzone, keiner in der Zukunft; ersetzt alle gespeicherten Wechsel; fehlt ein Wechsel, den Dead Parrot selbst eingetragen hat, ist er zurückgenommen). Ersetzt nur die angegebenen Felder; null oder ein leerer Text nimmt eines zurück. |
| `dead_parrot.get_batteries` | Administratoren: liefert jedes Gerät mit Batterie, Prüfung ein oder aus, mit `device_id`, `name`, `area`, `level` (Stand in Prozent, null bei einem binären Sensor oder ausgeschalteter Prüfung), `type`, `quantity`, `source` (null, wenn eingetragen), `note`, `replaced` (jeder Wechsel, der älteste zuerst) und `question` (die offene Frage zu einem erkannten Wechsel mit `moment`, `sure` und `asked`, sonst null). Einmal für alle Geräte: `yes_in_a_row` (Ja auf `sure`-Fragen hintereinander) und `yes_needed` (5: ab dann wird ein `sure`-Wechsel ohne Frage eingetragen). |
| `dead_parrot.get_updates` | Administratoren: liefert jedes offene Update (eine `update`-Entität mit Zustand `on`; eine übersprungene Version und ein ausgenommenes Gerät fehlen) als `updates`, je mit `entity_id`, `device_id` (null ohne beobachtetes Gerät), `name`, `area`, `installed_version`, `latest_version`, `first_seen`, `mode` (`manual`, bis es die Einstellungen gibt) und `why` (warum es nicht automatisch sein kann: `integration`, `hangs_on_it`, `kind`, `cannot_install`, `updates_itself`, `beta` oder `not_newer`; null, wenn es könnte). Nur mit Antwort. |
| `dead_parrot.take_update` | Administratoren, nur mit Antwort: gibt das nächste fällige Update heraus, eines nach dem anderen, und speichert es als laufend, bevor es antwortet: `entity_id` (die `update`-Entität), `device_id`, `name`, `installed_version`, `latest_version` und `reason` null. **Wer es übernimmt, muss es installieren**, etwa mit `update.install`; Dead Parrot ruft keine Aktion von `update` auf. Ohne eines ist `entity_id` null und `reason` sagt warum: `nothing_due`, `running` (eine Installation läuft, auch eine von Hand gestartete), `stopped` (ein Fehler hält alle anderen auf) oder `starting` (die ersten zehn Minuten nach dem Start von Home Assistant). |
| `dead_parrot.answer_battery_change` | Administratoren: die offene Frage zu einem Batteriewechsel eines Geräts (`device_id`) mit `changed` beantworten (`true` trägt den Wechsel zum gefundenen Zeitpunkt ein, `false` trägt nichts ein), wie *Batteriewechsel: ja* und *nein* und das Telefon. Ohne offene Frage abgelehnt; anders als *Batteriewechsel: nein* nimmt sie nie einen ohne Frage eingetragenen Wechsel zurück. |
| `dead_parrot.set_page` | Administratoren: die Option `plain` der Seite ändern (`true` oder `false`); alle anderen Optionen bleiben. Die Integration wird nicht neu geladen: die Seite und die Seitenleiste zeigen die Änderung sofort. |
| `dead_parrot.set_messages` | Administratoren: die Optionen des Abschnitts *Meldungen* ändern, mit `targets` (eine Liste; leer heisst keine Meldungen), `summary_time`, `urgent_breaks_through`, `say_when_over` und `language` (`auto`, `de`, `en`), jedes davon nach Wahl. Nur die angegebenen Felder ändern sich; alle anderen Optionen bleiben. Eine Änderung lädt die Integration neu wie das Speichern der Optionen, dieselben Werte nicht. Abgelehnt ohne Feld und für ein Ziel, das weder eine notify-Aktion oder -Entität noch schon gewählt ist. |
| `dead_parrot.set_watching` | Administratoren: ändern, was überwacht wird, mit `leave_out` (eine Liste von Geräte-IDs, jedes ein Gerät, das Dead Parrot überwacht), `check_again` (eine Liste von Geräte-IDs; jeder Eintrag der Optionen, der zum Gerät gehört, wird entfernt) und `radios` (die ganze Liste der Funkarten, die eingeschaltet bleiben: `wifi`, `bluetooth`, `zwave`, `zigbee`), jedes davon nach Wahl. Es schreibt `excluded_devices` und `radios_off`; alle anderen Optionen bleiben. Eine Änderung lädt die Integration neu wie das Speichern der Optionen, dieselben Werte nicht. Abgelehnt, und nichts geschrieben: ohne Feld, für ein Gerät in `leave_out`, das nicht überwacht wird, und für leere `radios`. |
| `dead_parrot.set_setup` | Administratoren: nur für eine neue Installation, die noch nicht eingerichtet ist: mit `step` (1 bis 5) den Schritt speichern, an dem sie ist, oder mit `done: true` die Einrichtung beenden; genau eines. Bis dahin wird keine Meldung gesendet; am Ende schaut Dead Parrot sofort nach, ein dann offenes Problem wird also dann gemeldet. Das Speichern der Optionen (das Zahnrad) beendet sie auch. Eine Installation, die es schon vorher gab, ist eingerichtet: beide tun nichts. Die Integration wird nicht neu geladen. |
| `dead_parrot.set_group` | Administratoren: eine eigene Gruppe mit `name` und `devices` (eine Liste) anlegen, oder eine mit `group_id` ändern: dann ändern sich nur die angegebenen Felder. Die Antwort hat ihre `group_id`. Ein hier gewähltes Gerät verlässt die eigene Gruppe, in der es war; zwei Registereinträge eines Geräts zählen einmal. Nach den Regeln des Formulars: abgelehnt für einen leeren Namen, den Namen einer anderen Gruppe, ein unbekanntes Gerät, eine unbekannte Gruppe und eine automatische Gruppe. Stufe und Wartezeit: `set_check` mit `group_id`. Nichts davon lädt die Integration neu. |
| `dead_parrot.remove_group` | Administratoren: eine eigene Gruppe (`group_id`) löschen, wie Home Assistant es tut: ihre Geräte sind wieder in ihrer automatischen Gruppe, ihre Einstellungen sind gelöscht. Abgelehnt für eine unbekannte oder automatische Gruppe. |

Eine falsche Kombination (eine unbekannte Prüfung, `after` für `battery`, ein
Zeitpunkt in der Vergangenheit, ein Sensor einer anderen Prüfung) wird mit
einer Meldung abgelehnt, die sagt, was falsch ist.

## Optionen

Einstellungen → Geräte & Dienste → Dead Parrot → **Konfigurieren**. Beim
Speichern wird die Integration neu geladen; offene Vorfälle bleiben.

| Option | Bedeutung | Standard |
|---|---|---|
| `radios` | Funkarten, deren Signal verglichen wird: WLAN, Bluetooth, Z-Wave, Zigbee (nur gelernt und gezeigt, siehe [Signal](#signal)). Mindestens eine. Ein Gerät einer ausgeschalteten Funkart behält Zustand, `offline`, `battery` und Meldungen; nur sein Signal wird nicht verglichen. Gespeichert wird `radios_off`, die ausgeschalteten Funkarten, damit eine Funkart, die eine spätere Version dazubringt, eingeschaltet ist. | alle |
| `excluded_devices` | Geräte, die bei allen Prüfungen ausgelassen werden. Jeder Registry-Eintrag eines Geräts lässt das ganze Gerät aus. | keine |
| `gone_after` | Minuten, die ein Signalsensor nicht verfügbar sein muss, bis das Gerät in einem Vorfall als weg gilt (1 bis 1440). Sein Zustand wartet die Wartezeit seiner Art ab, ausser der Vorfall ist gemeinsam. | 5 |
| `shared_min_devices` | Ab dieser Zahl von Geräten einer Funkart, die innert 24 Stunden schlecht werden, entsteht ein gemeinsamer Vorfall (2 bis 50). | 5 |
| `targets` | Abschnitt *Meldungen*: wohin Meldungen gehen, beliebig viele `notify`-Aktionen (etwa `notify.mobile_app_<telefon>`) und notify-Entitäten. | keine: keine Meldungen |
| `summary_time` | Abschnitt *Meldungen*: Zeit der täglichen Zusammenfassung. | 08:00 |
| `urgent_breaks_through` | Abschnitt *Meldungen*: Prüfungen mit `urgent` durchbrechen ein stummes Telefon. | ein |
| `say_when_over` | Abschnitt *Meldungen*: eine kritische Meldung durch eine ersetzen, die sagt, dass es vorbei ist und wie lange es dauerte. Aus: sie wird nur entfernt. | ein |
| `language` | Abschnitt *Meldungen*: Sprache der Meldungen, `auto` (die von Home Assistant), `de` oder `en`. | `auto` |
| `plain` | Die Seite: keine Ausdrücke mit Anspielung auf den Papagei, und schlichte Symbole in der Seitenleiste. Nicht im Formular der Optionen, aber es bleibt beim Speichern erhalten: ändern Sie es mit `dead_parrot.set_page`. Meldungen, Entitäten und die Karte sind in beiden Fällen schlicht. | aus |
| `viewers` | Die Seite: die Benutzer, die keine Administratoren sind und die Seite lesen dürfen, einzeln eingeschaltet. Administratoren sehen sie immer. Siehe [Wer die Seite sieht](#wer-die-seite-sieht). Nicht im Formular der Optionen, aber es bleibt beim Speichern erhalten; eine Änderung lädt die Integration nicht neu. | niemand: nur Administratoren |
| `show_in_sidebar` | Die Seite: `false` nimmt ihren Eintrag aus der Seitenleiste aller; ihre Adresse geht weiter. Nur gespeichert, wenn aus. Nicht im Formular der Optionen, aber es bleibt beim Speichern erhalten; eine Änderung lädt die Integration nicht neu. | an |
| `setup_step` | Keine Option: eine neue Installation speichert den Schritt (1 bis 5) ihrer Einrichtung in den Daten des Eintrags, nicht in den Optionen, bis die Einrichtung zu Ende ist. Ohne ihn ist die Installation eingerichtet und sendet Meldungen. Ändern Sie ihn mit `dead_parrot.set_setup`; das Speichern der Optionen entfernt ihn. Nicht im Formular. | keiner |

## Meldungen

Dead Parrot kann Meldungen auf Ihr Telefon senden. Das ist aus, bis Sie ein
Ziel wählen: Einstellungen → Geräte & Dienste → Dead Parrot →
**Konfigurieren**, Abschnitt **Meldungen**, **Ziele**. Die Aktion der
Companion-App `notify.mobile_app_<telefon>` erhält alles, was unten steht;
jede andere `notify`-Aktion oder notify-Entität nur Titel und Text. Probieren
Sie es danach mit `dead_parrot.test_message` aus.

Was wann kommt:

- **Sofort**, bei einem `critical`-Problem, das nicht stummgeschaltet ist und
  nicht durch das erklärt wird, woran das Gerät hängt: das Gerät, sein Bereich,
  was nicht stimmt und seit wann, etwa *Front Door Lock* / *Seit 15 Minuten
  nicht erreichbar.* Bei schwacher Batterie stehen, soweit bekannt, der Typ und
  der letzte Wechsel dabei. Probleme, die innert 30 Sekunden auftreten, sind eine
  Meldung; bei mehr als 5 Geräten nennt sie die ersten 5 nach Namen und die
  Zahl der übrigen. Ein Access Point sagt, wie viele Geräte an ihm hängen:
  *Fällt oft kurz aus: 7-mal in der letzten Stunde. 12 Geräte sind betroffen.*
  Jedes Problem kommt einmal.
- **Wenn es vorbei ist**, wird dieselbe Mitteilung ersetzt durch *Wieder in
  Ordnung: Front Door Lock* / *War 2 Stunden nicht erreichbar.* (Option
  `say_when_over`). Ein Problem, das Sie stummschalten oder ausschalten oder
  dessen Gerät Sie löschen, wird nur vom Telefon entfernt.
- **Einmal am Tag** um `summary_time`, nur wenn ein `daily`- oder
  `critical`-Problem da ist, das noch keine Zusammenfassung genannt hat: zuerst
  die neuen, dann wie viele bekannte noch offen sind, und die Integrationen,
  die nicht geladen sind. Fünf oder mehr Geräte mit demselben Problem in einer
  Integration sind eine Zeile. Dieselbe kaputte Lampe steht in einer
  Zusammenfassung, nicht in jeder. Lief Home Assistant zu dieser Zeit nicht,
  kommt die Zusammenfassung nach dem Start, bis 4 Stunden nach `summary_time`;
  sonst am nächsten Tag. Ein Batteriewechsel, den Dead Parrot selbst
  eingetragen hat, ist eine Zeile der nächsten Zusammenfassung, die ohnehin
  kommt: *Garden sensor: Batteriewechsel am 3. November ohne Rückfrage
  eingetragen*. Er löst nie eine Zusammenfassung aus.
- **Eine Frage zu einem Batteriewechsel**
  ([Erkannte Batteriewechsel](#erkannte-batteriewechsel)) kommt zur Zeit der
  Zusammenfassung als eigene Mitteilung, nie als kritische: *Garden sensor* /
  *Batterie am 3. November gewechselt? Sie stieg von 12 auf 100 %.* In der
  Companion-App hat sie die Knöpfe **Ja** und **Nein**; jedes andere Ziel
  erhält den Text und *Antwort auf der Geräteseite.* Höchstens drei Fragen am
  Tag, jede für sich; vier oder mehr an einem Tag sind eine Mitteilung ohne
  Knöpfe, die sagt, wie viele es sind, und die ersten drei Geräte nennt. Jedes
  Telefon, das ein Ziel ist, darf antworten; die erste Antwort zählt. Eine
  Antwort, auf dem Telefon oder auf der Geräteseite, nimmt die Mitteilung von
  jedem Telefon, ebenso eine Frage, die sich nach 14 Tagen schliesst. Eine
  Frage kommt einmal, auch über einen Neustart.
- **Nie** bei `info`, stummgeschalteten Problemen und Geräten, die durch eine
  Ursache erklärt sind, und nichts in den ersten zehn Minuten nach dem Start
  von Home Assistant. Ein Neustart sendet nichts doppelt. Wählen Sie zum
  ersten Mal ein Ziel, werden die offenen kritischen Probleme einmal gesendet.

**Ein stummes Telefon.** Eine kritische Meldung kommt sofort, aber ein
stummes Telefon bleibt still, ausser die Prüfung ist `urgent`: standardmässig
Rauch, Gas, Kohlenmonoxid, Überhitzung und Überlast. Ändern Sie das pro
Sensor, Gerät oder für alle mit `dead_parrot.set_check` und `urgent`, oder
schalten Sie es mit `urgent_breaks_through` für alle aus. Auf Android haben
kritische Meldungen einen eigenen Benachrichtigungskanal
*dead_parrot_critical*, die Zusammenfassung *dead_parrot_summary* und
dringende *alarm_stream*: Ton und Wichtigkeit stellen Sie für jeden auf dem
Telefon ein. Auf iOS ist eine dringende Meldung ein kritischer Hinweis.

Ein Ziel, bei dem es nicht geht, hält die anderen nicht auf: Eine kritische
Meldung wird 30 Minuten lang jede Minute wieder versucht, eine
Zusammenfassung oder eine Frage eine Stunde lang, danach steht es im Log. Ein Ziel, das es
nicht mehr gibt, erscheint unter Einstellungen → Reparaturen.

Die Texte sind deutsch, wenn Home Assistant auf Deutsch eingestellt ist, sonst
englisch; mit `de` oder `en` unter `language` kommen sie in dieser Sprache,
wie auch immer Home Assistant eingestellt ist, die Testmeldung eingeschlossen.
Wer eigene Meldungen bauen will: das Ereignis
`event.dead_parrot_incident` und die Zustandssensoren bleiben, wie sie sind.

## Was tun bei einem Vorfall

1. Schauen Sie sich die Geräte im Vorfall an. Mehrere Geräte gleichzeitig
   deuten meist auf eine gemeinsame Ursache, etwa einen Access Point oder
   einen Bluetooth-Empfänger.
2. **Beheben**: das Gerät verschieben, den Access Point neu starten. Der
   Vorfall schliesst sich von selbst, wenn das Signal eine Stunde lang wieder
   nahe beim Üblichen ist (`closed`).
3. **Akzeptieren**, wenn der neue Wert jetzt so ist, zum Beispiel nach dem
   Verschieben eines Sensors: **Alle akzeptieren** drücken oder
   `dead_parrot.accept` aufrufen. Das Gerät lernt seinen Wert dann
   7 Tage lang neu (`accepted`).

## Die Seite in der Seitenleiste

Administratoren haben in der Seitenleiste eine Seite von Dead Parrot mit drei
Reitern. Andere Benutzer sehen sie nur, wenn sie eingeschaltet sind ([wer die
Seite sieht](#wer-die-seite-sieht)), und sie ruft nur Aktionen von
`dead_parrot` auf.

![Der Reiter Heute der Seite, mit dem, was jetzt und bald Sie braucht](../images/page.png)

- **Heute** sagt in einem Satz, wie es im Haus steht, dann was Sie jetzt und
  bald braucht und was gut zu wissen ist. Eine Integration, die nicht läuft, ist
  ein Eintrag mit den Geräten, die an ihr hängen, mit dem Grund, den Home
  Assistant nennt: von der ersten Minute an unter *Gut zu wissen*, nach 15
  Minuten unter *Bald*. Aussetzer von Netzwerkgeräten, die
  vorbei sind, stehen weiter unter *Gut zu wissen*, auch mit ihren Balken.
  Geräte, die seit einem Neustart von Home Assistant nicht
  zurück sind, sind ein Eintrag mit der Zeit, zu der Home Assistant gestartet
  ist; er verschwindet, wenn sie zurück sind.
- **Haus** zeigt jedes Stockwerk und jeden Raum mit einem Quadrat pro Gerät. Am
  Ende steht, welche Geräte nicht geprüft werden und warum: Sie haben die
  Prüfung abgeschaltet, das Gerät ist in den Optionen ausgelassen, es ist oft
  ausgeschaltet, oder es ist kein Gerät zum Überwachen, etwa ein Telefon.
- **Einrichten** hat fünf Bereiche: *Geräte*, *Gruppen*, *Batterietypen*,
  *Meldungen* und *Stumm*, jeder mit einer Zeile, was eingestellt ist. Was Sie
  dort schalten oder wählen, gilt sofort und sagt *Gespeichert* unter seinem
  Kasten oder in seiner Zeile; ein Formular hat *Speichern*. *Alle anderen
  Optionen* führt zur Seite der Integration.
  - *Geräte* sagt, wie viele Geräte geprüft werden, führt die ausgelassenen mit
    *Wieder prüfen* auf und hat einen Schalter für jede Funkart (Zigbee, WLAN,
    Bluetooth, Z-Wave), deren Empfang verglichen wird
    (`dead_parrot.set_watching`). *Gerät auslassen* ist ein eigenes Formular:
    vor *Speichern* wird nichts gesendet.
  - *Batterietypen* führt jedes Gerät mit Batterie und den Typ, den es braucht,
    auf, zuerst *Es fehlt*. Wählen Sie einen Typ aus der Liste
    (`dead_parrot.set_battery`); *Nicht eingetragen* nimmt einen von Hand
    eingetragenen Typ zurück.
  - *Meldungen* hat unter *Senden an* einen Schalter für jedes Ziel. Ohne ein
    Ziel, das an ist, kommt keine Meldung, und die Seite sagt es.

*Einrichten* hat zwei Ansichten derselben Einstellungen, oben gewählt:
*Übersicht* und *Schritt für Schritt*. Was in der einen eingestellt wird, gilt in
der anderen. *Schritt für Schritt* hat fünf Schritte mit je einer Frage: *Geräte*
(soll Dead Parrot etwas nicht prüfen?), *Gruppen* (was ist dringend, was hat
Zeit?), *Batterien* (welche Batterien fehlen? mit *Auslassen*), *Meldungen* (wer
bekommt sie, und wann?) und *Diese Seite* (wer soll sie sehen?), danach eine
Zusammenfassung unter `…/setup/start-1` bis `…/setup/start-6`. Die Zeilen sind
die der Bereiche: Ein Schalter in einem Schritt tut, was er in seinem Bereich
tut, und jeder Schritt wird gleich gespeichert. Wer aufhört, kommt zum selben
Schritt zurück. Die Zusammenfassung sagt, wohin Meldungen gehen, hat eine Zeile
pro Einstellung mit *Ändern* (*Nachholen* für Batterietypen, die noch fehlen) und
einen Knopf *Zu Heute*. Eine neue Installation beginnt mit dem ersten Start, der
*Schritt für Schritt* oder *Selber einrichten* anbietet; eine fertige öffnet die
Übersicht, und die Schritte nochmals durchzugehen ändert von selbst nichts.

Eine neue Installation ist erst eingerichtet, wenn ihre fünf Schritte zu Ende
sind: bis dahin sendet Dead Parrot keine Meldung, und am Ende schaut es sofort
nach, ein dann offenes Problem wird also dann gemeldet
(`dead_parrot.set_setup`). Auch das Speichern der Optionen (das Zahnrad) beendet
die Einrichtung, und eine Installation, die es schon vorher gab, ist
eingerichtet. Die Funkarten und die ausgelassenen Geräte lassen sich auch auf
der Seite ändern (`dead_parrot.set_watching`); das Zahnrad behält sie ebenfalls.

Das Feld *Diese Seite* hat der Reihe nach den Schalter *In der Seitenleiste
zeigen*, die Zeile *Wer die Seite sieht* (die Namen der eingeschalteten Personen
oder *nur Administratoren*), *Alle anderen Optionen* und den Schalter für den
Humor. Jedes gilt sofort und sagt *Gespeichert*. Verschieben Sie die Seite mit
«Seitenleiste bearbeiten» in Home Assistant. Die Zahl im Eintrag und das Symbol
stehen im Abschnitt
[Der Eintrag in der Seitenleiste](#der-eintrag-in-der-seitenleiste).

### Wer die Seite sieht

Wer die Seite sieht, wird pro Person gewählt, aus den Benutzern von Home
Assistant. **Administratoren sehen sie immer; am Anfang nur sie.** Wer
eingeschaltet ist (Option `viewers`), darf nur lesen: *Heute* und *Haus*, ohne
*Einrichten*, ohne Knöpfe, die etwas ändern, ohne Links auf Seiten von Home
Assistant und ohne die Gründe, die eine Integration nennt, wenn sie nicht läuft
(sie können eine Adresse oder ein Konto enthalten). Wer ausgeschaltet ist, sieht
*Diese Seite ist für dich nicht freigegeben.* Die Schalter sind auf der Seite
selbst, unter *Einrichten → Diese Seite → Wer die Seite sieht*: eine Zeile pro
Person mit einem runden Buchstaben und dem Namen (unter dem Namen eines
Administrators steht *Administrator*, er hat das Wort *immer* und keinen
Schalter), gespeichert sofort; bei jemandem, dessen Seitenleiste noch nicht
erreicht wurde, steht, dass der Eintrag verschwindet, wenn die Person Home
Assistant das nächste Mal öffnet. Das Zahnrad behält sie beim Speichern, und
eine Änderung lädt Dead Parrot nicht neu.

- **Das Schloss ist auf dem Server.** Alle anderen bekommen nichts von der
  Seite, und wer ausgeschaltet wird, während die Seite offen ist, bekommt sofort
  nichts mehr.
- **Der Eintrag.** Solange niemand ausser Administratoren eingeschaltet ist,
  ändert sich nichts. Ist jemand anderes eingeschaltet, wird der Eintrag aus der
  Seitenleiste aller genommen, die die Seite nicht sehen dürfen, einmal: wer ihn
  mit «Seitenleiste bearbeiten» zurückholt, behält ihn, die Reihenfolge und
  andere ausgeblendete Seiten bleiben, und ein Eintrag, den der Benutzer vorher
  selbst ausgeblendet hat, kommt nie zurück. Ist niemand mehr eingeschaltet, oder
  wird Dead Parrot deaktiviert oder gelöscht, kommt das Ausgeblendete zurück.
  Dazu dient die Liste, die «Seitenleiste bearbeiten» führt; sie ist keine
  öffentliche Schnittstelle von Home Assistant, und das Schloss hängt nicht von
  ihr ab. Wer Home Assistant seither nicht geöffnet hat, bekommt den Eintrag beim
  nächsten Mal ausgeblendet, und die Seite, auf der ein Benutzer startet, bleibt
  sichtbar.
- Die Option `show_in_sidebar` aus nimmt den Eintrag aus jeder Seitenleiste; die
  Adresse `/dead_parrot` geht weiter für alle, die die Seite sehen dürfen.
- Das gilt nur für die Seite: Entitäten, das Ereignis, die Zustandssensoren,
  `dead_parrot.get_devices` und die Karte folgen den Rechten von Home Assistant.
  **Das ist jetzt normal** auf der Karte (`dead_parrot.accept`) und
  `dead_parrot.confirm` sind für Administratoren; Automationen dürfen beide
  aufrufen.

### Eigene Gruppen auf der Seite

*Einrichten → Gruppen* hat drei Ebenen. Die Liste führt nur weiter: eine Zeile
pro Gruppe (Name, darunter Stufe, Wartezeit und Zahl der Geräte), als Ganzes
drückbar. Gruppen, die nicht geprüft werden, stehen am Ende unter *Nicht
geprüft*, blass. Zuletzt, leise, **Eigene Gruppe hinzufügen**; solange es keine
gibt, sagt ein Satz, wofür sie da ist.

Jede Gruppe hat eine eigene Seite (`/dead_parrot/setup/group/<id>`). Jede
Einstellung ist eine Zeile, die sofort wirkt und unter dem Kasten *Gespeichert*
sagt, oder warum sie abgelehnt wurde: *Wenn offline* (eine automatische Gruppe
hat die Option *Standard: …*) und *Wartezeit* (nicht gezeigt, wenn die Gruppe
nicht geprüft wird). Darunter nennt der Kasten *Geräte* die Geräte der Gruppe
mit ihrem Raum, höchstens 20, dann *und N weitere*. Eine Gruppe, die es nicht
mehr gibt, führt zurück zur Liste.

Eine eigene Gruppe hat zuerst *Name und Geräte* und zuletzt **Gruppe löschen**.
Das Formular auf einer eigenen Seite (`…/setup/newgroup`,
`…/setup/editgroup/<id>`) hat einen Namen, ein Suchfeld und
eine Liste von Geräten, jedes mit seinem Raum und der Gruppe, in der es jetzt
ist. Die Suche schaut in Name und Raum und ignoriert Gross- und Kleinschreibung;
was Sie gewählt haben, bleibt gewählt, während Sie suchen, und die Zahl der
gewählten wird angezeigt. Ein Gerät, das in einer anderen eigenen Gruppe ist,
sagt *zieht um von* dieser Gruppe. **Speichern** legt die Gruppe an oder ändert
sie und führt zurück: eine neue zur Liste, deren Zeile *Gespeichert* sagt, eine
bestehende zu ihrer Seite. **Abbrechen** und der Pfeil vergessen, was Sie
getippt haben.

![Einrichten, Gruppen: eine eigene Gruppe mit der Frage vor dem Löschen](../images/page-groups.png)

Löschen lässt sich nicht rückgängig machen und **Gruppe löschen** fragt darum
vorher, an der Stelle des Knopfs: Ihre Geräte gehen
zurück in ihre automatischen Gruppen, und was dafür eingestellt ist, ist weg.
*Behalten* und Escape senden nichts. Ein Fehler, etwa ein Name, den eine andere
Gruppe hat, steht unter dem Feld, um das es geht, und was Sie in die anderen
Felder getippt haben, bleibt. Das Formular ruft `dead_parrot.set_group` auf, der
Löschen-Knopf `dead_parrot.remove_group`.

## Der Eintrag in der Seitenleiste

Der Eintrag der Seite in der Seitenleiste sagt, ob etwas Sie braucht, ohne dass
Sie die Seite öffnen. Die Zahl ist die der Geräte auf der Seite, die Sie
jetzt oder bald brauchen und nicht stummgeschaltet sind, jedes einmal. Eine
Integration, die nicht läuft, zählt 1, nicht ihre Geräte. Vier Sensoren eines
Modells mit derselben schwachen Batterie sind ein Eintrag, zählen aber 4.

| Zustand | Name | Symbol |
|---|---|---|
| Etwas braucht Sie jetzt | Ex-Papagei (6) | der Papagei hängt |
| Etwas für bald, nichts jetzt | Nur betäubt (5) | der Papagei sitzt |
| Nichts braucht Sie | Dead Parrot | der Papagei fliegt |
| Nicht bekannt | Dead Parrot (?), oder die Zahl, wenn es etwas anzuschauen gibt | der Vogel von Home Assistant |

Der Name richtet sich nach der Sprache von Home Assistant, nicht nach der des
einzelnen Benutzers. Er bleibt «Dead Parrot (6)», wenn Sie den Schalter «Ich verstehe
keinen Humor» eingeschaltet haben, und bei einem Alarm: jede kritische Störung
oder ein Feuchtigkeitssensor unter *Jetzt* oder *Bald*, der nicht
stummgeschaltet ist.

*Nicht bekannt* sieht nie wie *in Ordnung* aus: in den ruhigen zehn Minuten nach
einem Start, solange nichts beurteilt werden kann, und wenn Dead Parrot länger
als zehn Sekunden nicht läuft. Ein Problem, das Sie jetzt braucht, zeigt sich
sofort, auch gleich nach einem Start. Ein Neuladen von Dead Parrot ändert
nichts.

Der Eintrag ändert sich höchstens einmal in zehn Sekunden: Bei jeder Änderung
baut Home Assistant eine offene Seite neu auf, die dort weitermacht, wo Sie
waren. Ein Name oder Symbol, das Sie dem Eintrag in Home Assistant gegeben
haben, gewinnt: Mit einem eigenen Namen steht keine Zahl da, mit einem eigenen
Symbol kein Zustand. Den Eintrag hat nur, wer [die Seite
sieht](#wer-die-seite-sieht).

### Ausdrücke des Papageis

Die Seite darf kurze Ausdrücke mit Anspielung auf den Papagei zeigen. Sie stehen
**zusätzlich** zur schlichten Aussage, was, wo, wie viele und seit wann; sie
ersetzen sie nie.

| Was | Ausdruck |
|---|---|
| `offline`, kritisch | Ex-Papagei |
| `dropouts` | Nur betäubt |
| `signal` | Sehnt sich nach den Fjorden |
| Batterie schwach | Müde vom Krächzen |
| ein stummgeschaltetes Problem | Ruht sich nur aus |
| Wert- oder eigene Prüfung mit `older_than` oder `not_reported` | An die Stange genagelt |
| alles in Ordnung | Prächtiges Gefieder |

Alles andere hat keinen, vor allem keine Störung (Rauch, Wasser, Gas). Sind alle
Geräte unter *Jetzt* `offline`, heisst der Satz oben «2 Ex-Papageien». Meldungen
an das Telefon, Entitäten, Diagnose und die Karte sind immer schlicht.

Der Schalter **Ich verstehe keinen Humor** (Option `plain`, Aktion
`dead_parrot.set_page`) schaltet die Ausdrücke aus, und die Seitenleiste zeigt
statt des Papageis `mdi:check-circle` (in Ordnung), `mdi:alert-circle` (bald),
`mdi:close-circle` (jetzt) und `mdi:help-circle` (nicht bekannt); die Zahl bleibt.
Er ist am Anfang aus, auch nach einem Update.

## Dashboard

Die Integration bringt eine eigene Karte mit, **Dead Parrot**. Sie steht
in der Kartenauswahl; eine Ressource muss man nicht eintragen.

```yaml
type: custom:dead-parrot-card
```

| Schlüssel | Bedeutung | Standard |
|---|---|---|
| `entity` | Der Sensor der Vorfälle. | der von Dead Parrot, auch wenn umbenannt (`sensor.dead_parrot_incidents`) |
| `expanded` | Geöffnet starten. | `false` |

Geschlossen ist die Karte eine Zeile: «Funk wie üblich» mit der Zahl der
Geräte, die wie üblich sind und die noch lernen, oder was nicht stimmt und bei
wie vielen Geräten. Rot heisst, ein Gerät ist weg, orange, eines ist
schlechter. Die Karte lässt sich nur öffnen, wenn es etwas zu sehen gibt; ein
Tippen zeigt dann die Geräte, gruppiert danach, wie sich ihre Verbindung
verändert hat:

- **Weg**: kein Empfang mehr.
- **Schlechter**: deutlich schwächer als üblich.
- **Besser**: deutlich besser als üblich. Eine Neuigkeit, kein Problem.
- **Seit langem**: Probleme, die seit 14 Tagen offen sind (`ongoing`),
  eingeklappt.

Die grösste Veränderung steht zuoberst. Die Balken zeigen links den üblichen
und rechts den aktuellen Wert. Mehrere Geräte, die zugleich schlecht wurden,
sind ein Eintrag mit einem Hinweis auf die vermutliche Ursache. Ein Tippen auf
ein Gerät zeigt die genauen Werte, **Das ist jetzt normal** und **Gerät
öffnen**.

[`examples/dashboard.yaml`](../../examples/dashboard.yaml) ist eine
Markdown-Karte (keine eigenen Karten nötig), die offene Vorfälle mit ihren
Geräten, dem üblichen und dem aktuellen Wert auflistet.

## Grenzen

- Das Signal vergleicht es nur bei Geräten mit einem Signalsensor in Home
  Assistant, siehe oben. Vorfälle, Ereignisse und die Karte kommen nur von
  ihnen.
- Offline erkennt es an `unavailable`-Entitäten. Integrationen, die den
  letzten Wert eines toten Geräts behalten, fallen so nicht auf.
- Es beobachtet nur. Es verbindet oder startet keine Geräte neu und spricht mit
  keinem Router oder Access Point.
- Aussetzer werden nur bei Netzwerkgeräten von UniFi gezählt. Eine Ursache
  wird eine Stufe weiter oben gesucht: eine Bridge oder der Access Point eines
  UniFi-Clients.
- Das Signal nur von WLAN-, Bluetooth- und Z-Wave-Geräten. Bei Zigbee2MQTT
  wird die Verbindungsqualität nur gelernt und gezeigt; ZHA-, deCONZ- und
  Thread-Geräte werden auf offline geprüft, nicht auf ihr Signal.
- Ein Gerät braucht 7 Tage Verlauf, bevor sein Signal beurteilt wird.
  Bluetooth-Geräte und neu aktivierte Signalsensoren lernen immer zuerst 7
  Tage.
- Geräte unter einem anderen Gerät («untergeordnete Geräte» von Home
  Assistant) werden noch nicht angeschaut: Ein Störungs- oder Batteriesensor
  dort warnt nicht.
- Ein langsamer Rückgang über Monate wird nicht gemeldet: Der übliche Wert
  wandert mit.
- Ein batteriebetriebenes BTHome-Gerät, das verstummt, wird **nicht** als weg
  gemeldet: Seine Sensoren behalten den letzten Wert und werden nie
  `unavailable`
  ([#13](https://github.com/chriguschneider/hass-dead-parrot/issues/13)).
