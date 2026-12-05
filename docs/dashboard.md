# Dashboard controls

The card gives each press and release its own event. The board grants a short preview while the button stays held. You can try it by touch, mouse, or keyboard.

## Install the card

1. Copy [smart-recliner-card.js](../dashboard/smart-recliner-card.js) to `/config/www/smart-recliner-card.js` on your Home Assistant host. If you create the `www` directory for the first time, restart Home Assistant to serve it.
2. In **Settings → Dashboards → Resources**, add `/local/smart-recliner-card.js` as a **JavaScript module**. Enable Advanced Mode in your user profile if Resources is hidden.
3. Reload the browser. Edit your dashboard, add a **Manual** card, and paste:

```yaml
type: custom:smart-recliner-card
node: smart_recliner
status_entity: sensor.smart_recliner_control_status
stop_entity: button.smart_recliner_stop
```

If your entity IDs differ, copy them from the ESPHome device page. For `node`, look up the reserve action in **Developer tools → Actions**. Use the text between `esphome.` and `_bench_reserve`.

## What to expect

| Gesture | Result |
| --- | --- |
| Hold Extend or Retract | Starts the corresponding direction preview if the board accepts the request. |
| Lift your finger, slide off the button, or release Enter/Space | Ends that gesture. Switching away from the page also cancels it. |
| Press Stop | Cancels the active preview, including one requested by another dashboard. A held handset input must return to neutral before another preview. |
| Lose contact with the board | Renewals cease. The board expires the preview. Start a fresh hold after reconnecting. |

The large status line comes from the board. The smaller message describes what the browser sent or received. **Stop sent** confirms the dashboard call. Check **Control status** and **Last stop reason** for the board’s response.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| “Custom element doesn’t exist” | Open the resource URL on your Home Assistant host. It should serve the JavaScript file. Check the module type and refresh the browser. |
| “Controller unavailable” | Check USB power, Wi-Fi and the ESPHome device page. Confirm the card’s status entity ID. |
| Preview refused or **Fault latched** | Inspect both handset inputs, both driver-enable feedback inputs, the driver fault input and the expander check. After the fault clears, release both inputs and press **Acknowledge bench fault**. |
| Stops while the button is still held | Read **Last stop reason**. A delayed renewal can expire the hold. A continuous preview also reaches a 12-second limit. Release and press again. |
| Expander check stays off | Check the board revision and USB-only setup. After correcting the cause, power-cycle the board to rerun expander initialization. |

[USB setup](getting-started.md) · [Hardware signals](hardware.md) · [Protocol and acceptance criteria](design.md)
