# Hardware and wiring status

The current setup needs one connection: a USB data cable to the WREN-C5. Leave the handset, actuator leads and chair power supply disconnected. The firmware and dashboard can run together in this configuration.

## Board profile

The bench unit has an ESP32-C5 and 8 MB of flash. The photographed PCB appears to be revision **1.2611.103**. The design review used the published **1.2610.104** schematic. Confirm the silkscreen on your unit before using a schematic to identify a terminal. [DitroniX hardware documents](https://github.com/DitroniX/WREN-Recliner-Linear-Motor-Controller-IoT-Home-Automation/tree/main/Datasheets%20and%20Information)

| Firmware signal | Connection used | Meaning on the bench |
| --- | --- | --- |
| Handset 1A / 1B | GPIO8 / GPIO9 | Two direction inputs for axis 1. Physical Extend and Retract still need to be identified on the chair. |
| Driver 1 / 2 enable feedback | GPIO5 / GPIO6 | A high level on either line latches a fault in this all-off profile. |
| Driver fault input | GPIO10 | Observed high faults the preview controller. The input does not identify a particular mechanical cause. |
| Motor supply estimate | GPIO4 ADC | Approximate voltage based on the configured divider. Calibration on the fitted revision is pending. |
| I²C data / clock | GPIO2 / GPIO3 | Bus shared by the temperature sensor and the output expander. |
| Board temperature | TMP102 at `0x4A` | PCB temperature, sampled every 30 seconds. |
| Output expander | I²C address `0x21` | Firmware writes the all-off latch and checks its output and configuration registers once per second. |

[Bench configuration](../firmware/recliner.yaml) · [Output driver](../firmware/components/wren_recliner/wren_recliner.cpp) · [Vendor GPIO matrix](https://github.com/DitroniX/WREN-Recliner-Linear-Motor-Controller-IoT-Home-Automation/wiki/GPIO-Pin-Matrix)

## What still needs to be measured

**1A and 1B are signal names.** They do not establish the direction of your actuator or identify a wire by color. The installed cable, DIN orientation, supply rating, limits and axis direction still need a chair-specific wiring record. A second driver on the board does not establish that the chair has a second actuator.

**Off-register readback is a digital check.** It tells you what the expander latched. Powered testing needs independent measurements at the motor terminals, including what happens if the processor or I²C bus stalls. Electrical drive-off time and mechanical stopping distance are separate measurements. The [acceptance specification](design.md#7-acceptance-tests) records what has to be qualified before connecting a chair for motion.
