# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Release tags carry a `v` prefix (e.g. `v0.1.0`); the release workflow turns
an annotated tag into a GitHub release using the matching section below as
release notes.

## [Unreleased]

## [v0.1.0-beta.6] — 2027-01-02

![On the left the list of groups under Setup on a phone, where Wi-Fi and Matter say updates automatic; on the right the page of the Wi-Fi group with Updates set to Automatic and an update waiting time of 7 days.](https://raw.githubusercontent.com/chriguschneider/hass-dead-parrot/master/docs/images/page-updates.png)

**Dead Parrot can now update your devices, one at a time.** Set Wi-Fi to *Automatic*, add the automation from the blueprint, and an update that is a week old goes to one plug after the other. If one fails, the others wait. Everything starts as *Manual*, and locks, garage doors, gates, valves and thermostats are never automatic.

**This is a beta** for testers: choose *Include pre-releases* in the ⋮ menu.

**What you need to do:** restart Home Assistant after updating, then reload the browser or the app. For automatic updates, follow [the guide](https://github.com/chriguschneider/hass-dead-parrot/blob/master/docs/updates.md).

### Details

#### Added

- **A blueprint that installs.** Import *Dead Parrot: install due updates* once and make an automation from it: between 09:00 and 21:00 it installs what Dead Parrot says is due. [The guide](https://github.com/chriguschneider/hass-dead-parrot/blob/master/docs/updates.md) goes from a dry run to automatic. *Requires restart.*
- **A failed update is a problem.** After three failed attempts, or at once when a device does not come back or hangs during its update, it is on *Today* and in the next daily summary, and can be muted. *Requires restart.*
- **Automatic or manual, for a group or a device.** *Setup → Groups* has *Updates* and *Update waiting time* (7 days at first) for every group with a device that can be updated safely; the device pages in Home Assistant have the same. Bridges, network equipment, locks, garage doors, gates, valves, thermostats and water heaters have no such setting. *Requires restart.*
- **One at a time, also for your own automation.** `dead_parrot.take_update` hands out the next due update, and nothing more while an install runs (also one you started by hand), in the first ten minutes after a start, or after a failure. `sensor.dead_parrot_next_update` now says `running` and `stopped`, with the reason. A failed device is tried again a day later, three times at most. *Requires restart.*

## [v0.1.0-beta.5] — 2027-01-02

![On the left the overview of Setup on a computer, with its five areas and the box on the page itself; on the right the first of the five steps of Step by step on a phone, asking which devices Dead Parrot should not check.](https://raw.githubusercontent.com/chriguschneider/hass-dead-parrot/master/docs/images/page-setup.png)

**Dead Parrot is now set up on its own page.** Use the overview or go step by step: leave out the guest plug, pick which phone gets messages, and choose who else may read the page. Every setting works at once.

**This is a beta**, for people who like to test: choose *Include pre-releases* in the ⋮ menu of Dead Parrot.

**What you need to do:** restart Home Assistant after updating, then reload the browser or the app. *This is normal now* is now for administrators only.

### Details

#### Added

- **Setup has five areas and two views.** *Devices*, *Groups*, *Battery types*, *Messages* and *Muted* each say what is set. *Step by step* asks the same in five steps, with a summary at the end. A new installation starts there and sends no message until it is finished, or the options are saved once; an installation that existed before counts as set up. *Requires restart.*
- **Who sees the page is chosen per person.** At first only administrators do. Somebody you switch on may read *Today* and *House*, without *Setup*, buttons, links or the reasons an integration gives. *Requires restart.*
- **Dead Parrot shows which updates are waiting, and installs nothing.** This prepares automatic updates of devices: `dead_parrot.get_updates` lists the open updates, each device, group or all devices can be set to `automatic` or `manual` with a waiting time, and `sensor.dead_parrot_next_update` shows what would be next. Even when set to `automatic`, **no update is installed** in this version. Locks, garage doors, gates, valves and thermostats are never automatic. *Requires restart.*
- **New actions for automations:** `dead_parrot.set_watching` (leave devices out, check them again, switch radios) and `dead_parrot.set_setup`. *Requires restart.*

#### Changed

- **Every switch and list works at once**, without *Save*, and every group has its own page with *When offline*, *Waiting time* and its devices. Forms, such as a group of your own, still have *Save*. *Frontend only (browser reload).*
- **This is normal now is for administrators.** The card shows the button only to them, and `dead_parrot.accept` and `dead_parrot.confirm` refuse other users; automations may still call both. *Requires restart.*

#### Fixed

- **`button.dead_parrot_accept_all` is for administrators**, like `dead_parrot.accept` and the other buttons: any other user could accept every open incident with it. Automations may still press it. *Requires restart.*
- **A very large limit or waiting time is refused instead of breaking the checks.** `older_than` takes at most 10 years; a larger value already stored is dropped at the next start, with a warning in the log. *Requires restart.*
- **A changed rule no longer reports a newly reached level at once.** It waits its full time from the change. *Requires restart.*
- **Downloaded diagnostics no longer contain the IDs of devices left out.** *Requires restart.*

## [v0.1.0-beta.4] — 2027-01-02

![On the left the Home Assistant sidebar with the entry "Ex-parrot (9)", in the middle the tab Today with two devices that need you now and four entries for soon, on the right the tab House on a phone with a square for every device in every room.](https://raw.githubusercontent.com/chriguschneider/hass-dead-parrot/master/docs/images/page-sidebar.png)

**Dead Parrot now has its own page in the sidebar.** One look in the morning tells you that the front door lock is offline and that the letterbox battery can wait until later today. *Today* lists what needs you, *House* shows every room, *Setup* changes messages and groups. The page is for administrators.

**This is a beta**, for people who like to test a new page and say what is confusing or wrong: choose *Include pre-releases* in the ⋮ menu of Dead Parrot.

**What you need to do:** restart Home Assistant after updating, then reload the browser or the app. If you prefer it without jokes, turn on *I have no sense of humour* under *Setup*.

### Details

#### Added

- **Today.** One sentence says how the house is. Below it is what needs you now and soon, and what is good to know. *View* shows the devices behind an entry, *Mute* silences it and can be undone, and a battery question is answered with *Yes* or *No*. Dropouts of network equipment are drawn as bars for the last 24 hours. *Requires restart.*
- **House.** Every floor and room with a square per device, coloured by how urgent it is. Tap a room to see which devices have something to say. At the end are the devices that are not checked, and why. *Requires restart.*
- **Setup.** Change where and when messages go, set the waiting time and level of each group, make groups of your own and see everything that is muted. *Requires restart.*
- **The sidebar says how things are.** The entry shows how many devices need you, each counted once, with a parrot that hangs, sits or flies. Hide or move it with *Edit sidebar*. *Requires restart.*
- **Expressions from the sketch, with a switch to turn them off.** The page may add words such as "Ex-parrot" or "Just stunned" to what is wrong, never instead of it, and not to faults such as smoke or water. The name in the sidebar follows: "Ex-parrot (1)" when something needs you now, "Just stunned (6)" when it is for soon, "Dead Parrot" otherwise and always during an alarm. *I have no sense of humour* turns all of this off. Messages, entities and the card stay plain. *Requires restart.*
- **More for automations.** `dead_parrot.mute` and `unmute` take several devices, `reset_check` can take back only the level or only the waiting time, and new actions answer a battery question (`answer_battery_change`), change the messages (`set_messages`), manage groups of your own (`set_group`, `remove_group`) and turn the expressions off (`set_page`). *Requires restart.*

#### Changed

- **Three or more devices of one integration that all fail are one problem.** When each device has its own entry and none of them loads, such as vacuums whose maker's cloud does not answer, the integration is listed once after 15 minutes instead of every device on its own after 12 hours. A device set to *critical*, such as a lock, is still reported at once. *Requires restart.*

#### Fixed

- **A daily summary missed late in the evening is still sent after midnight.** With the summary at 22:00 and a restart at 00:30 it was lost, although it may be up to 4 hours late. *Requires restart.*
- **A message on the phone is no longer lost while the companion app reloads.** Taking back a notification is tried again until the app answers, and a question keeps its *Yes* and *No* buttons. *Requires restart.*
- **A summary about integrations alone is no longer titled "0 new problems".** It now says, for example, "1 integration is not running". *Requires restart.*
- **No false "fine again" when you switch a check off and on, or leave a device out and take it back.** Both now say nothing, and an outage that is still there keeps its start and is not sent a second time. *Requires restart.*
- **An integration that keeps failing is listed.** Every new attempt of Home Assistant started the 15 minutes anew, so a slow one never showed up. A failed migration counts too. *Requires restart.*
- **A battery question goes away with its device**, also its notification on the phone, when you delete the device or leave it out. *Requires restart.*
- ***Battery replaced now* is no longer ignored** after you corrected the date of a detected change, and a corrected date is no longer listed twice. *Requires restart.*
- ***This is normal now* works when the signal sensor sits on another entry of the device.** `dead_parrot.accept` failed with "unknown device". *Requires restart.*

## [v0.1.0-beta.3] — 2027-01-01

![Left, the form Add group with a name, its devices, the level when offline and the waiting time in minutes; right, the page of a group that is critical after 15 minutes offline and has one device.](https://raw.githubusercontent.com/chriguschneider/hass-dead-parrot/master/docs/images/groups.png)

**Your devices now come in groups, and Dead Parrot notices a new battery.** Decide once for all locks how long they may be offline, or make your own groups. When a battery looks new, your phone asks: tap Yes and the date is saved.

**This is a beta**, for people who like to test: choose *Include pre-releases* in the ⋮ menu of Dead Parrot. The battery question has not been tried on real phones yet, only on a simulated one.

**What you need to do:** restart Home Assistant after updating. If you set devices to *critical* or use the battery type in an automation, read *Changed* below.

### Details

#### Added

- **Groups with a page of their own.** Every device is in one group by its kind, such as locks, network, Zigbee or Wi-Fi. The page of a group sets *When offline* and *Offline after* for all its devices at once; what you set on a single device still wins. *Add group* on the integration page makes [groups of your own](https://github.com/chriguschneider/hass-dead-parrot/blob/master/docs/settings.md#groups) from any devices.
- **Offline after on the device page**: how many minutes this device may be offline before it is a problem.
- **Battery changes are noticed.** Once a day Dead Parrot looks for batteries that are suddenly full again and asks on the device page and, with a message target, on your phone (Yes and No in the companion app, at most three questions a day). After five Yes in a row it enters clear changes by itself; *Battery change: no* takes one back. Rechargeable batteries are left out.
- **Battery types are filled in** for the many models in the library of [Battery Notes](https://github.com/andrew-codechimp/HA-Battery-Notes) by Andrew Jackson (MIT), which is shipped with Dead Parrot; nothing is downloaded. What you entered or the device says itself comes first.
- **Connection lost and app stopped.** A device that is there but has lost its connection, such as the Zigbee2MQTT bridge, and an app that normally runs and has stopped are reported after 15 minutes. Both need 7 days of running well first; for an app, enable its *Running* sensor.
- **Z-Wave signal** is compared with its own usual level, like Wi-Fi, once you enable the *Signal strength* sensor of a device. The link quality of Zigbee2MQTT devices is learned and shown, but never reported yet.
- **Open updates as a number**: the attribute `updates` of `sensor.dead_parrot_health`, in total and per integration. It is information only and sends nothing.

#### Changed

- **Critical is quick.** A device you set to *critical* when offline, without a waiting time of its own, is now reported after at most 15 minutes, not after the time of its kind (12 hours for most). Set *Offline after* if you want it later.
- **Battery type is a list, and the quantity has its own box.** What you entered stays. The text entity is gone: automations that set `text.…_battery_type` now use `select.…_battery_type` and `number.…_battery_quantity`.
- **The default option of *When offline*** now also takes back the waiting time of the device, and names the level of its group.
- **SMLIGHT Zigbee and Thread radios** are critical after 15 minutes offline, not daily after one hour: all their devices go with them.

#### Fixed

- Devices with a connection sensor, such as ESPHome with a status sensor, always looked fine when they were gone. They can now be reported as offline.
- A level set for all devices no longer makes services (System monitor, Backup, an app) report "offline".
- A message about a device without a name gives its manufacturer and model, not a long id.

#### Under the hood

- The [device library](https://github.com/chriguschneider/hass-dead-parrot/blob/master/docs/library.md) can also hold a level and a waiting time when offline per model. It has no such value yet, so nothing changes today.

## [v0.1.0-beta.2] — 2026-12-31

![A device page: the battery is at 8 % and the health is daily; under Configuration the date the battery was replaced, a button for replaced now, the battery type 2× AAA, a mute switch and the level when offline.](https://raw.githubusercontent.com/chriguschneider/hass-dead-parrot/master/docs/images/device-page.png)

**Settings and battery details are now on the page of each device.** Choose there how urgent it is when a device goes offline, or mute it. Dead Parrot also remembers which battery a device needs and when you last changed it, so the low battery message tells you what to fetch from the drawer.

**This is a beta**, for people who like to test. In *Settings → Marketplace* choose *Include pre-releases* in the ⋮ menu of Dead Parrot to get it.

**What you need to do:** restart Home Assistant after updating. If you use Battery Notes, nothing is copied by itself: copy its data first ([how](https://github.com/chriguschneider/hass-dead-parrot/blob/master/docs/settings.md#battery-type-and-changes)), then remove it if you like.

### Details

#### Added

- **When offline and Muted on the device page**, for administrators. *When offline* shows the level that applies and changes it, also on a device that is not checked by default, such as a TV. *Muted* mutes a device until you switch it off. Changes made with the actions show there at once, and the other way round.
- **Battery type, Battery replaced and Battery replaced now** on the page of every device whose battery is checked, for administrators. Until you enter a type it shows what the device says itself (Matter, with the quantity from Home Assistant 2026.12) or the type of another device of the same make and model. The button keeps the earlier changes.
- **Low battery messages** say what is needed and when it was last changed: *Battery 8 %, needs 2× AAA, last changed on 3 November.*
- **`dead_parrot.set_battery` and `dead_parrot.get_batteries`** copy the data from Battery Notes device by device, and list them.
- **Battery Notes can go.** When its sensor is removed or its entry switched off, the device's own battery sensor takes over: no extra message, and a running problem goes on.
- `dead_parrot.mute` without `until` mutes until you unmute; `dead_parrot.get_devices` has a new field `muted`.

#### Fixed

- A message that failed is tried again a minute later, not sometimes in the same moment.
- Home Assistant 2026.12 no longer logs a warning about Dead Parrot at every start.

## [v0.1.0-beta.1] — 2026-12-31

![Left, a list of devices with their health: the garage lock is critical, the heating bridge daily, the garden sensor info, two are OK. Right, the Dead Parrot card with one device gone, two weaker and one better than usual.](https://raw.githubusercontent.com/chriguschneider/hass-dead-parrot/master/docs/images/overview.png)

**Is that device dead, or is it only resting?** Dead Parrot gives every device in Home Assistant one health state. A smoke alarm reaches your phone at once, a nearly empty battery waits for the summary in the morning, and ten devices behind one dead bridge are one message, not ten.

**This is a beta**, the very first version, for people who like to test. In *Settings → Marketplace* (HACS before Home Assistant 2026.11) add `https://github.com/chriguschneider/hass-dead-parrot` under *Custom repositories*, choose *Include pre-releases* in its ⋮ menu and install it. Tell me what you find in the [issues](https://github.com/chriguschneider/hass-dead-parrot/issues).

**What you need to do:** restart Home Assistant after installing, add the integration *Dead Parrot* and choose your phone in its options. Without a phone nothing is sent.

### Details

#### Health of every device

- **One Health state per device.** Every watched device gets a sensor *Health* on its own device page: `critical` (act now), `daily` (can wait until tomorrow), `info`, `ok`, or unknown while nothing can be measured. The attribute `checks` says why. `sensor.dead_parrot_health` shows the worst of all devices and how many are at each level.
- **Offline.** A device is reported when all entities of its own integration stay `unavailable` for longer than its kind allows: 15 minutes for locks and UniFi network equipment (`critical`), 1 hour for Sure Petcare and SMLIGHT, 20 hours for Huawei Solar, 12 hours for everything else (`daily`). TVs, Cast and similar devices that are switched off on purpose are not checked; phones and disabled devices are left out. A Wi-Fi device that also appears as a UniFi client is one device. The start of an outage survives a restart.
- **Batteries.** A device with a battery sensor (or the one Battery Notes adds) is `info` below 30 % and `daily` below 10 %; it is fine again only 5 points above the limit. A device that dies with a low battery keeps it as the reason. Devices that charge themselves, such as robot mowers and vacuums, are not checked.
- **Fault sensors.** Smoke, gas, carbon monoxide and heat alarms, Shelly overheating and overload, a jammed lock, failing Synology disks and the fault sensors of several appliances set the health of their device, each with its own level and holding time: a lock that is `jammed` for 2 seconds while locking is nothing, for a minute it is `critical`. Other problem and moisture sensors are listed as `unset` and change no state until you give them a level.
- **Disk, memory, backup and more.** A disk (each mount point) above 85 %, memory above 90 %, a hot processor or Zigbee chip, memory, I/O or CPU pressure of System Monitor, an automatic backup older than 36 hours, and worn brushes, filters or low detergent of a Dreame vacuum are reported, `critical` from a second limit.
- **Access points that keep dropping out.** UniFi network equipment that goes offline 5 times within an hour is `critical`, even when each dropout lasts only a minute; it ends after 3 hours without one.
- **Explained by what a device hangs on.** When a bridge or the access point a client was last connected to has a problem, the devices that went offline or weaker with it say so (`cause`) and drop to `info`. An integration that does not load for 15 minutes is listed on `sensor.dead_parrot_health`, which is then at least `daily`; a relay, printer or TV with an integration entry of its own is simply offline.
- **New devices.** A device that turns up after the first start is marked `new` and counted until you confirm it with `dead_parrot.confirm`.

#### Messages

- **Messages to your phone.** Choose one or more targets in the section *Messages* of the options; nothing is sent until you do. A `critical` problem arrives at once, says where and since when, and is replaced by "OK again" with how long it lasted. `daily` problems come once a day in a summary at 08:00, and only when something new is in it; `info` is never sent. Try it with `dead_parrot.test_message`.
- **Through a silent phone.** Smoke, gas, carbon monoxide, overheating and overpowering break through a silent phone with the companion app; change that per check with `urgent`. Texts are German or English, as Home Assistant is set or as you choose under `language`. A target that no longer exists shows up under Repairs.

#### Your own settings

- **Change any check** for one sensor, one device or all with `dead_parrot.set_check`: level (or `off`), waiting time, battery or value limits, number of dropouts, `urgent`. `dead_parrot.reset_check` takes a setting back, `dead_parrot.get_settings` lists them. A change applies at once and keeps a running problem and its start. Administrators only.
- **Mute what is known.** `dead_parrot.mute` mutes a device or one of its checks until a date, for example a garden sensor put away until spring. The device keeps its Health; only `sensor.dead_parrot_health` leaves the muted problem out. `dead_parrot.unmute` ends it earlier. Administrators only.
- **Your own checks on any sensor.** `dead_parrot.set_own_check` watches any sensor: on or off, above or below a number, equal or not equal to a text, a point in time older than some hours, or several sensors that have not reported for some minutes, with up to three steps and a waiting time each. `dead_parrot.remove_own_check` removes it. Administrators only.
- **Options**, without YAML: which radios' signal to compare, devices to leave out of every check, minutes until a device counts as gone (default 5) and devices needed for a shared incident (default 5).

#### Wireless signal

- **Compared with itself.** Every Wi-Fi and Bluetooth device with a signal sensor in dBm is compared with its own usual level from Home Assistant's long-term statistics. A signal clearly weaker than usual is `info`, a weak one at -75 dBm or less is `info` too; many devices that go bad together are `daily`.
- **Bluetooth at the strongest receiver.** Bluetooth devices are measured at the strongest receiver that hears them, because since Home Assistant 2026.12 a BTHome signal sensor no longer shows how well a device is received. Their hourly levels are kept as a statistic in the recorder, so they learn for 7 days first.
- **Incidents.** Devices that are weaker than usual or gone become one incident per cause. `sensor.dead_parrot_incidents` lists them, `event.dead_parrot_incident` fires `opened`, `grown`, `closed` and `accepted` for automations, and `button.dead_parrot_accept_all` or `dead_parrot.accept` say "this is normal now".
- **Better than usual.** Devices that connect clearly better than usual are listed too, on the card and in the attribute `better`; they are no incident.

#### Card and guides

- **A card of its own.** `custom:dead-parrot-card` is one line as long as nothing is unusual. It opens only when there is something to see: what is gone, weaker or better than usual, largest change first, and one tap says "this is normal now". English and German, in the card picker, nothing to add as a resource.
- **Guides** in English (README and the pages under `docs/`) and German (`docs/de/anleitung.md`), plus `examples/dashboard.yaml`, a Markdown card listing open incidents. `dead_parrot.get_devices` returns every watched device with its health and checks. Entity ids are English in every language, so the guides fit a German Home Assistant too.
- **Diagnostics** show counts and numbers per radio, without any name.

[Unreleased]: https://github.com/chriguschneider/hass-dead-parrot/compare/v0.1.0-beta.6...HEAD
[v0.1.0-beta.6]: https://github.com/chriguschneider/hass-dead-parrot/releases/tag/v0.1.0-beta.6
[v0.1.0-beta.5]: https://github.com/chriguschneider/hass-dead-parrot/releases/tag/v0.1.0-beta.5
[v0.1.0-beta.4]: https://github.com/chriguschneider/hass-dead-parrot/releases/tag/v0.1.0-beta.4
[v0.1.0-beta.3]: https://github.com/chriguschneider/hass-dead-parrot/releases/tag/v0.1.0-beta.3
[v0.1.0-beta.2]: https://github.com/chriguschneider/hass-dead-parrot/releases/tag/v0.1.0-beta.2
[v0.1.0-beta.1]: https://github.com/chriguschneider/hass-dead-parrot/releases/tag/v0.1.0-beta.1
