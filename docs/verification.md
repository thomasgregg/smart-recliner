# Verification

## Bench record · 5 December 2026

| Check | Result |
| --- | --- |
| Source used for the bench installation | The published firmware YAML and all five component files matched the USB bench configuration bundle byte for byte. |
| ESP32-C5 build | ESPHome 2026.11.2 and ESP-IDF 5.5.6 compiled the 8 MB target. |
| Physical board and Home Assistant | Home Assistant recorded **Bench idle**, **Expander off registers verified** on, **Bench fault latched** off, and changing board temperature readings around 24–25 °C. |
| Controller | The C++ assertions ran against the same motion controller compiled into the firmware. |
| Dashboard | Nine tests exercised the shipped button-card YAML with simulated board replies, browser events and timers. Coverage includes delayed grants, disconnects, key release, slide-off, the shared direction template and the native Stop configuration. A Chromium check using the v7.1.1 momentary action handler also verified mouse, touch and keyboard press/release against simulated ESPHome responses. |
| Timing model | Six Python tests passed, including expiry at the deadline, late responses and stale sessions. |

The physical run establishes communication and idle diagnostics. Dashboard gestures were exercised in software. Physical handset takeover, motor-terminal voltage, stopping time, chair travel and preset repeatability still require measurements. The 22 scenarios in the [acceptance specification](design.md#7-acceptance-tests) describe the planned checks.

## Reproduce the host tests

Run from the root of the repository with a C++17 compiler, Node.js 22.7 or later and Python 3 with PyYAML (included in the ESPHome virtual environment):

```sh
c++ -std=c++17 -Wall -Wextra -Werror \
  firmware/components/wren_recliner/motion.cpp tests/controller_test.cpp \
  -o /tmp/recliner-controller-test
/tmp/recliner-controller-test
node --test tests/dashboard.test.mjs
python3 -B -m unittest discover -s tests -v
```

The C++ test exits silently on success. Use the [USB setup guide](getting-started.md#from-a-computer-with-usb) for ESPHome validation and the target build.

## Where the timing limits come from

A dashboard hold starts with a reservation. The board accepts each renewal once, in sequence, and measures its deadline from when it issued the grant. A delayed packet therefore cannot buy a fresh 350 ms from its arrival. The controller also caps a continuous preview at 12 seconds. These are software timing limits. [Controller implementation](../firmware/components/wren_recliner/motion.cpp) · [Timing constants](../firmware/components/wren_recliner/motion.h) · [Dashboard protocol tests](../tests/dashboard.test.mjs)
