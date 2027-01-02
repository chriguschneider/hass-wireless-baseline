# Updates: from the dry run to automatic

Dead Parrot never installs an update itself (ADR-0002). It decides which update
is due, for which device, how long a new version has waited and when the next
one may start ([ADR-0013](adr/0013-updates-one-after-the-other.md)). A blueprint
turns that into installs. The blueprint contains no rule: it asks Dead Parrot
for the next update and calls `update.install` with the answer. The settings are
in [settings.md](settings.md#updates), the entities and actions in
[reference.md](reference.md).

## 1. The dry run

Everything starts as *Manual*, also after an update of Dead Parrot. Set a group
to *Automatic* on its device page (or on *Setup → Groups*), and choose how many
days a new version waits.

Without the blueprint nothing is installed. That is the dry run: look at what
Dead Parrot would do.

- `sensor.dead_parrot_next_update` says `idle` (nothing is automatic), `waiting`,
  `due`, `running` or `stopped`, and which device and versions it is about.
- `dead_parrot.get_updates` lists every open update with its `mode`, why it
  cannot be automatic (`why`), whether it is `due` and its `position` in the
  order.

## 2. What is never automatic

Locks, garage doors and gates, valves, thermostats and water heaters stay
*Manual* whatever is set. So does a device of an integration Dead Parrot does
not know, and a device that others hang on (a bridge).

Dead Parrot recognises them by what Home Assistant says they are. **A relay
behind a valve or a garage door is not recognised**: it is a plain switch. Two
ways out:

- set that device to *Manual*, or
- make a group of your own with all of them and keep it *Manual* (see
  [groups](settings.md#groups)).

A switch that you made to show as a lock or a valve with Home Assistant's helper
*Change device type of a switch* is recognised.

## 3. Import the blueprint

[![Open your Home Assistant instance and show the blueprint import dialog with this blueprint pre-filled.](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A//github.com/chriguschneider/hass-dead-parrot/blob/master/blueprints/automation/dead_parrot/install_updates.yaml)

Home Assistant copies blueprints only from its own integrations, so this one is
imported once by its address:
`https://github.com/chriguschneider/hass-dead-parrot/blob/master/blueprints/automation/dead_parrot/install_updates.yaml`.
Then *Settings → Automations → Create automation → Dead Parrot: install due
updates*. It
needs no input: no update *starts* before 09:00 or after 21:00 (one that runs is
not stopped), and the sensor is `sensor.dead_parrot_next_update`.

Before that, turn off every other automation that installs updates. Also turn
off a device's own automatic update (Home Assistant's *Automatic updates*, or
the setting of the device itself): it goes past the waiting time and Dead Parrot
cannot hold it back.

## 4. A failure stops everything

Every five minutes, within the time window, when the sensor says `due`, the
automation asks `dead_parrot.take_update` and installs what it is given. When an
update fails, or the device does not come back within the time of its
integration, Dead Parrot stops handing out updates: the sensor says `stopped`
with its `reason` (`failed`, `not_back` or `hangs`), and nothing else is
installed. After three failed attempts with one version, or when a device is not back,
the failure is also reported as a problem of that device.

To go on, do one of these:

- install the update by hand (or let the device finish),
- set the device to *Manual*,
- skip the version in its `update` entity,
- or wait: a device whose update failed is tried again after 24 hours, three
  times at most with one version. One that is not back goes on by itself when
  it is there again with the update.

The sensor leaves `stopped` then, and the next update is handed out. **After the
third failed attempt waiting does not help any more:** everything stays stopped
until you do one of the first three, or a newer version comes.

*Run* in the menu of the automation skips its conditions, as for every
automation in Home Assistant: it also installs outside the time window. What
Dead Parrot decides (what is due, one at a time) still holds.

## 5. How long it takes

One update at a time, and never while any install runs, also one you started by
hand. Devices that install fast (Wi-Fi) come before slow ones (Zigbee, Z-Wave,
Thread), so one slow device does not hold up the others. A device on Thread can
take hours; the next one starts only when it is back. Nothing interrupts an
install that runs, also not the end of the time window. In the first ten minutes
after Home Assistant has started nothing is handed out.
