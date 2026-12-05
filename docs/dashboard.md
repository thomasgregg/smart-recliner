# Dashboard controls

Use the community **Button Card** for the two hold controls and Home Assistant’s built-in Button and Entities cards for Stop and status. Everything specific to the recliner lives in two YAML snippets. The USB bench firmware keeps the motor outputs off.

## Add the controls

1. Install [Button Card](https://github.com/custom-cards/button-card) through the Home Assistant Marketplace if needed. The template targets **v7.1.1**. If your dashboard already uses this version, reuse the existing resource.
2. On the dashboard where you want the controls, open **Edit dashboard → ⋮ → Raw configuration editor**. Merge [button-card-templates.yaml](../dashboard/button-card-templates.yaml) at the root, alongside `views:`. If you already have `button_card_templates:`, copy only the `recliner_hold:` entry under that key. Save.
3. On the same dashboard, choose **Add card → Manual** and paste [controls.yaml](../dashboard/controls.yaml). It adds Extend, Retract, Stop and two status rows.

For a YAML-managed dashboard, merge the same template into its root dashboard YAML and add the controls under the desired view’s cards list. Use the actual ESPHome entity IDs from your device page if they differ. Set the status entity in the template and in the example, and update the Stop entity in both places on the Stop button. If the action prefix differs, change `variables.node` to the text between `esphome.` and `_bench_reserve` in **Developer tools → Actions**.

**Migrating an earlier setup:** Replace each old `custom:smart-recliner-card` instance with the example above. Once all dashboards have migrated, remove the old `/local/smart-recliner-card.js` resource and its matching file from `www/`. Keep the shared Button Card resource used by other dashboards. The existing bench firmware works with this template.

## Try it on USB

| Gesture | Expected result |
| --- | --- |
| Hold Extend or Retract from **Bench idle** | **Control status** shows the corresponding dashboard direction preview. |
| Release, slide off the button or switch away from the page | The preview ends. A normal release appears in **Last stop reason** as **Dashboard released**. |
| Focus a direction button and hold Enter or Space | The corresponding preview lasts until key release or loss of focus, within the board’s time limits. |
| Tap Stop | The board cancels the active preview, including one requested from another dashboard. |
| Lose the connection | Renewals cease and the board expires the preview. Reconnecting requires a new press. |

Each button asks the board for a session, then answers its grants one at a time while the gesture is active. The firmware checks timing and ownership. Stop calls the global firmware button directly.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| “Custom element doesn’t exist: button-card” | Check the community Button Card installation and reload the dashboard. |
| “Button-card template … is missing” | Confirm `recliner_hold` is under the dashboard’s root `button_card_templates` key. |
| Holding a button does nothing | Check for **Bench idle**, the correct entity IDs and the ESPHome action prefix. A faulted or unavailable board rejects previews. |
| Preview stops early | Check **Last stop reason**. A delayed grant expires the hold. A continuous preview also reaches a 12-second limit. Release and press again. |
| **Fault latched** | Inspect both handset inputs, driver-enable feedback, the driver fault input and the expander check. After the fault clears, release both inputs and press **Acknowledge bench fault**. |
| Expander check stays off | Check the board revision and USB-only setup. After correcting the cause, power-cycle the board to rerun expander initialization. |

[USB setup](getting-started.md) · [Hardware signals](hardware.md) · [Protocol and acceptance criteria](design.md)
