# Big Number Card - Continued

![GitHub Release](https://img.shields.io/github/v/release/sxdjt/bignumber-card-continued?style=for-the-badge)
[![AI Assisted](https://img.shields.io/badge/AI-Claude%20Code-AAAAAA.svg?style=for-the-badge)](https://claude.ai/code)
![GitHub License](https://img.shields.io/github/license/sxdjt/bignumber-card-continued?style=for-the-badge)

## About This Continuation

This is a community-maintained continuation of the original [bignumber-card](https://github.com/custom-cards/bignumber-card) by [@ciotlosm](https://github.com/ciotlosm). The original authors deserve full credit for the excellent foundation they created.

## Documentation

A simple card to display big numbers for sensors. It also supports severity levels as background.

<img width="1029" height="164" alt="Screenshot 2026-01-14 at 09 28 25" src="https://github.com/user-attachments/assets/a26b52f9-4164-459d-b32e-fd4feb2949ce" />

## Installation

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=sxdjt&repository=bignumber-card-continued)

## Configuration Options

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| type | string | **Required** | `custom:bignumber-card`
| entity | string | **Required** | `sensor.my_temperature`
| attribute | string | optional | the entity attribute you want to display e.g. `current_temperature`.  The entity state will be shown if not defined.
| background_color | string | `var(--card-background-color)` | Unfilled bar portion color. Can be a hex value, CSS color name (e.g. green), or HA variable
| card_padding | string | optional | Custom card padding (e.g., "20px 10px"). Allows independent height control
| display_attribute | string | optional | Attribute of `display_entity` to show instead of its state. See [Displaying a different entity](#displaying-a-different-entity)
| display_entity | string | optional | Entity whose value is shown as the card's text, instead of `entity`. `entity` still drives the progress bar, severity colors, and tap action. See [Displaying a different entity](#displaying-a-different-entity)
| fill_color | string | `var(--label-badge-blue)` (light theme), `#01579b` (dark theme) | Bar fill color. Can be a hex value, CSS color name (e.g. green), or HA variable. Example: `var(--label-badge-green)`
| from | string | `left` | Direction from where the bar will start filling: `left`, `right`, `top` or `bottom` (must have min/max specified)
| full_height | boolean | true | Fill the container height, with the text centered. Set `false` to size the card to its content: in a `picture-elements` card, or in a fixed-height grid cell where padding changes do not show. See [Card height](#card-height)
| hideunit | boolean | optional | hide the unit of measurement if set to true. If absent, unit of measurement will be shown
| max | number | optional | Maximum value. Must be specified if you added min. Values outside `min`/`max` are clamped, so the bar shows completely full above `max` and empty below `min`
| max_entity | string | optional | Entity whose value is used as the maximum, overriding `max`. Falls back to `max` if the entity is unavailable or non-numeric. See [Dynamic min/max](#dynamic-minmax)
| max_entity_attribute | string | optional | Attribute of `max_entity` to read instead of its state (e.g. `max_temp`). See [Dynamic min/max](#dynamic-minmax)
| min | number | optional | Minimum value. If specified you get bar display
| min_entity | string | optional | Entity whose value is used as the minimum, overriding `min`. Falls back to `min` if the entity is unavailable or non-numeric. See [Dynamic min/max](#dynamic-minmax)
| min_entity_attribute | string | optional | Attribute of `min_entity` to read instead of its state. See [Dynamic min/max](#dynamic-minmax)
| noneCardClass | string | optional | CSS class to add to the card when the value is not a number (e.g. `unavailable`). See [Handling None Values](#handling-none-values)
| noneString | string | optional | Text to show instead of the value when it is not a number
| noneValueClass | string | optional | CSS class to add to the value when it is not a number
| number_format | string | optional | Number format for this card, in place of the one in your Home Assistant profile: `comma_decimal` (`1,234,567.89`), `decimal_comma` (`1.234.567,89`), `space_comma` (`1 234 567,89`), `quote_decimal` (`1'234'567.89`), `none` (`1234567.89`), `language` (the profile language's format) or `system` (the browser's locale). Leave unset to follow the profile
| opacity | string | `0.7` | Opacity of the unit text (0 to 1)
| round | int | optional | Number of decimals to round to, 0-20 (values outside are clamped). If not present, do not round
| scale | string | 50px | Base scale for card: '50px'
| severity | list | optional | A list of severity objects. Items in list must be ascending based on 'value'
| tap_action | object | `{action: 'more-info'}` | Action to perform on tap. See Tap Action Object below
| text_color | string | `var(--primary-text-color)` | Text color. Can be a hex value, CSS color name (e.g. green), or HA variable. Example: `var(--secondary-text-color)`
| title | string | optional | Name to display on card
| title_font_size | string | optional | Custom font size for title (e.g., "14px", "1rem"). Overrides scale-based sizing
| unit | string | optional | Custom unit to display instead of entity's unit_of_measurement. Leave unset to use entity unit. Set to empty string "" to force no unit. Examples: "%", "pancakes/hour", "°F". The space before it comes from `unit_space`, so do not start the unit with a space
| unit_font_size | string | optional | Custom font size for unit of measurement (e.g., "20px", "1em"). Overrides default small-tag sizing
| unit_position | string | `right` | Position of the unit relative to the value: `right` (default, e.g., `5.06 kWh`) or `left` (e.g., `£5.06`)
| unit_space | boolean | true | Put a space between the value and a unit on the right, as Home Assistant does: a no-break space before most units (`5.06 kWh`), none before `°`, and before `%` only in languages that write one (`50%` in English, `50 %` in German). A unit on the left gets no space. Set `false` for no space (`5.06kWh`)
| use_grouping | boolean | true | Show thousands separators in the number format of your Home Assistant profile (e.g. `19,578`, `19.578`, `19'578`). Set `false` to suppress grouping and display the raw digits (e.g. `19578`)
| value_font_size | string | optional | Custom font size for value (e.g., "30px", "2rem"). Overrides scale-based sizing

#### Deprecated Option Names (Still Supported)

For backwards compatibility, the following option names still work but the new names above are preferred:

| Deprecated | Use Instead |
| ---------- | ----------- |
| color | text_color |
| bnStyle | fill_color |

### Severity Object

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| value | number | **Required** | Value until which to use this severity
| fill_color | string | card `fill_color` | Bar fill color. Can be a hex value, CSS color name (e.g. green), or HA variable. Example: `var(--label-badge-green)`
| background_color | string | card `background_color` | Unfilled bar portion color. Can be a hex value, CSS color name (e.g. green), or HA variable
| text_color | string | card `text_color` | Text color. Can be a hex value, CSS color name (e.g. green), or HA variable. Example: `var(--secondary-text-color)`

The deprecated names `bnStyle` and `color` also work in severity objects for backwards compatibility.

### Tap Action Object

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| action | string | `more-info` | Action type: `more-info`, `toggle`, `call-service`, `navigate`, `url`, `none`. `toggle` calls `<domain>.toggle` on the card's `entity`, so it only works when that entity can be toggled (e.g. a `fan` or `light`)
| confirmation | boolean or object | optional | Ask before running the action. `true` shows "Are you sure you want to run this action?"; `{ text: 'Run the pump?' }` shows your own text
| navigation_path | string | optional | Path to navigate to (e.g., `/lovelace/1`) when action is `navigate`
| service | string | optional | Service to call when action is `call-service` (e.g., `light.turn_on`)
| service_data | object | optional | Service data to pass when action is `call-service`
| url_path | string | optional | URL to open when action is `url`

### Notes

- Numbers use the number format set in your Home Assistant user profile (Profile -> Number format), the same as Home Assistant's own cards: `19,578.5`, `19.578,5`, `19 578,5` or `19'578.5`. With the "Use system locale" setting, or on Home Assistant releases without this setting, the browser's locale decides. `number_format` sets the format for one card
- Values that are not numbers are shown as Home Assistant shows them: enum states are translated (`finish` shows as `Finished`), `unavailable` and `unknown` are shown in your language, and timestamps are formatted. On Home Assistant releases without this formatting, the raw state is shown
- Font sizes can be customized independently from the `scale` parameter for better layout control
- Make sure you use ascending object values to have consistent behaviour
- Values are the upper limit until which that severity is applied
- Any color option accepts a hex value (`#00FF00`), a standard CSS color name (`green`), or a Home Assistant theme variable (`var(--label-badge-green)`). See the [CSS color names reference](https://htmlcolorcodes.com/color-names/)
- In the visual editor, every color field (including per-severity fill/text colors) has a swatch color picker next to the text input for quick visual selection

## Examples

### Basic Example with Severity

```yaml
- type: custom:bignumber-card
  title: Humidity
  entity: sensor.outside_humidity
  from: bottom
  min: 0
  max: 100
  hideunit: true
  text_color: '#000000'
  fill_color: var(--label-badge-blue)
  severity:
    - value: 70
      fill_color: var(--label-badge-green)
    - value: 90
      fill_color: var(--label-badge-yellow)
    - value: 100
      fill_color: var(--label-badge-red)
      text_color: '#FFFFFF'
```

### Custom Background Color Example

Control the unfilled bar portion color globally or per-severity:

```yaml
- type: custom:bignumber-card
  title: VOC Level
  entity: sensor.voc_index
  min: 0
  max: 300
  from: bottom
  hideunit: true
  background_color: '#222222'
  severity:
    - value: 50
      fill_color: var(--label-badge-green)
    - value: 150
      fill_color: var(--label-badge-yellow)
      text_color: '#FF0000'
      background_color: '#333333'
    - value: 200
      fill_color: var(--label-badge-orange)
    - value: 300
      fill_color: var(--label-badge-red)
      background_color: '#440000'
```

### Dynamic min/max

Instead of hard-coding `min` and `max`, you can drive either bound from another
entity so the progress bar rescales automatically as that entity changes.

- Use `max_entity` / `min_entity` to source a bound from another entity's **state**.
- Use `max_entity_attribute` / `min_entity_attribute` to read a numeric **attribute**
  of that entity instead of its state. This is useful when the value you want is not
  the state itself - for example a `climate` entity whose state is `heat` but which
  exposes `max_temp` and `min_temp` attributes, or a `number` / `input_number` helper
  that exposes `max` and `min` attributes.

An entity-sourced bound overrides the matching static value. If the referenced entity
is unavailable or its value is not numeric, the card falls back to the static `max` /
`min` (if provided); if there is no static fallback, the progress bar is simply not drawn.
The bar updates whenever the displayed entity or a referenced bound entity changes.

Source the maximum from another sensor's state, with a static fallback:

```yaml
- type: custom:bignumber-card
  title: Power Draw
  entity: sensor.current_power
  min: 0
  max: 3000                     # fallback if sensor.power_budget is unavailable
  max_entity: sensor.power_budget
  from: left
```

Source both bounds from attributes of a climate entity:

```yaml
- type: custom:bignumber-card
  title: Thermostat
  entity: climate.living_room
  attribute: current_temperature
  min_entity: climate.living_room
  min_entity_attribute: min_temp
  max_entity: climate.living_room
  max_entity_attribute: max_temp
  from: bottom
```

### Displaying a different entity

By default the card shows the value of `entity`, and that same value drives the progress
bar. `display_entity` separates the two: the card graphs `entity` but shows the value of
`display_entity` as its text. Use `display_attribute` to show an attribute of that entity
instead of its state.

This is for cases where the text you want is not a plain number - most commonly a template
helper that combines several values into one string. Because such a string is not numeric,
it cannot drive the progress bar itself, so the numeric sensor stays in `entity`.

`entity` keeps every other role: it supplies the progress bar value, the severity
thresholds, the unit fallback, the tap action target, and the None-state detection. Only
the displayed text comes from `display_entity`. If `display_entity` is unavailable or not
found, the card falls back to displaying `entity` so the number is still readable.

3D printer progress, showing `26 / 81` while the bar tracks the current layer
(requested by [@Scabattoir](https://github.com/Scabattoir) in issue #12):

```yaml
- type: custom:bignumber-card
  title: Layer
  entity: sensor.p1s_current_layer          # drives the progress bar
  display_entity: sensor.p1s_layer_fraction # shown as the text, e.g. "26 / 81"
  min: 0
  max_entity: sensor.p1s_total_layer_count
  hideunit: true
  from: left
```

The template helper behind `sensor.p1s_layer_fraction`:

```yaml
template:
  - sensor:
      - name: P1S Layer Fraction
        state: >-
          {{ states('sensor.p1s_current_layer') }} / {{ states('sensor.p1s_total_layer_count') }}
```

NOTE: `round` and `use_grouping` only apply to numeric values. A non-numeric display value
such as `26 / 81` is shown exactly as the entity reports it.

### Using card-mod to display cover/background images

The card renders an inner background layer to support progress bar gradients and theme compatibility.  To use background images in the card, set `background_color: transparent`.  

### Handling None Values

If your sensor may result in `None` (for instance if it is offline), you may wish to handle that separately. Here is an example, which uses [card-mod](https://github.com/thomasloven/lovelace-card-mod) to add special styling for the `None` case.

```yaml
- type: custom:bignumber-card
  title: Humidity
  entity: sensor.outside_humidity
  scale: 30px
  from: bottom
  min: 0
  max: 100
  text_color: '#000000'
  fill_color: var(--label-badge-blue)
  severity:
    - value: 70
      fill_color: var(--label-badge-green)
    - value: 90
      fill_color: var(--label-badge-yellow)
    - value: 100
      fill_color: var(--label-badge-red)
      text_color: '#FFFFFF'
  noneString: Offline
  noneCardClass: none-card-class
  noneValueClass: none-value-class
  style: |
    .none-card-class {
      background-color: yellow;
    }
    .none-value-class {
      font-size: 22px !important;
    }
```

### Custom Font Sizes Example

Customize font sizes independently from card scale:

```yaml
- type: custom:bignumber-card
  title: Temperature
  entity: sensor.living_room_temperature
  scale: 30px
  title_font_size: 12px
  value_font_size: 48px
  card_padding: 15px 10px
```

### Card height

Set `full_height: false` when the card sits in a fixed-height container (for example a
`layout-card` grid row) and you change its padding with `card_padding` or `card_mod`.
With the default `true`, the card fills the container and centers the text, so the
extra height hides the padding change.

### Picture Elements

When placing the card inside a `picture-elements` card, set `full_height: false`. A
`picture-elements` card positions each element absolutely over the image and gives it
no bounded height, so the card's default `height: 100%` would stretch it to the full
image height. Setting `full_height: false` sizes the card to its content instead.

Only card options (`scale`, `min`, `max`, `full_height`, ...) go at the element level;
the `style:` block is for CSS positioning only (`top`, `left`, ...).

```yaml
type: picture-elements
image: https://demo.home-assistant.io/stub_config/floorplan.png
elements:
  - type: custom:bignumber-card
    entity: sensor.tempest_humidity
    title: Luftfeuchtigkeit
    scale: 13px
    min: 0
    max: 100
    fill_color: var(--label-badge-blue)
    full_height: false
    style:
      top: 50%
      left: 32%
```

### Tap Action Examples

Show a fan's speed and toggle the fan on tap (`toggle` acts on the card's `entity`):

```yaml
- type: custom:bignumber-card
  title: Bedroom Fan
  entity: fan.bedroom
  attribute: percentage
  unit: '%'
  tap_action:
    action: toggle
```

Toggle a different entity, and ask first:

```yaml
- type: custom:bignumber-card
  title: Pool Temperature
  entity: sensor.pool_temperature
  tap_action:
    action: call-service
    service: switch.toggle
    service_data:
      entity_id: switch.pool_pump
    confirmation:
      text: Toggle the pool pump?
```

Navigate to another view:

```yaml
- type: custom:bignumber-card
  title: Temperature
  entity: sensor.outside_temperature
  tap_action:
    action: navigate
    navigation_path: /lovelace/climate
```

Call a service with data:

```yaml
- type: custom:bignumber-card
  title: Volume
  entity: sensor.media_volume
  tap_action:
    action: call-service
    service: media_player.volume_set
    service_data:
      entity_id: media_player.living_room
      volume_level: 0.5
```
## Contributing

Contributions are welcome! Please feel free to submit pull requests or [open an issue](https://github.com/sxdjt/bignumber-card-continued/issues) for bugs and feature requests.

## Credits

Original card created by [@ciotlosm](https://github.com/ciotlosm) and contributors to [custom-cards/bignumber-card](https://github.com/custom-cards/bignumber-card).

This continuation is maintained by the community to keep the card compatible with modern Home Assistant versions.

## License

This project is primarily licensed under the **MIT License**. 

However, to maintain compatibility with original contributions, it remains available under the **Apache License 2.0**. 

See the [LICENSE](LICENSE) file for full details.
