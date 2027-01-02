# The checks

What Dead Parrot looks at, and when a check becomes a problem. Back to the
[README](../README.md); a German version of everything is in the
[Anleitung](de/anleitung.md).

- [Which devices are watched](#which-devices-are-watched)
- [Offline](#offline)
- [Dropouts](#dropouts)
- [Battery](#battery)
- [Faults](#faults)
- [Failed updates](#failed-updates)
- [The system and other values](#the-system-and-other-values)
- [What a device hangs on](#what-a-device-hangs-on)
- [New devices](#new-devices)

The signal of wireless devices has a page of its own: [signal.md](signal.md).
How to change any of the numbers below: [settings.md](settings.md).

## Which devices are watched

**Offline** is checked for every device in Home Assistant, with these
exceptions:

- disabled devices, and services (such as the sun); a service appears when a
  row of the [fault table](#faults) with a level or of the
  [value table](#the-system-and-other-values) covers one of its sensors, and
  then only with those sensors (a backup, for example, with `value:backup`),
- phones (`mobile_app`) and Bermuda, as they move or measure distance,
- devices without an enabled entity of their own integration (a device that
  only has entities of helpers such as Battery Notes),
- network clients that no other integration knows (a UniFi client device),
- the devices in the option `excluded_devices`.

A device can appear several times in Home Assistant: a Wi-Fi plug, for
example, has a device of its own integration and one of UniFi for the same
MAC address. Dead Parrot treats them as **one** device; its Health sensor is
on the device that is not the network client. UniFi network equipment
(routers, switches, access points) is watched.

Devices below another device ("child devices" in Home Assistant, a logical
part of a parent device) are not looked at yet: a fault or battery sensor
there gives no warning. A device that is only connected through another one (a
bridge) is a device of its own and is watched.

## Offline

A device is **offline** when all enabled entities of its own integration are
`unavailable`. Buttons, events, scenes and updates say nothing about that; a
device that has only those is unknown. UniFi network equipment is offline when
its state sensor says `disconnected`, `heartbeat_missed`, `isolated` or
`adoption_failed`; if that sensor is `unavailable`, the controller is missing
and the answer is unknown.

Some integrations, ESPHome's status sensor and Home Connect's connection
sensor among them, keep a binary sensor of class `connectivity` available
while everything else of the device is gone. For `offline`, such a sensor that
is `off` counts like `unavailable`: the outage starts when the last entity went
away and ends when the sensor is `on` again or another entity is back. This
holds only when the device has another entity that counts, and when no other
watched device hangs on it (`via_device`): a bridge is still there when its own
connection is lost. A device whose only entity is that sensor is judged as
before.

How long a device may be offline, and how urgent it is then, depends on its
group. Every device is in exactly one automatic group, by its kind; the first
matching row counts:

| Group | Devices | Offline is a problem | Level |
|---|---|---|---|
| `pets` | `surepetcare`, a cat flap with a lock too | after 1 hour | `daily` |
| `often_off` | `cast`, `androidtv_remote`, `samsungtv`, `samsungtv_smart`, `music_assistant`, `prusalink`, `wake_on_lan` | not checked (`off`), switched off on purpose most of the day; after 12 hours once a level is set | - |
| `network` | UniFi network equipment (router, switch, access point), `smlight` | after 15 minutes | `critical` |
| `locks` | a device with a `lock` entity | after 15 minutes | `critical` |
| `solar` | `huawei_solar` | after 20 hours; the modules sleep at night | `daily` |
| `bluetooth` | `bthome` | after 12 hours | `daily` |
| `matter` | `matter` | after 12 hours | `daily` |
| `zwave` | `zwave_js` | after 12 hours | `daily` |
| `zigbee` | `zha`, `deconz`, and the `mqtt` devices of Zigbee2MQTT (not its bridge or groups) | after 12 hours | `daily` |
| `wifi` | `shelly`, `esphome`, `localtuya`, `tasmota`, `wled`, `tplink` | after 12 hours | `daily` |
| `other` | everything else | after 12 hours | `daily` |

Why 12 hours: with one hour, 6 of 10 days had something new, mostly lamps
without power for a while; with 12 hours two real outages were left in 10
days. A Zigbee or Thread radio (`smlight`) takes all its devices with it, like
an access point. A device with no check at all has no Health sensor.

Each group that has a device has a page of its own below the Dead Parrot
device, where its level and waiting time are changed for all its devices; see
[settings.md](settings.md#groups).

Where the [device library](library.md) knows a model, its level and waiting
time of `offline` come before the table, each on its own; every setting of
yours, also one on the page of a group, comes before the library. The library
may say `off` for a kind of device that is away most of the day. It never
moves a device into another group. The shipped library has no such value yet,
so today every device follows the table.

The waiting time that applies shows on the device page as *Offline after* and
is changed there or with `dead_parrot.set_check`. A device set to `critical`
without a waiting time of its own waits at most 15 minutes, the time of
network equipment and locks (ADR-0010), also when the level comes from the
library; see
[settings.md](settings.md#on-the-device-page).

While the waiting time runs, the check answers `ok` with `reason: waiting`
and `since`, so a dashboard can show it. The start of an outage survives a
restart. Nothing starts or ends in the first ten minutes after Home Assistant
has started, or while the device's integration is not loaded. Devices added,
removed, renamed, enabled or disabled are followed without a restart.

A wireless device whose signal sensor is unavailable for `gone_after` minutes
counts as gone for the incidents. For its health that says nothing on its
own: the waiting time above decides. Only when it is part of a shared
incident (many devices of one radio vanish together) is it `daily` at once.

## Dropouts

UniFi network equipment that keeps dropping out for a moment never stays
offline for 15 minutes, yet it is broken. The check `dropouts` counts every
change of its state sensor from online to offline (`disconnected`,
`heartbeat_missed`, `isolated`, `adoption_failed`); `unavailable` and
`unknown` in between are no dropout. Five dropouts within one hour are a
`critical` problem, with the dropouts of the last hour as `value` and the first
of them as `since`. It ends after 3 hours without a dropout. Measured on one
system: one access point dropped out about 7 times an hour for a minute each,
the six others never. Other devices are not checked for dropouts yet.

## Battery

A device with a battery gets the check `battery`, from the first of these
sources it has:

1. the battery sensor that Battery Notes adds to the device,
2. a sensor with device class `battery` of the device's own integration,
3. a binary sensor with device class `battery` (`on` is `daily`, without a
   value).

With several sensors of one source the lowest counts; `value` is in percent.
The first source that is there counts: while Battery Notes provides its sensor
the device reads it; when that sensor is removed or its config entry disabled,
the next source answers. That changes the value,
nothing else: no message, no all-clear, and a running problem goes on. A plain
`unavailable` sensor of Battery Notes is still its source and the battery is
unknown until it answers again.

The battery type and the last change are on the device page and in the
messages ([settings.md](settings.md#battery-type-and-changes)). They take
the place of Battery Notes' type and date; nothing here reads them for a
decision.

| Battery | Level |
|---|---|
| below 10 % | `daily` |
| below 30 % | `info` |

A problem ends only 5 points above its limit (at 15 % and 35 %), so that a
value going up and down around a limit does not come and go. An
`unavailable` battery is unknown, except while the whole device is offline:
then a low battery stays a problem with its last value, because that is why
it went away, also over a restart. `huawei_solar` (house storage),
`mobile_app`, `familylink`, `husqvarna_automower`, `dreame_vacuum` and `aiper`
have no battery to change and are not checked.

## Faults

Every fault sensor of a device gets a check of its own, named
`fault:<translation key, device class or domain>` (for example `fault:smoke`
or, for a lock, `fault:lock`), with
the sensor's entity id as `entity`. When a device has two sensors with the
same name, the first one keeps the plain name and the later ones get their
registry id appended; a name once given does not change. Fault sensors are
binary sensors with device class `problem`, `safety`, `smoke`, `gas`,
`carbon_monoxide`, `heat` or `moisture`, and what the table names. Only the
sensors of the device's own integration count, not those of helpers. The
first matching row counts:

| Integration | Sensor | Level | Holds for |
|---|---|---|---|
| any | class `smoke`, `gas`, `carbon_monoxide`, `heat` | `critical` | at once |
| `unifiprotect` | `smoke_alarm_detected`, `co_alarm_detected` | `critical` | at once |
| `shelly` | `overheating`, `overpowering`, `overcurrent`, `overvoltage`, each also with `_with_channel_name` | `critical` | at once |
| `shelly` | `restart_required` | `info` | 1 hour |
| any | a lock in state `jammed` | `critical` | 1 minute |
| `synology_dsm` | `disk_exceed_bad_sector_thr`, `disk_below_remain_life_thr` | `critical` | 5 minutes |
| `synology_dsm` | `status` (advice on settings, not a defect) | `info` | 1 hour |
| `brother` | every binary sensor of a fault class above | `info` | 1 hour |
| `miele` | `notification_active` | not watched, it also says that a programme has finished | |
| `miele`, `vzug`, `bright_side`, `bora_dryer`, `rpi_power`, `aquaforte_dm_vario_local`, `unifiprotect` | class `problem` | `daily` | 5 minutes |
| `dreame_vacuum`, `husqvarna_automower` | sensor `error`, anything but `no_error` (and `wait_updating` for the mower) | `daily` | 5 minutes |
| `huawei_solar` | sensors `alarm`, `alarms`, anything but `None` | `daily` | 5 minutes |
| any | class `moisture` | no default: a leak, or just rain | |
| any other | class `problem`, `safety` | no default | |
| `aiper`; any with the key `cloud`, `internet` or `vpn` | class `connectivity` | not watched | |
| any other | class `connectivity`, `off` is the problem ([connection lost](#connection-lost)) | `daily`, `critical` for a bridge | 15 minutes |
| `hassio` | class `running`, `off` is the problem ([an app has stopped](#an-app-has-stopped)) | `daily` | 15 minutes |

The sensor must be in its problem state (`on`, `jammed`, an error) for the
whole time in the last column; until then the check answers `ok` with
`reason: waiting` and `since`, and the start survives a restart. Why: a lock
reported `jammed` for less than 2 seconds four times while locking and once
for almost 8 hours; vacuums report an error for seconds on every return to
the dock; a tumble dryer had a problem for 43 seconds. An `unavailable` fault
sensor is unknown.

A fault sensor without a default answers `unset`: it is listed, has no level
and never changes the state of the device. `sensor.dead_parrot_health`
counts such sensors in `unset`.

### Connection lost

A device that is there but has lost its connection is a problem: the bridge of
Zigbee2MQTT, for example, whose *Connection state* is `off` while Home
Assistant and MQTT run. Every binary sensor of class `connectivity` of the
device's own integration is a fault sensor whose problem state is `off`, named
like the others (`fault:connectivity`, `fault:ethernet`). No setup is needed.

- It is `daily` after 15 minutes, and `critical` after 15 minutes when another
  watched device hangs on the device (a bridge), with `reason:
  connection_lost`. The messages say that the connection is lost.
- **Only what is normally `on`:** the check is there once the sensor has been
  `on` for 7 days. An `off` shorter than its waiting time does not break the 7
  days, `unavailable` and `unknown` do not either; a longer one starts them
  again. An unused network port is never `on`, so it never reports. A level set
  for that one sensor with `dead_parrot.set_check` (`entity_id`) starts the
  check at once.
- Not watched: `aiper` (a pool robot is out of reach under water), the keys
  `cloud`, `internet` and `vpn` of any integration (a service or a choice, not
  the device), phones, sensors of helpers, sensors without a device and the
  connections of services.
- **Not twice:** while the device is offline (waiting or a problem), the check
  answers `unknown` with `reason: offline`. This also holds when `offline` is
  off for the device: an outage you silenced stays silent. A sensor used by an own check has
  no such check; removing the own check brings it back.
- A lost connection explains the `offline` of what hangs on the device, as
  [below](#what-a-device-hangs-on).

The 7 days, the 15 minutes, the levels and what is not watched are
assumptions, not measured (ADR-0008, amendment 2026-12-31).

### An app has stopped

An app of Home Assistant (add-on) that normally runs and has stopped is a
problem: `fault:running`, `daily` after 15 minutes, on the app's device. The
message says that it is not running.

- **Enable the sensor first.** Home Assistant creates a *Running* binary sensor
  for every app, but disabled. Open the app's device (integration *Home
  Assistant Supervisor*) and enable its *Running* sensor. Only apps whose
  sensor you enabled are watched; Dead Parrot enables nothing.
- **Only what normally runs:** as for a [lost connection](#connection-lost),
  the check is there once the sensor has been `on` for 7 days, or at once when
  you set a level for that sensor with `dead_parrot.set_check` (`entity_id`).
  Home Assistant does not say whether an app starts by itself, so an app that
  runs on demand, for an hour a day, never gets the check. A stop shorter than
  15 minutes, such as an update or a backup, is quiet.
- The app's device has no `offline`, and it appears with a Health only once
  the check is there. While the Supervisor is away the sensor is `unavailable`
  and the check answers `unknown`, without a message.
- An app you stopped for good: switch the check off with `set_check`
  (`level: off`), or mute it. For an app that matters, set `level: critical`
  and `urgent: true`.
- A sensor used by an own check has no such check.

The 7 days, the 15 minutes and the level are assumptions, not measured
(ADR-0008, amendment 2026-12-31).

### Open updates

How many updates are waiting is one number for the whole house, not a check:
the attribute `updates` of `sensor.dead_parrot_health`, with `count` and
`by_integration` (`integration`, `count`, highest first). It counts every
enabled `update` entity that is `on`; a version you skipped is `off` and does
not count, nor does `unavailable` or a device you left out.

It is information only: no message, no event, no line in a summary, no check
on any device, and it changes neither the Health of a device nor the state of
the house. A house with hundreds of update entities would otherwise hide what
matters. The list of the updates is in Home Assistant under *Settings*. The
number stays information only; an update that failed is the check
[below](#failed-updates).

What would be updated next, once some group is set to `automatic`, shows
`sensor.dead_parrot_next_update` (`idle`, `waiting`, `due`, `running`,
`stopped`). `dead_parrot.take_update` hands out one update at a time to
whoever installs it; Dead Parrot installs nothing itself
([settings.md](settings.md#updates)).

### Failed updates

The check `update` reports an **automatic** update that did not work
([ADR-0013](adr/0013-updates-one-after-the-other.md) section 6). It is a
problem, by default `daily`, so it is in the next summary and nothing is sent
at once:

| `reason` | When | `value` | `since` |
|---|---|---|---|
| `failed` | the third failed attempt in a row with one version | the attempts | the first failed attempt |
| `not_back` | the device is not back within the time of its integration | | the moment it was taken |
| `hangs` | it still says `in_progress` after that time | | the moment it was taken |

One or two failed attempts stop the queue but are no problem yet. The message
says *failed 3 times to update*, or *not back after an update, no further
device is updated until it is* (and the same for one that hangs).

- **Listed only while it is a problem,** never as `ok` or `unknown`, also on a
  device that has no other check (`offline` off, no Health yet). When it ends,
  such a device has no Health again rather than an `ok` of which nothing else
  is known.
- **It ends** with an install (also by hand), a newer version (not while the
  attempt still runs, as for `hangs` and `not_back`), a skipped version, or when
  the device is set to *Manual*. Its message goes then, without an *OK again*.
  An update that waits, is due
  or is *Manual* is never a problem.
- **Level:** `dead_parrot.set_check` with `check: update` and `level`
  (`critical` sends at once, `off` hides it and changes nothing about
  installing or stopping). `dead_parrot.mute` and `unmute` accept `update`.
- The page in the sidebar shows it as any other problem, with the same words
  and *Mute*; it has no expression of the parrot.

The levels and the three attempts are decisions of the owner; the rest is in
the ADR.

## The system and other values

Some sensors of Home Assistant itself and of a few integrations get a check
`value:<key>` by their translation key. The highest step that holds counts;
the value must hold for the whole waiting time.

| Integration | Sensor | Check | `daily` | `critical` | Waits |
|---|---|---|---|---|---|
| `systemmonitor` | `disk_use_percent` | `value:disk` | above 85 % | above 90 % | 5 minutes |
| `systemmonitor` | `memory_use_percent` | `value:memory` | above 90 % | above 95 % | 5 minutes |
| `systemmonitor` | `processor_temperature` | `value:temperature` | above 75 °C | above 82 °C | 5 minutes |
| `systemmonitor` | `memory_pressure_some_avg60` | `value:memory_pressure` | above 10 % | above 20 % | 5 minutes |
| `systemmonitor` | `io_pressure_some_avg60` | `value:io_pressure` | above 30 % | above 50 % | 10 minutes |
| `systemmonitor` | `cpu_pressure_some_avg60` | `value:cpu_pressure` | above 30 % | above 50 % | 10 minutes |
| `smlight` | `zigbee_temperature` | `value:chip_temperature` | above 75 °C | above 85 °C | 5 minutes |
| `backup` | `last_successful_automatic_backup` | `value:backup` | older than 36 hours | older than 72 hours | none |
| `dreame_vacuum` | `main_brush_left`, `side_brush_left`, `filter_left`, `sensor_dirty_left`, `wheel_dirty_left` | `value:<key>` | below 1 | | 1 hour |
| `dreame_vacuum` | `detergent_status` | `value:detergent` | `low_detergent` | | 1 hour |

- A disk is a mount point: every `disk_use_percent` sensor is a check of its
  own; a second sensor with the same key on one device gets its registry id
  appended, as for fault sensors.
- `above` and `below` end only 2 % of the limit on the other side (at least
  0.1): a disk above 85 % is fine again at 83.3 % or less.
- System monitor and backup register their device as a service. Such a device
  appears when a row of the table matches one of its sensors, without
  `offline`.
- `dead_parrot.set_check` takes `limits` in the unit of the sensor for all but
  `value:detergent`, and `level` (`off` too); see
  [settings.md](settings.md#changing-a-check).

## What a device hangs on

A device hangs on its bridge (the device it is connected through in Home
Assistant) and, for a Wi-Fi device that UniFi also sees as a client, on the
access point the client was last connected to. When the device's `offline` or
`weaker` problem began at most 30 minutes before the problem (`offline`,
`dropouts` or a [lost connection](#connection-lost)) of what it hangs on, or
during it, the problem is explained: it gets
`cause` with the device id of the bridge or access point, and its level drops to
`info`. Such a device counts as `affected` in `sensor.dead_parrot_health`, not
under a level; its other checks count as usual. When the cause is over, its
devices have 15 minutes to come back.

When a device's integration is not loaded (it failed to set up or waits for a
retry) for 15 minutes, its devices have `offline` unknown with
`reason: integration`, and `sensor.dead_parrot_health` lists the integration in
`integrations` and is at least `daily`. This holds for an integration entry
with several devices, of which at least one has `offline` checked. Many
integrations have one entry per device (a relay, a printer, a television):
such an entry that is not loaded is simply its device being offline, judged
with its waiting time and level as above. A relay without power while Home
Assistant starts is offline from the start stored before the restart, or else
from the moment its entry was first seen not loaded after the first ten
minutes; a device whose `offline` is not checked stays unchecked.

When **every** entry of an integration with one device each is not loaded, as
with three vacuums whose maker's cloud does not answer, the integration is the
cause. With three or more such entries (each with `offline` checked, disabled
ones not counted) that have all been not loaded for 15 minutes, it is listed in
`integrations` with the moment from which all were not loaded, and `offline` of
its devices is unknown with `reason: integration`. A device whose `offline` is
`critical`, such as a lock, is still judged as above and reported at once. Once
one entry loads again, each device is judged by itself, from the real start of
its outage.

An integration is listed once, with its earliest `since`, also when it has
several entries. A new attempt to set an entry up (`setup_in_progress`) does not
start the 15 minutes again; an entry that loads, is unloaded, disabled or
removed ends them.

## New devices

Everything present when Dead Parrot first runs counts as known. A device seen
later gets its defaults at once and has `new: true` on its Health sensor until
you confirm it with `dead_parrot.confirm`.
