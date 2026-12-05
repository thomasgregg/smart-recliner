# Set up the USB bench

Use a WREN-C5 with an ESP32-C5 and 8 MB of flash, a USB data cable, Wi-Fi, and a Home Assistant instance. Keep the chair power supply, handset and actuators disconnected throughout setup. Flashing replaces the installed firmware. If you want to restore the board to its factory state, keep a verified full-flash backup for that specific board before installing.

## With ESPHome Device Builder

1. Download this repository from GitHub using **Code → Download ZIP** and extract it. Open the ESPHome Device Builder app in Home Assistant.
2. Using your Home Assistant file editor or share, copy the contents of the repository’s `firmware/` directory into the ESPHome configuration directory, normally `/config/esphome/`. You need `recliner.yaml` and the complete `components/wren_recliner/` folder beside it. Merge into an existing `components/` folder if you have one.
3. In Device Builder’s **Secrets**, add `wifi_ssid`, `wifi_password`, and `recliner_api_key`. Reuse existing Wi-Fi entries if present. Generate a fresh 32-byte API key with `openssl rand -base64 32`. The [example secrets file](../firmware/secrets.example.yaml) shows the format.
4. Open **Smart Recliner**, validate the configuration, then select **Install**. Use USB for the initial flash and subsequent updates. Choose the computer with the USB cable attached. For a browser-connected board, use a browser with Web Serial support and select the WREN serial port when prompted.
5. Keep USB connected for power and proceed to pairing below. A successful build alone confirms compilation. A temperature reading in Home Assistant confirms the board is communicating.

[ESPHome Device Builder installation guide](https://esphome.io/install/getting-started/)

## From a computer with USB

From the repository root, using Python 3.12:

```sh
python3.12 -m venv .venv
. .venv/bin/activate
pip install esphome==2026.11.2
cp -n firmware/secrets.example.yaml firmware/secrets.yaml
openssl rand -base64 32
```

Set the three values in `firmware/secrets.yaml`, then validate and build:

```sh
esphome config firmware/recliner.yaml
esphome compile firmware/recliner.yaml
```

Use `esphome run firmware/recliner.yaml --device <serial-port>` with your actual USB serial port. A warning about GPIO2 being a strapping pin is expected with the published WREN I²C pin assignment.

## Pair and check the board

In Home Assistant, open **Settings → Devices & services** and configure the discovered **Smart Recliner** ESPHome device. If discovery is unavailable, choose **Add integration → ESPHome** and enter the board’s address. Supply the same encryption key used to build the firmware. [Home Assistant ESPHome integration](https://www.home-assistant.io/integrations/esphome/)

| Entity | Expected on an idle USB bench |
| --- | --- |
| Control status | **Bench idle** |
| Expander off registers verified | **On** |
| Bench fault latched | **Off** |
| Board temperature | A numeric reading in °C, sampled every 30 seconds. Repeated temperature messages in the device log are expected. |

Once these readings appear, [install the dashboard card](dashboard.md). If a check fails, keep the setup USB-only and use the [diagnostic table](dashboard.md#troubleshooting).
