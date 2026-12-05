<p align="center"><img src="docs/assets/recliner.png" width="160" alt="Smart Recliner logo"></p>

# Smart Recliner for Home Assistant

A powered recliner usually gives you two buttons and very little feedback. Smart Recliner is a retrofit for people who want to keep their handset and also operate the chair from a Home Assistant dashboard. The aim is familiar control from either place: hold to move, release to stop, and let the person at the chair take over.

[![Bench firmware](https://img.shields.io/badge/firmware-0.1.0--bench-006D70)](docs/verification.md)
[![ESPHome](https://img.shields.io/badge/ESPHome-2026.11.2-242424)](firmware/recliner.yaml)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-local%20API-087EA4)](docs/dashboard.md)

**What you can do today:** connect a DitroniX WREN-C5 over USB, see its diagnostics in Home Assistant, and try the hold-and-release dashboard with the chair disconnected. This lets you check the board, Wi-Fi, and controls before touching the chair wiring. The firmware only writes the all-off motor command. Powered movement and saved positions are later milestones.

**[Set up the USB bench →](docs/getting-started.md)** · **[Add the dashboard buttons →](docs/dashboard.md)**

## Try a first hold

1. Open the dashboard with the recliner buttons. On a healthy, connected board, the status reads **Bench idle**.
2. Hold **Hold to extend**. Look for **Dashboard extend preview**, then lift your finger. **Control status** should return to **Bench idle**.
3. Read **Last stop reason** beneath the buttons. A normal release reads **Dashboard released**. If the connection dropped, the board can end the preview itself and report **Dashboard hold expired**.

## How far along is it?

| Capability | Current evidence |
| --- | --- |
| Local connection and diagnostics | A physical WREN-C5 reported temperature, idle status, verified off registers and a clear fault latch to Home Assistant. |
| Hold, release, Stop and handset priority | Implemented for one axis. Controller and dashboard tests cover cancellation, timing and interruptions. |
| Chair movement | Pending electrical measurements and an on-chair direction check. The current build is USB-only. |
| Saved positions | Planned. Calibration and repeatability on the actual chair come first. |

## Documentation

| If you want to… | Read |
| --- | --- |
| Flash the board and pair it with Home Assistant | [USB setup and first readings](docs/getting-started.md) |
| Add the button-card template or find out why a hold ended | [Dashboard and troubleshooting](docs/dashboard.md) |
| Identify handset inputs and understand the readings | [Hardware and wiring status](docs/hardware.md) |
| Reproduce the tests or see the hardware evidence | [Verification](docs/verification.md) |
| Understand the control protocol, presets and criteria for powered motion | [Design and acceptance specification](docs/design.md) |

Built for the [DitroniX WREN-C5](https://github.com/DitroniX/WREN-Recliner-Linear-Motor-Controller-IoT-Home-Automation) using ESPHome’s encrypted native API.
