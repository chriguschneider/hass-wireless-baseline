"""Constants for Dead Parrot."""

from __future__ import annotations

from datetime import timedelta

DOMAIN = "dead_parrot"
# Keep in sync with manifest.json (guarded by tests/test_metadata.py).
VERSION = "0.1.0-beta.6"

# How often every device is compared with its usual level. The daily history
# is read once a day and the 24-hour mean once an hour; see coordinator.py.
CHECK_INTERVAL = timedelta(minutes=5)

# ADR-0003: gone = `unavailable` for 5 minutes, not counted in the first 10
# minutes after Home Assistant started or while the device's integration is
# not loaded.
GONE_AFTER = timedelta(minutes=5)
STARTUP_GRACE = timedelta(minutes=10)

# Dispatcher signal with one `incidents.Step` and the checks of the run that
# produced it (`coordinator.DeviceCheck` by registry id), sent once per step.
SIGNAL_STEP = f"{DOMAIN}_step"

# Dispatcher signals sent when the health of devices changed between two runs
# of the coordinator: one for the house, one per device.
SIGNAL_HEALTH = f"{DOMAIN}_health"

# Sent after who sees the page was looked at again: the page asks every
# subscriber anew (#224).
SIGNAL_VIEWERS = f"{DOMAIN}_viewers"


def signal_device_health(device_id: str) -> str:
    """The signal for the Health sensor of one device."""
    return f"{SIGNAL_HEALTH}_{device_id}"


# ADR-0014 section 13: our own symbols in the sidebar, proven by Lares on a
# test instance with Home Assistant 2026.12.4. False gives `mdi:bird` for every
# state and does not load `frontend/panel/sidebar-icons.js`.
OWN_SYMBOLS = True

RADIO_WIFI = "wifi"
RADIO_BLUETOOTH = "bluetooth"
RADIO_ZWAVE = "zwave"
RADIO_ZIGBEE = "zigbee"
RADIOS = (RADIO_WIFI, RADIO_BLUETOOTH, RADIO_ZWAVE, RADIO_ZIGBEE)

# ADR-0003, amendment 2026-12-31: Zigbee link quality is learned and shown,
# but has no rule yet; its `signal` answers `unknown`.
RULE_LEARNING_RADIOS = frozenset({RADIO_ZIGBEE})

UNIT_DBM = "dBm"
# docs/upstream.md, "Signal sensors in the registries": the link quality of
# Zigbee2MQTT devices is an `mqtt` sensor in `lqi`, without a device class.
UNIT_LQI = "lqi"
ZIGBEE2MQTT_PLATFORM = "mqtt"
# A device is `("mqtt", "zigbee2mqtt_0x<ieee>")`; a group has the base topic
# after `zigbee2mqtt_` (docs/upstream.md).
ZIGBEE2MQTT_IDENTIFIER_PREFIX = "zigbee2mqtt_0x"


def unit_of(radio: str) -> str:
    """The unit of a radio's signal, as its sensor reports it."""
    return UNIT_LQI if radio == RADIO_ZIGBEE else UNIT_DBM


# docs/upstream.md, "Signal sensors in the registries": the RSSI sensor of a
# Z-Wave node. The controller's background noise has other translation keys
# (`signal_noise`, `avg_signal_noise`) and is left out.
ZWAVE_PLATFORM = "zwave_js"
ZWAVE_NODE_SIGNAL_KEY = "signal_strength"

# Option keys (ADR-0005, amendment). The rule for "weaker than usual" has no
# option on purpose (ADR-0003).
# The form shows the radios that are on; what is stored is the radios that are
# off, so a radio added later is on for everybody (#62).
CONF_RADIOS = "radios"
CONF_RADIOS_OFF = "radios_off"
CONF_EXCLUDED_DEVICES = "excluded_devices"
CONF_GONE_AFTER = "gone_after"
CONF_SHARED_MIN_DEVICES = "shared_min_devices"
# Not an option: the key of `entry.data` that only a new installation has, the
# step (1 to 5) it is at, until the five steps are finished (ADR-0014
# section 8).
CONF_SETUP_STEP = "setup_step"
SETUP_STEPS = 5

# Messages (ADR-0008 section 7, #52): kept flat in the options, shown in a
# section of their own.
SECTION_MESSAGES = "messages"
CONF_TARGETS = "targets"
CONF_SUMMARY_TIME = "summary_time"
CONF_URGENT_BREAKS_THROUGH = "urgent_breaks_through"
CONF_SAY_WHEN_OVER = "say_when_over"
# `auto` is the language of Home Assistant (#56).
CONF_LANGUAGE = "language"
LANGUAGE_AUTO = "auto"
LANGUAGES = (LANGUAGE_AUTO, "de", "en")
DEFAULT_SUMMARY_TIME = "08:00:00"

# The page's expressions (ADR-0014 section 10, amendment 2027-01-01): "I have no
# sense of humour". Stored only when on; a missing key means expressions.
# It is not in the form of the gear, but the gear keeps it.
CONF_PLAIN = "plain"
# Who sees the page (#224): the ids of the users switched on, administrators
# always see it; a missing key is nobody. The entry in the sidebar is stored
# only when it is off. Neither is in the form of the gear, and the gear keeps
# both.
CONF_VIEWERS = "viewers"
CONF_SHOW_IN_SIDEBAR = "show_in_sidebar"
# Options that change only the page: they never reload the entry.
PAGE_OPTIONS = (CONF_PLAIN, CONF_VIEWERS, CONF_SHOW_IN_SIDEBAR)

DEFAULT_GONE_AFTER_MINUTES =int(GONE_AFTER.total_seconds() // 60)
GONE_AFTER_RANGE = (1, 1440)
# Same number as incidents.SHARED_MIN_DEVICES (ADR-0004); a test keeps them equal.
DEFAULT_SHARED_MIN_DEVICES = 5
SHARED_MIN_DEVICES_RANGE = (2, 50)

# docs/upstream.md, "Not a device's link quality": Bermuda tracks distance and
# a phone (mobile_app) moves.
EXCLUDED_PLATFORMS = frozenset({"bermuda", "mobile_app"})
