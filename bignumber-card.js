console.info(
  `%c BIGNUMBER-CARD-CONTINUED %c 2026.12.29-beta.1 `,
  'color: black; background: #F2720C; font-weight: 600;',
  'color: black; background: #00a5c9; font-weight: 600;'
);

class BigNumberCard extends HTMLElement {
  // Default fill. --label-badge-blue (#039be5) gives 6.0:1 under HA's light-mode text
  // but only 2.4:1 under dark-mode text (#e1e1e1), so dark mode uses a darker blue (5.7:1).
  _DEFAULT_STYLE(){return this._hass?.themes?.darkMode ? '#01579b' : 'var(--label-badge-blue)';}
  _DEFAULT_COLOR(){return 'var(--primary-text-color)';}

  static getConfigElement() {
    return document.createElement('bignumber-card-editor');
  }

  static getStubConfig(hass) {
    const entity = hass
      ? Object.keys(hass.states).find((id) => id.startsWith('sensor.'))
      : undefined;
    return {
      entity: entity || '',
      title: '',
      scale: '50px'
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }
  setConfig(config) {
    if (!config.entity) {
      throw new Error('Please define an entity');
    }

    const root = this.shadowRoot;
    if (root.lastChild) root.removeChild(root.lastChild);
    const cardConfig = Object.assign({}, config);
    if (!cardConfig.scale) cardConfig.scale = "50px";
    if (!cardConfig.from) cardConfig.from = "left";
    // 0.7 keeps the unit visibly de-emphasized while meeting 3:1 (large text) on the
    // default progress-bar fill; 0.5 was 2.5:1
    // == null, not !opacity: 0 is a valid opacity
    if (cardConfig.opacity == null || cardConfig.opacity === '') cardConfig.opacity = "0.7";
    if (!cardConfig.noneString) cardConfig.noneString = null;
    if (!cardConfig.noneCardClass) cardConfig.noneCardClass = null;
    if (!cardConfig.noneValueClass) cardConfig.noneValueClass = null;

    // NEW: Custom unit support
    // Allows overriding entity's unit_of_measurement for display
    // If undefined, falls back to entity attribute (original behavior)
    if (cardConfig.unit === undefined) cardConfig.unit = null;

    // NEW: Display entity support (issue #12)
    // Renders the text of a different entity than the one driving the progress bar,
    // so the card can graph a numeric sensor while displaying, for example, a template
    // helper that combines several values into one string ("26 / 81").
    // The primary `entity` keeps every other role: bar value, severity thresholds,
    // tap target, and None-state detection.
    // Defaults to null, which renders the primary entity as before.
    if (!cardConfig.display_entity) cardConfig.display_entity = null;
    if (!cardConfig.display_attribute) cardConfig.display_attribute = null;

    // Unit position: "right" (default) places unit after value, "left" places it before
    // Useful for currency symbols (e.g. £5.06 instead of 5.06£)
    if (!cardConfig.unit_position) cardConfig.unit_position = "right";

    // NEW: Custom font size support (PR #47 - issue #39)
    // Allows independent control of title and value font sizes separate from scale parameter
    // Defaults to null to maintain backwards compatibility with scale-based sizing
    if (!cardConfig.title_font_size) cardConfig.title_font_size = null;
    if (!cardConfig.value_font_size) cardConfig.value_font_size = null;

    // NEW: Custom card padding support (PR #47 - issue #39)
    // Decouples card height from font sizes for better layout control
    // Defaults to null to maintain backwards compatibility with scale-based padding
    if (!cardConfig.card_padding) cardConfig.card_padding = null;

    // NEW: Unit font size control (issue #8)
    // Overrides the default <small> tag sizing for the unit of measurement
    // Defaults to null (browser default for <small>, typically 0.83em of the value size)
    if (!cardConfig.unit_font_size) cardConfig.unit_font_size = null;

    // Standardized color option names with backwards compatibility
    // fill_color: Bar fill color (new name for bnStyle)
    // text_color: Text color (new name for color)
    // background_color: Unfilled bar portion color
    // Old names (bnStyle, color) still work for backwards compatibility
    if (!cardConfig.fill_color) cardConfig.fill_color = null;
    if (!cardConfig.text_color) cardConfig.text_color = null;
    if (!cardConfig.background_color) cardConfig.background_color = null;

    // NEW: Fill container height toggle (issue #13)
    // Default true keeps the height:100% fill behavior needed in sections/grid view.
    // Set false to size the card to its content, required when placed in a
    // picture-elements card (which has no bounded parent height, so height:100%
    // would otherwise stretch the card to the full image height).
    if (cardConfig.full_height === undefined) cardConfig.full_height = true;

    // NEW: Tap action support (PR #48 - issue #41)
    // Defaults to more-info to maintain backwards compatibility with existing behavior
    if (!cardConfig.tap_action) {
      cardConfig.tap_action = { action: 'more-info' };
    }

    this.isNoneConfig = Boolean(cardConfig.noneString || cardConfig.noneCardClass || cardConfig.noneValueClass)

    const card = document.createElement('ha-card');
    // Gradient background is on a separate div, not on ha-card itself.
    // Some themes (e.g. Frosted Glass via card-mod) set ha-card { background: transparent }
    // asynchronously, which would wipe out a gradient placed directly on ha-card.
    // Using an inner div means the gradient is unaffected by theme background overrides.
    const bg = document.createElement('div');
    bg.id = "bg";
    const content = document.createElement('div');
    content.id = "value"
    const title = document.createElement('div');
    title.id = "title"
    title.textContent = cardConfig.title;

    // NEW: Calculate font sizes and padding with user overrides (PR #47 - issue #39)
    // If user provides custom values, use them; otherwise fall back to scale-based defaults
    // This allows users to set small card heights with large fonts, or vice versa
    const valueFontSize = cardConfig.value_font_size || 'calc(var(--base-unit) * 1.3)';
    const titleFontSize = cardConfig.title_font_size || 'calc(var(--base-unit) * 0.5)';
    const cardPadding = cardConfig.card_padding || 'calc(var(--base-unit)*0.6) calc(var(--base-unit)*0.3)';

    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block;
        height: ${cardConfig.full_height ? '100%' : 'auto'};
      }
      ha-card {
        text-align: center;
        position: relative;
        overflow: hidden;
        height: ${cardConfig.full_height ? '100%' : 'auto'};
        display: flex;
        flex-direction: column;
        justify-content: center;
        --bignumber-text-color: ${this._getTextColor(null, cardConfig)};
        --bignumber-fill-color: ${this._getFillColor(null, cardConfig)};
        --bignumber-background-color: ${this._getBackgroundColor(null, cardConfig)};
        --bignumber-percent: 100%;
        --bignumber-direction: ${cardConfig.from};
        --base-unit: ${cardConfig.scale};
        padding: ${cardPadding};
      }
      #bg {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        border-radius: inherit;
        background: linear-gradient(to var(--bignumber-direction), var(--bignumber-background-color) var(--bignumber-percent), var(--bignumber-fill-color) var(--bignumber-percent));
      }
      #value {
        font-size: ${valueFontSize};
        line-height: ${valueFontSize};
        color: var(--bignumber-text-color);
        position: relative;
        z-index: 1;
      }
      #value small{opacity: ${cardConfig.opacity}${cardConfig.unit_font_size ? `; font-size: ${cardConfig.unit_font_size}` : ''}}
      ha-card[role='button'] {
        cursor: pointer;
      }
      ha-card:focus-visible {
        outline: 2px solid var(--primary-text-color);
        outline-offset: 2px;
      }
      #title {
        font-size: ${titleFontSize};
        line-height: ${titleFontSize};
        color: var(--bignumber-text-color);
        position: relative;
        z-index: 1;
      }
    `;
    card.appendChild(bg);
    card.appendChild(content);
    card.appendChild(title);
    card.appendChild(style);

    // NEW: Handle tap actions (PR #48 - issue #41)
    // Replaces hardcoded more-info with configurable tap action handler
    card.addEventListener('click', event => {
      this._handleTapAction(cardConfig.tap_action, cardConfig.entity);
    });

    // Keyboard access to the tap action: the card is focusable and acts as a
    // button (its name comes from the title and value) unless the action is none
    if (cardConfig.tap_action.action !== 'none') {
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          // A held key auto-repeats keydown; run the action once per press
          if (event.repeat) return;
          this._handleTapAction(cardConfig.tap_action, cardConfig.entity);
        }
      });
    }

    root.appendChild(card);
    this._config = cardConfig;

    // The card was just rebuilt empty. Forget what set hass last painted, or an
    // unchanged state would skip the repaint and leave the new card blank until the
    // entity changes (HA calls setConfig on the existing card when an edit is saved).
    // A fresh Symbol never equals a real state, attribute value or bound.
    this._entityState = this._displayState = this._min = this._max = this._darkMode
      = this._locale = this._formatEntityState = Symbol('unpainted');
    if (this._hass) this.hass = this._hass;
  }

  // Every caller passes a detail and wants a bubbling, composed, non-cancelable event
  _fire(type, detail) {
    const event = new Event(type, { bubbles: true, cancelable: false, composed: true });
    event.detail = detail;
    this.shadowRoot.dispatchEvent(event);
    return event;
  }

  // NEW: Handle tap actions (PR #48 - issue #41)
  // Implements standard Home Assistant tap action behaviors:
  // - more-info: Show entity history popup (default)
  // - toggle: Toggle the entity state
  // - call-service: Call a Home Assistant service
  // - navigate: Navigate to a Lovelace view
  // - url: Open an external URL
  // - none: Do nothing (disable tap action)
  // Optional `confirmation` (true, or { text: '...' }) gates the action
  // behind HA's native confirmation dialog (issue #16).
  _handleTapAction(actionConfig, entityId) {
    if (!actionConfig || actionConfig.action === 'none') {
      return;
    }

    if (actionConfig.confirmation) {
      this._confirmAction(actionConfig.confirmation, () => {
        this._executeTapAction(actionConfig, entityId);
      });
      return;
    }

    this._executeTapAction(actionConfig, entityId);
  }

  // NEW: Confirm before running a tap action (issue #16).
  // Uses the native browser confirm() dialog rather than HA's internal
  // dialog-box element: dialog-box is lazy-loaded by HA's frontend via a
  // webpack chunk path that isn't exposed to third-party cards, so it is
  // only available if something else in the session has already loaded it.
  // Firing 'show-dialog' for it without that guarantee throws "Unknown
  // dialog type loaded" (confirmed against a live HA instance). confirm()
  // always works, with no dependency on HA's internal loading state.
  _confirmAction(confirmation, onConfirm) {
    const text = (confirmation && typeof confirmation === 'object' && confirmation.text)
      || 'Are you sure you want to run this action?';

    if (window.confirm(text)) {
      onConfirm();
    }
  }

  _executeTapAction(actionConfig, entityId) {
    switch (actionConfig.action) {
      case 'more-info':
        this._fire('hass-more-info', { entityId: entityId });
        break;

      case 'toggle':
        this._toggleEntity(entityId);
        break;

      case 'call-service':
        if (actionConfig.service) {
          this._callService(actionConfig.service, actionConfig.service_data);
        }
        break;

      case 'navigate':
        if (actionConfig.navigation_path) {
          window.history.pushState(null, '', actionConfig.navigation_path);
          this._fire('location-changed', { replace: false });
        }
        break;

      case 'url':
        if (actionConfig.url_path) {
          window.open(actionConfig.url_path);
        }
        break;

      default:
        // Fall back to more-info for unknown actions
        this._fire('hass-more-info', { entityId: entityId });
    }
  }

  // NEW: Toggle entity helper (PR #48 - issue #41)
  // Calls the appropriate toggle service based on entity domain
  _toggleEntity(entityId) {
    const domain = entityId.split('.')[0];
    this._callService(`${domain}.toggle`, { entity_id: entityId });
  }

  // NEW: Call service helper (PR #48 - issue #41)
  // Calls hass.callService() directly (issue #16) - the legacy
  // hass-call-service bubbling event this used to fire is no longer
  // listened for by current Home Assistant frontends, so toggle/call-service
  // tap actions silently did nothing.
  _callService(service, serviceData) {
    if (!this._hass) {
      console.warn('BigNumberCard: hass not available yet, cannot call service');
      return;
    }
    const [domain, serviceAction] = service.split('.');
    this._hass.callService(domain, serviceAction, serviceData || {});
  }

  _computeSeverity(stateValue, sections) {
    if (stateValue === undefined || stateValue === null) return;
    const numberValue = Number(stateValue);
    for (const section of sections) {
      if (numberValue <= section.value) return section;
    }
  }

  _getTextColor(entityState, config) {
    if (config.severity) {
      const severity = this._computeSeverity(entityState, config.severity);
      // Check new name first, fall back to old name for backwards compatibility
      if (severity && (severity.text_color || severity.color)) {
        return severity.text_color || severity.color;
      }
    }
    // Check new name first, fall back to old name for backwards compatibility
    if (config.text_color || config.color) {
      return config.text_color || config.color;
    }
    return this._DEFAULT_COLOR();
  }

  _getFillColor(entityState, config) {
    if (config.severity) {
      const severity = this._computeSeverity(entityState, config.severity);
      // Check new name first, fall back to old name (bnStyle) for backwards compatibility
      if (severity && (severity.fill_color || severity.bnStyle)) {
        return severity.fill_color || severity.bnStyle;
      }
    }
    // Check new name first, fall back to old name (bnStyle) for backwards compatibility
    if (config.fill_color || config.bnStyle) {
      return config.fill_color || config.bnStyle;
    }
    return this._DEFAULT_STYLE();
  }

  _getBackgroundColor(entityState, config) {
    if (config.severity) {
      const severity = this._computeSeverity(entityState, config.severity);
      if (severity && severity.background_color) return severity.background_color;
    }
    if (config.background_color) return config.background_color;
    return 'var(--card-background-color)';
  }

  // Convert a value into the gradient stop position for the progress bar.
  // The CSS contract is inverted: 100% is an empty bar, 0% is a completely full one.
  _translatePercent(value, min, max) {
    const rawPercent = 100 - 100 * (value - min) / (max - min);
    // Guard against NaN, which the clamp below cannot fix - Math.min(100, Math.max(0,
    // NaN)) is still NaN. Two routes reach it: a non-numeric state such as "unavailable",
    // and a collapsed range where min equals max AND the value sits exactly on that
    // bound, making the division 0 / 0. The property would then be written as "NaN%",
    // which is not a valid <percentage>, so the gradient is invalid at computed-value
    // time and the browser discards it - the card paints with no bar at all. Falling
    // back to 100 renders an empty bar, matching the under-min convention below.
    // Only NaN is caught here, not every non-finite value: a collapsed range with the
    // value off the bound divides by zero to +/-Infinity, which the clamp already turns
    // into the correct empty (under) or full (over) bar. Issue #15.
    if (Number.isNaN(rawPercent)) return 100;
    // Clamp into 0-100. Without this, a value outside min/max produces a wildly
    // out-of-range stop position (max: 1 with a state of 170 gives -16900%). WebKit
    // refuses to render that and discards the whole gradient, so the card paints with
    // no color at all on iOS, while Blink/Gecko tolerate it and look correct.
    // Clamping leaves the visual result identical (over max = full, under min = empty)
    // but keeps the stop inside the range every engine renders. Upstream issue #7.
    return Math.min(100, Math.max(0, rawPercent));
  }

  // NEW: Resolve a dynamic progress-bar bound (issue #12).
  // A bound (min or max) can be a static number OR sourced from another entity.
  // - boundEntityId: if set, the number is read from that entity.
  // - boundAttribute: if set, read that attribute of boundEntityId instead of its state
  //   (e.g. a climate entity's max_temp attribute, since its state is "heat", not a number).
  // Precedence: a valid numeric value from the referenced entity wins; otherwise fall
  // back to the static value. Returns a Number, or undefined if nothing usable is
  // configured (undefined disables the bar, matching the original behavior).
  _resolveBound(hass, staticValue, boundEntityId, boundAttribute) {
    if (boundEntityId) {
      const boundEntity = hass.states[boundEntityId];
      if (boundEntity) {
        const raw = boundAttribute ? boundEntity.attributes[boundAttribute] : boundEntity.state;
        const numeric = Number(raw);
        if (!isNaN(numeric)) return numeric;
      }
      // Referenced entity is missing or non-numeric: fall through to the static fallback.
    }
    if (staticValue !== undefined && staticValue !== null) {
      const numericStatic = Number(staticValue);
      if (!isNaN(numericStatic)) return numericStatic;
    }
    return undefined;
  }

  // The Intl locale for the number format in the user's HA profile (issue #18). Mirrors
  // numberFormatToLocale() in HA's frontend (src/common/number/format_number.ts), so the
  // card writes numbers the way HA's own cards do. undefined means the browser's locale:
  // the "system" format, and HA releases whose hass has no locale object.
  _numberLocale(locale) {
    switch (locale?.number_format) {
      case 'comma_decimal': return ['en-US', 'en']; // 1,234,567.89
      case 'decimal_comma': return ['de', 'es', 'it']; // 1.234.567,89
      case 'space_comma': return ['fr', 'sv', 'cs']; // 1 234 567,89
      case 'quote_decimal': return ['de-CH']; // 1'234'567.89
      case 'none': return 'en-US'; // grouping is turned off in _formatNumber
      case 'system': return undefined;
      default: return locale?.language;
    }
  }

  // The profile locale with the card's own number_format, if set, in place of the
  // profile's. Works without hass.locale too: every format but "language" names its locale.
  _numberFormatLocale(locale, config) {
    return config.number_format ? { ...locale, number_format: config.number_format } : locale;
  }

  // NEW: Format numbers with locale-aware thousands separators (PR #46 - issue #45)
  // Uses the number format from the HA profile (issue #18), falling back to the browser
  // locale. Respects config.round setting for decimal precision
  // Only called with a value that Number() accepts; set hass sends the rest to
  // _formatNonNumeric. Number(), not parseFloat(), so "2:13 PM" is not a number
  // (parseFloat stops at the first non-numeric char and returns a partial value).
  _formatNumber(value, config, locale) {
    const numValue = Number(value);

    const options = {};
    if (config.use_grouping === false || locale?.number_format === 'none') {
      options.useGrouping = false;
    }
    // toFixed() throws a RangeError outside 0-100 digits, which stopped set hass from
    // updating the card. Clamp to 0-20 (the editor's range); ignore a non-number.
    let digits = null;
    if (config.round != null && config.round !== '') {
      const requested = Math.trunc(Number(config.round));
      if (!Number.isNaN(requested)) digits = Math.min(20, Math.max(0, requested));
    }
    if (digits !== null) {
      options.minimumFractionDigits = digits;
      options.maximumFractionDigits = digits;
    }

    // Pre-round so we can eliminate negative zero before formatting.
    // toLocaleString can produce "-0" when a negative value rounds to zero (e.g. -0.4 with round:0).
    const roundedValue = digits !== null
      ? parseFloat(numValue.toFixed(digits))
      : numValue;

    // Object.is(-0, 0) is false, so this specifically targets -0 only.
    const normalizedValue = Object.is(roundedValue, -0) ? 0 : roundedValue;

    // An invalid language tag makes toLocaleString throw a RangeError, which would stop
    // set hass updating the card. Fall back to the browser locale.
    try {
      return normalizedValue.toLocaleString(this._numberLocale(locale), options);
    } catch (e) {
      return normalizedValue.toLocaleString(undefined, options);
    }
  }

  // Text shown for a value that is not a number (issue #19): HA's own display text, as in
  // its entity cards. Enum states are translated ("finish" -> "Finished"), unavailable and
  // unknown are localized, timestamps are formatted. HA releases without these formatters,
  // or a formatter that throws, show the raw value as before.
  _formatNonNumeric(hass, source, attribute, value) {
    // A missing attribute shows as before; HA's formatter would read it again and guess
    if (value === undefined) return value;
    try {
      if (attribute) {
        if (typeof hass.formatEntityAttributeValue === 'function') {
          return hass.formatEntityAttributeValue(source, attribute, value);
        }
      } else if (typeof hass.formatEntityState === 'function') {
        return hass.formatEntityState(source, value);
      }
    } catch (e) {
      console.warn('BigNumberCard: could not format state', e);
    }
    return value;
  }

  // Separator between the value and its unit, as HA's frontend writes it (blankBeforeUnit
  // and blankBeforePercent in src/common/translations/): none before "°", a no-break space
  // before "%" only in the languages that write one, a no-break space before any other unit.
  _blankBeforeUnit(unit, locale) {
    if (unit === '°') return '';
    if (locale && unit === '%') {
      return ['cs', 'de', 'fi', 'fr', 'sk', 'sv'].includes(locale.language) ? '\u00A0' : '';
    }
    return '\u00A0';
  }

  set hass(hass) {
    // NEW: Retain the live hass reference so tap actions can call
    // hass.callService() directly instead of the legacy hass-call-service
    // bubbling event, which current Home Assistant frontends no longer
    // listen for (issue #16).
    this._hass = hass;

    const config = this._config;
    const root = this.shadowRoot;

    // Check if entity exists to prevent crashes
    const entity = hass.states[config.entity];
    if (!entity) {
      console.warn(`BigNumberCard: Entity ${config.entity} not found`);
      return;
    }

    const entityState = config.attribute
      ? entity.attributes[config.attribute]
      : entity.state;

    // NEW: Resolve the text shown as the big number (issue #12).
    // Defaults to the primary entity, so configs without display_entity are unchanged.
    // A configured-but-missing display entity degrades to the primary entity rather than
    // blanking the card - showing the raw number is more useful than showing nothing.
    let displayState = entityState;
    let displaySource = entity;
    let displayAttribute = config.attribute;
    if (config.display_entity) {
      const configuredDisplay = hass.states[config.display_entity];
      if (configuredDisplay) {
        displaySource = configuredDisplay;
        displayAttribute = config.display_attribute;
        displayState = config.display_attribute
          ? configuredDisplay.attributes[config.display_attribute]
          : configuredDisplay.state;
      } else {
        console.warn(`BigNumberCard: Display entity ${config.display_entity} not found`);
      }
    }

    // NEW: Support custom unit override
    // Priority: config.unit (if defined) → displaySource.attributes.unit_of_measurement → empty string
    // Reads from displaySource because the unit annotates the number actually shown.
    const measurement = config.unit !== null ? config.unit : (displaySource.attributes.unit_of_measurement || "");

    // NEW: Resolve possibly-dynamic bounds every update (issue #12).
    // These may be sourced from another entity, so they are re-read on each hass
    // update rather than taken from the static config once.
    const min = this._resolveBound(hass, config.min, config.min_entity, config.min_entity_attribute);
    const max = this._resolveBound(hass, config.max, config.max_entity, config.max_entity_attribute);

    // The progress bar must react to a change in EITHER the displayed value or the
    // resolved bounds. A dynamic max/min entity can change while the displayed
    // entity's state is unchanged, so this is guarded independently of the
    // entityState check below (which gates color/text updates that only depend on state).
    if (entityState !== this._entityState || min !== this._min || max !== this._max) {
      if (min !== undefined && max !== undefined) {
        root.querySelector("ha-card").style.setProperty('--bignumber-percent', `${this._translatePercent(entityState, min, max)}%`);
      }
      this._min = min;
      this._max = max;
    }

    // The displayed text must repaint when EITHER the primary entity or the display
    // entity changes. A display_entity can update while the primary is unchanged (and
    // vice versa), so both are tracked. Colors are rewritten on a display-only change
    // too; setProperty with an unchanged value is cheap, and this keeps the update in
    // one block rather than splitting it. A light/dark mode switch also repaints,
    // because the default fill color depends on it.
    // A new locale (number format or language) or new formatters also repaint: HA replaces
    // hass.locale when the profile changes, and hass.formatEntityState when its inputs
    // change, for example when translations finish loading after the card first painted.
    const darkMode = Boolean(hass.themes?.darkMode);
    if (entityState !== this._entityState || displayState !== this._displayState || darkMode !== this._darkMode
      || hass.locale !== this._locale || hass.formatEntityState !== this._formatEntityState) {
      root.querySelector("ha-card").style.setProperty('--bignumber-fill-color', `${this._getFillColor(entityState, config)}`);
      root.querySelector("ha-card").style.setProperty('--bignumber-text-color', `${this._getTextColor(entityState, config)}`);
      root.querySelector("ha-card").style.setProperty('--bignumber-background-color', `${this._getBackgroundColor(entityState, config)}`);
      this._entityState = entityState
      this._displayState = displayState
      this._darkMode = darkMode
      this._locale = hass.locale
      this._formatEntityState = hass.formatEntityState
      // NEW: Use locale-aware formatting (PR #46 - issue #45)
      // None detection stays on the PRIMARY entity: a display template producing
      // "unavailable / unavailable" is non-numeric even when the primary sensor is fine.
      const numValue = parseFloat(entityState);
      let value = isNaN(Number(displayState))
        ? this._formatNonNumeric(hass, displaySource, displayAttribute, displayState)
        : this._formatNumber(displayState, config, this._numberFormatLocale(hass.locale, config));
      // Built from text nodes, never innerHTML: the value can be any entity state (a
      // display_entity template, an MQTT sensor) and the unit comes from the entity too
      if (config.hideunit==true)
        { root.getElementById("value").textContent = `${value}`; }
      else {
        const unitEl = document.createElement('small');
        unitEl.textContent = measurement;
        // Space after the value as HA writes it (issue #18). Left of the value (a currency
        // symbol such as £5.06) stays without one: HA has no unit before a value.
        const gap = measurement && config.unit_space !== false ? this._blankBeforeUnit(measurement, hass.locale) : '';
        const parts = config.unit_position === 'left' ? [unitEl, `${value}`] : [`${value}${gap}`, unitEl];
        root.getElementById("value").replaceChildren(...parts);
      }
      if (this.isNoneConfig){
        // NEW: Fixed None detection bug - check numeric value instead of formatted string (PR #46)
        if (isNaN(numValue)) {
          if (config.noneString) {
            root.getElementById("value").textContent = config.noneString;
          }
          if (config.noneCardClass) {
            root.querySelector("ha-card").classList.add(config.noneCardClass)
          }
          if (config.noneValueClass) {
            root.getElementById("value").classList.add(config.noneValueClass)
          }
        } else {
          root.querySelector("ha-card").classList.remove(config.noneCardClass)
          root.getElementById("value").classList.remove(config.noneValueClass)
        }
      }
    }
    root.lastChild.hass = hass;
  }

  getCardSize() {
    return 1;
  }

  // Sections view (grid layout) sizing - 12-column grid system. rows: 'auto' makes the card
  // exactly as tall as its content; a fixed 2 rows (about 120px) cut off the value and the
  // title once a long title wrapped in a narrow slot (guide D7)
  getGridOptions() {
    return {
      rows: 'auto',
      columns: 6,
      min_columns: 3,
    };
  }
}

// A number field's value for the config, or undefined to remove the key. HA's number
// selector sends undefined when a field is cleared (not ''), and Number(undefined) is NaN,
// which saved as `.nan` in the YAML; null would become 0.
function editorNumber(value) {
  if (value === '' || value === null || value === undefined) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

// Visual Editor for Big Number Card
// Uses ha-selector for text/number inputs and ha-selector for entity/select only
class BigNumberCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._rendered = false;
    // True while render() is running and immediately after, until the next
    // animation frame. Guards against spurious 'change' events that some
    // browsers fire on native <select> elements when they are first connected
    // to a shadow DOM - which would otherwise trigger _fireConfigChanged().
    this._initializing = false;
  }

  setConfig(config) {
    this._config = { ...config };
    // HA hands every config-changed back through setConfig; rebuilding then would destroy
    // the focused field. Rebuild only for a config the editor did not produce itself,
    // such as a YAML edit (HA calls setConfig on this same element).
    const incoming = JSON.stringify(this._config);
    if (!this._rendered || incoming !== this._lastFired) {
      this.render();
      this._rendered = true;
    }
    this._lastFired = incoming;
  }

  set hass(hass) {
    this._hass = hass;
    // Update all ha-selector elements (entity picker, text, number) with hass reference
    this.shadowRoot?.querySelectorAll('ha-selector').forEach(s => {
      s.hass = hass;
    });
  }

  _fireConfigChanged() {
    // Blocked during render() initialization to prevent spurious events
    // from native <select> DOM connection from polluting the config stream.
    if (this._initializing) return;
    this._lastFired = JSON.stringify(this._config);
    const event = new CustomEvent('config-changed', {
      bubbles: true,
      composed: true,
      detail: { config: this._config }
    });
    this.dispatchEvent(event);
  }

  _valueChanged(field, value) {
    if (field.startsWith('tap_action.')) {
      const subField = field.replace('tap_action.', '');
      const newTapAction = { ...(this._config.tap_action || { action: 'more-info' }) };
      let rerender = false;

      // NEW: confirmation is bool-or-{text}, not a flat field (issue #16)
      if (subField === 'confirmation') {
        if (value) {
          newTapAction.confirmation = true;
        } else {
          delete newTapAction.confirmation;
        }
        rerender = true;
      } else if (subField === 'confirmation_text') {
        if (value) {
          newTapAction.confirmation = { text: value };
        } else if (newTapAction.confirmation) {
          newTapAction.confirmation = true;
        }
      } else if (value === '' || value === undefined) {
        delete newTapAction[subField];
      } else {
        newTapAction[subField] = value;
      }
      this._config = { ...this._config, tap_action: newTapAction };
      // Re-render only for action type / confirmation toggle changes
      // (shows/hides conditional fields)
      if (subField === 'action') rerender = true;
      if (rerender) {
        const openPanels = [...this.shadowRoot.querySelectorAll('ha-expansion-panel')]
          .filter(panel => panel.expanded)
          .map(panel => panel.header);
        this._rendered = false;
        this.render();
        this._rendered = true;
        // render() sets _initializing=true to suppress spurious select events,
        // but this config change is a real user action - fire it unconditionally.
        this._initializing = false;
        // render() rebuilt the whole editor: reopen the panels that were open and put
        // focus back on the control that changed, instead of the top of the dialog
        const reopened = [...this.shadowRoot.querySelectorAll('ha-expansion-panel')]
          .filter(panel => openPanels.includes(panel.header));
        reopened.forEach(panel => { panel.expanded = true; });
        // focus() is ignored until the reopened panel has rendered its content
        Promise.all(reopened.map(panel => panel.updateComplete)).then(() => {
          this.shadowRoot.querySelector(`[data-field="${field}"]`)?.focus();
        });
      }
    } else {
      const newConfig = { ...this._config };
      if (value === '' || value === undefined) {
        delete newConfig[field];
      } else {
        newConfig[field] = value;
      }
      // The color fields show a deprecated key's value when the new key is unset. Once
      // edited, drop the deprecated key, or it stays in the config and comes back as
      // soon as the new field is cleared (same as the severity rows do).
      const deprecated = { text_color: 'color', fill_color: 'bnStyle' }[field];
      if (deprecated) delete newConfig[deprecated];
      this._config = newConfig;
    }
    this._fireConfigChanged();
  }

  _createTextfield(field, label, value, helperText, type = 'text', limits = {}) {
    const container = document.createElement('div');
    container.className = 'field';

    const selector = document.createElement('ha-selector');
    selector.hass = this._hass;
    // ha-selector marks fields required (label asterisk) unless told otherwise
    selector.required = false;
    selector.label = label;
    if (helperText) selector.helper = helperText;
    if (type === 'number') {
      selector.selector = { number: { mode: 'box', step: 1, ...limits } };
    } else {
      selector.selector = { text: {} };
    }
    selector.value = value ?? '';
    selector.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      const newValue = type === 'number' ? editorNumber(e.detail.value) : e.detail.value;
      this._valueChanged(field, newValue);
    });

    container.appendChild(selector);
    return container;
  }

  // Resolve any CSS color string (named color like "green", hex, rgb(), or a
  // theme var()) to a "#rrggbb" hex value suitable for <input type="color">.
  // Returns null when the browser cannot resolve it to a concrete color
  // (e.g. an invalid string, or a var() whose theme variable is not defined in
  // this context). Callers should leave the swatch at its default when null.
  _resolveColorToHex(value) {
    if (!value) return null;
    // Use a detached probe element to let the browser normalize the color.
    // It must be attached to the document so that var(--...) theme tokens
    // defined on :root have a chance to resolve.
    const probe = document.createElement('div');
    probe.style.color = '';
    probe.style.color = value;
    // If the browser rejected the value, style.color stays empty.
    if (!probe.style.color) return null;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color; // e.g. "rgb(0, 128, 0)"
    document.body.removeChild(probe);
    const match = computed.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!match) return null;
    const toHex = (component) => Number(component).toString(16).padStart(2, '0');
    return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`;
  }

  // Build a combined color input: a text field (the source of truth, which
  // accepts hex, CSS color names like "green", or var(--token)) paired with a
  // native color-picker swatch for quick visual selection. Picking from the
  // swatch writes a hex value; typing a resolvable color updates the swatch.
  // onChange(value) is called with the new string value on either interaction.
  // pickerLabel names the swatch for screen readers; pass a unique one when the
  // same visible label repeats (e.g. per severity row).
  _createColorInput(label, value, onChange, pickerLabel = `${label} picker`) {
    const wrapper = document.createElement('div');

    const container = document.createElement('div');
    container.className = 'color-input';

    const selector = document.createElement('ha-selector');
    selector.hass = this._hass;
    // ha-selector marks fields required (label asterisk) unless told otherwise
    selector.required = false;
    selector.label = label;
    selector.selector = { text: {} };
    selector.value = value ?? '';

    const swatch = document.createElement('input');
    swatch.type = 'color';
    swatch.className = 'color-swatch';
    swatch.title = 'Pick a color';
    swatch.setAttribute('aria-label', pickerLabel);
    const initialHex = this._resolveColorToHex(value);
    if (initialHex) swatch.value = initialHex;

    // Live region exists from the start so screen readers announce the error
    // when it appears; it is empty while the value is valid or blank.
    const error = document.createElement('div');
    error.className = 'error-text';
    error.setAttribute('aria-live', 'polite');
    // Rebuild only when validity flips, so the live region announces once per
    // transition rather than on every keystroke while the value stays invalid.
    let shown = false;
    const updateError = (v) => {
      const invalid = Boolean(v) && !CSS.supports('color', v);
      if (invalid === shown) return;
      shown = invalid;
      wrapper.classList.toggle('invalid', invalid);
      error.replaceChildren();
      if (!invalid) return;
      const icon = document.createElement('ha-icon');
      icon.icon = 'mdi:alert-circle';
      icon.setAttribute('aria-hidden', 'true');
      const prefix = document.createElement('strong');
      prefix.textContent = 'Error: ';
      const message = document.createElement('span');
      message.append(prefix, `${label} is not a valid color. Use a hex code (#FF0000), a color name (green), or var(--token).`);
      error.append(icon, message);
    };
    updateError(value);

    selector.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      onChange(e.detail.value);
      updateError(e.detail.value);
      // Keep the swatch in sync when the typed value resolves to a color.
      const hex = this._resolveColorToHex(e.detail.value);
      if (hex) swatch.value = hex;
    });

    swatch.addEventListener('input', (e) => {
      const picked = e.target.value; // always "#rrggbb"
      selector.value = picked;
      onChange(picked);
      updateError(picked);
    });

    container.appendChild(selector);
    container.appendChild(swatch);
    wrapper.appendChild(container);
    wrapper.appendChild(error);
    return wrapper;
  }

  // Top-level color config field (wraps _createColorInput and writes the value
  // back to the given config key via _valueChanged).
  _createColorField(field, label, value) {
    const container = document.createElement('div');
    container.className = 'field';
    container.appendChild(this._createColorInput(label, value, (newValue) => this._valueChanged(field, newValue)));
    return container;
  }

  _createSwitch(field, label, checked) {
    const container = document.createElement('div');
    container.className = 'toggle-row';

    const labelEl = document.createElement('span');
    labelEl.textContent = label;

    const toggle = document.createElement('ha-switch');
    // In current HA (Web Awesome) only slotted text names the switch's inner input, so the
    // label is slotted visually hidden; the host aria-label covers older MWC-based releases.
    toggle.setAttribute('aria-label', label);
    const switchName = document.createElement('span');
    switchName.className = 'visually-hidden';
    switchName.textContent = label;
    toggle.appendChild(switchName);
    toggle.dataset.field = field;
    toggle.checked = checked || false;
    toggle.addEventListener('change', (e) => {
      this._valueChanged(field, e.target.checked);
    });

    container.appendChild(labelEl);
    container.appendChild(toggle);
    return container;
  }

  _createEntityPicker(field, label, value, required = false) {
    const container = document.createElement('div');
    container.className = 'field';

    const selector = document.createElement('ha-selector');
    selector.hass = this._hass;
    selector.required = required;
    selector.selector = { entity: {} };
    selector.value = value || '';
    selector.label = label;
    selector.addEventListener('value-changed', (e) => {
      this._valueChanged(field, e.detail.value);
    });

    container.appendChild(selector);
    return container;
  }

  _createSelect(field, label, value, options) {
    const container = document.createElement('div');
    container.className = 'field';

    // Native <select> lives in this shadow root, so for/id association works
    const selectId = `select-${field.replace(/\./g, '-')}`;

    const labelEl = document.createElement('label');
    labelEl.textContent = label;
    labelEl.className = 'select-label';
    labelEl.htmlFor = selectId;

    const select = document.createElement('select');
    select.className = 'ha-select';
    select.id = selectId;
    select.dataset.field = field;
    options.forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.label;
      select.appendChild(option);
    });
    // Select after all options exist (an unknown value leaves the first option shown)
    const selectedIndex = options.findIndex(opt => opt.value === value);
    if (selectedIndex !== -1) select.selectedIndex = selectedIndex;
    select.addEventListener('change', (e) => {
      this._valueChanged(field, e.target.value);
    });

    container.appendChild(labelEl);
    container.appendChild(select);
    return container;
  }

  _createExpansionPanel(header, content) {
    const panel = document.createElement('ha-expansion-panel');
    panel.header = header;
    panel.outlined = true;
    panel.appendChild(content);
    return panel;
  }

  _createSeverityItem(index, sev) {
    const item = document.createElement('div');
    item.className = 'severity-item';

    // Value field
    const valueField = document.createElement('ha-selector');
    valueField.hass = this._hass;
    // A severity level needs its threshold, so this field keeps its required marker (A3)
    valueField.required = true;
    valueField.label = 'Value';
    valueField.selector = { number: { mode: 'box', step: 1 } };
    valueField.value = sev.value ?? '';
    valueField.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      this._updateSeverity(index, 'value', editorNumber(e.detail.value));
    });

    // Fill color field (use new standard name, read from either for backwards compat)
    // Combined text input + color-picker swatch; accepts hex, CSS names, or var().
    const fillField = this._createColorInput(
      'Fill Color',
      sev.fill_color || sev.bnStyle || '',
      (newValue) => this._updateSeverity(index, 'fill_color', newValue),
      `Severity level ${index + 1} fill color picker`
    );

    // Text color field (use new standard name, read from either for backwards compat)
    const textField = this._createColorInput(
      'Text Color',
      sev.text_color || sev.color || '',
      (newValue) => this._updateSeverity(index, 'text_color', newValue),
      `Severity level ${index + 1} text color picker`
    );

    // Remove button; hidden suffix gives each one a distinct accessible name
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-button';
    removeBtn.textContent = 'Remove';
    const removeContext = document.createElement('span');
    removeContext.className = 'visually-hidden';
    removeContext.textContent = ` severity level ${index + 1}`;
    removeBtn.appendChild(removeContext);
    removeBtn.addEventListener('click', () => {
      this._removeSeverity(index);
    });

    item.appendChild(valueField);
    item.appendChild(fillField);
    item.appendChild(textField);
    item.appendChild(removeBtn);
    return item;
  }

  _updateSeverity(index, key, value) {
    const severities = [...(this._config.severity || [])];
    severities[index] = { ...severities[index], [key]: value };
    // Remove empty values to keep config clean (0 is a valid threshold, so not !value)
    if (value === undefined || value === null || value === '') {
      delete severities[index][key];
    }
    // Remove deprecated keys if new keys are being used
    if (key === 'fill_color') {
      delete severities[index].bnStyle;
    }
    if (key === 'text_color') {
      delete severities[index].color;
    }
    this._config = { ...this._config, severity: severities };
    this._fireConfigChanged();
  }

  _removeSeverity(index) {
    const severities = [...(this._config.severity || [])];
    severities.splice(index, 1);
    if (severities.length === 0) {
      const newConfig = { ...this._config };
      delete newConfig.severity;
      this._config = newConfig;
    } else {
      this._config = { ...this._config, severity: severities };
    }
    this._fireConfigChanged();
    // Rebuild just the severity list, not the whole editor
    this._rebuildSeverityList();
    // The rebuild destroyed the focused Remove button; move focus somewhere stable
    this.shadowRoot?.querySelector('.add-button')?.focus();
  }

  _rebuildSeverityList() {
    const severityList = this.shadowRoot?.querySelector('.severity-list');
    if (!severityList) return;

    // Clear existing items
    severityList.innerHTML = '';

    // Rebuild items with correct indices
    const severities = this._config.severity || [];
    severities.forEach((sev, index) => {
      severityList.appendChild(this._createSeverityItem(index, sev));
    });
  }

  render() {
    // The constructor always attaches the shadow root.
    // Block config-changed until the first animation frame after render(),
    // by which point any spurious browser change events have already fired.
    this._initializing = true;
    requestAnimationFrame(() => { this._initializing = false; });

    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block;
        padding: 16px;
      }
      .field {
        display: block;
        margin-bottom: 16px;
      }
      .field ha-selector {
        display: block;
        width: 100%;
      }
      ha-expansion-panel {
        display: block;
        margin-bottom: 8px;
      }
      .panel-content {
        padding: 12px;
      }
      .section-note {
        font-size: 12px;
        color: var(--secondary-text-color);
        margin-bottom: 12px;
        font-style: italic;
      }
      /* Primary text color + underline: --primary-color is under 4.5:1 for small text on white */
      .section-note a {
        color: var(--primary-text-color);
        text-decoration: underline;
      }
      .toggle-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;
      }
      .toggle-row span {
        font-size: 14px;
        color: var(--primary-text-color);
      }
      h3 {
        margin: 0 0 12px 0;
        font-size: 16px;
        font-weight: 500;
      }
      .select-label {
        display: block;
        font-size: 12px;
        color: var(--secondary-text-color);
        margin-bottom: 4px;
      }
      .ha-select {
        display: block;
        width: 100%;
        padding: 8px 12px;
        font-size: 14px;
        /* Secondary text color meets the 3:1 non-text contrast minimum; --divider-color does not */
        border: 1px solid var(--secondary-text-color, #727272);
        border-radius: 4px;
        background-color: var(--card-background-color, #fff);
        color: var(--primary-text-color);
        cursor: pointer;
      }
      .ha-select:focus {
        border-color: var(--primary-color);
      }
      .severity-list {
        margin-bottom: 12px;
      }
      /* Wrapping flex row instead of a fixed 4-column grid: at phone width the
         grid left each color text field about 20px wide (WCAG 1.4.10 reflow) */
      .severity-item {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 8px;
        padding-bottom: 8px;
        /* Top-aligned: the number selector reserves space below its box, so
           bottom alignment left the Value box higher than the color fields */
        align-items: flex-start;
        border-bottom: 1px solid var(--divider-color);
      }
      .severity-item > ha-selector {
        display: block;
        flex: 1 1 90px;
      }
      .severity-item > div {
        flex: 1 1 170px;
        min-width: 0;
      }
      /* Same height and offset as the swatch, so both center on the 56px field */
      .severity-item > .remove-button {
        flex: 0 0 auto;
        height: 42px;
        margin-top: 7px;
      }
      .color-input {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .color-input ha-selector {
        flex: 1 1 auto;
        display: block;
        min-width: 0;
      }
      .color-swatch {
        flex: 0 0 auto;
        width: 42px;
        height: 42px;
        padding: 2px;
        border: 1px solid var(--secondary-text-color, #727272);
        border-radius: 6px;
        background: var(--card-background-color, #fff);
        cursor: pointer;
      }
      /* Outlined buttons with primary text color: white text on --primary-color
         or --error-color is under 4.5:1 on HA's default theme. Borders stay >= 3:1. */
      .add-button, .remove-button {
        padding: 8px 16px;
        border-radius: 4px;
        cursor: pointer;
        font-family: inherit;
        font-size: 14px;
        background-color: transparent;
        color: var(--primary-text-color);
      }
      .add-button {
        border: 1px solid var(--secondary-text-color, #727272);
        width: 100%;
      }
      .remove-button {
        border: 1px solid var(--error-color, #db4437);
        padding: 8px 12px;
      }
      .add-button:hover, .remove-button:hover {
        background-color: var(--secondary-background-color, #f5f5f5);
      }
      /* Text stays primary color for 4.5:1; red is used only on non-text parts
         (bar, icon, swatch border), which need 3:1 */
      .error-text {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        font-size: 12px;
        color: var(--primary-text-color);
        margin-top: 6px;
        padding: 4px 8px;
        border-left: 3px solid var(--error-color, #db4437);
      }
      .error-text ha-icon {
        flex: 0 0 auto;
        color: var(--error-color, #db4437);
        --mdc-icon-size: 16px;
      }
      .invalid .color-swatch {
        border: 2px solid var(--error-color, #db4437);
      }
      .error-text:empty {
        display: none;
      }
      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
    `;

    const root = document.createElement('div');

    // Section 1: Basic (always visible)
    const basicSection = document.createElement('div');
    basicSection.innerHTML = '<h3>Basic Settings</h3>';

    basicSection.appendChild(this._createEntityPicker('entity', 'Entity', this._config.entity, true));
    basicSection.appendChild(this._createTextfield('title', 'Title', this._config.title));

    root.appendChild(basicSection);

    // Section 2: Display Options
    const displayContent = document.createElement('div');
    displayContent.className = 'panel-content';

    const displayEntityNote = document.createElement('div');
    displayEntityNote.className = 'section-note';
    displayEntityNote.textContent = 'By default the card shows the value of the entity above. Set a display entity to show a different entity\'s value as the text instead - useful for template helpers that combine several values into one string. The entity above still drives the progress bar, severity colors, and tap action.';
    displayContent.appendChild(displayEntityNote);

    displayContent.appendChild(this._createTextfield('attribute', 'Attribute (optional)', this._config.attribute, 'Display entity attribute instead of state'));
    displayContent.appendChild(this._createEntityPicker('display_entity', 'Display entity (optional)', this._config.display_entity));
    displayContent.appendChild(this._createTextfield('display_attribute', 'Display attribute (optional)', this._config.display_attribute, 'Attribute of the display entity to show instead of its state'));
    displayContent.appendChild(this._createSwitch('hideunit', 'Hide unit of measurement', this._config.hideunit));
    // Default true; use !== false so an unset config shows the toggle as on (issue #13)
    displayContent.appendChild(this._createSwitch('full_height', 'Fill container height (turn off to size to content)', this._config.full_height !== false));
    displayContent.appendChild(this._createTextfield('round', 'Decimal places', this._config.round, 'Number of decimal places (0-20)', 'number', { min: 0, max: 20 }));
    // Default true; use !== false so an unset config shows the toggle as on (thousands separators enabled)
    displayContent.appendChild(this._createSwitch('use_grouping', 'Thousands separators', this._config.use_grouping !== false));
    // Empty value removes the key, so the card follows the profile again (issue #18)
    displayContent.appendChild(this._createSelect('number_format', 'Number format', this._config.number_format || '', [
      { value: '', label: 'Profile setting (default)' },
      { value: 'language', label: 'Profile language' },
      { value: 'system', label: 'Browser locale' },
      { value: 'comma_decimal', label: '1,234,567.89' },
      { value: 'decimal_comma', label: '1.234.567,89' },
      { value: 'space_comma', label: '1 234 567,89' },
      { value: 'quote_decimal', label: "1'234'567.89" },
      { value: 'none', label: '1234567.89 (no separators)' }
    ]));
    displayContent.appendChild(this._createTextfield('unit', 'Custom unit', this._config.unit, 'Override entity unit of measurement'));
    displayContent.appendChild(this._createSelect('unit_position', 'Unit position', this._config.unit_position || 'right', [
      { value: 'right', label: 'Right (default) - e.g. 5.06 £' },
      { value: 'left',  label: 'Left - e.g. £ 5.06' }
    ]));
    // Default true; use !== false so an unset config shows the toggle as on (issue #18)
    displayContent.appendChild(this._createSwitch('unit_space', 'Space between value and unit', this._config.unit_space !== false));

    root.appendChild(this._createExpansionPanel('Display Options', displayContent));

    // Section 3: Colors
    const colorsContent = document.createElement('div');
    colorsContent.className = 'panel-content';

    const colorNote = document.createElement('div');
    colorNote.className = 'section-note';
    // innerHTML is safe here: content is a static string with no user input.
    // rel="noopener noreferrer" per project security guidance for external links.
    colorNote.innerHTML = 'Use the swatch to pick a color, or type a hex value (#FF0000), a CSS color name (green), or a CSS variable (var(--primary-color)). <a href="https://htmlcolorcodes.com/color-names/" target="_blank" rel="noopener noreferrer">CSS color names reference</a>.';
    colorsContent.appendChild(colorNote);

    colorsContent.appendChild(this._createColorField('text_color', 'Text color', this._config.text_color || this._config.color));
    colorsContent.appendChild(this._createColorField('fill_color', 'Fill color (bar/background)', this._config.fill_color || this._config.bnStyle));
    colorsContent.appendChild(this._createColorField('background_color', 'Background color (unfilled portion)', this._config.background_color));
    colorsContent.appendChild(this._createTextfield('opacity', 'Unit text opacity', this._config.opacity ?? '0.7', 'Value between 0 and 1'));

    root.appendChild(this._createExpansionPanel('Colors', colorsContent));

    // Section 4: Sizing
    const sizingContent = document.createElement('div');
    sizingContent.className = 'panel-content';

    const sizingNote = document.createElement('div');
    sizingNote.className = 'section-note';
    sizingNote.textContent = 'Use CSS units (e.g., 50px, 2em, 1.5rem)';
    sizingContent.appendChild(sizingNote);

    sizingContent.appendChild(this._createTextfield('scale', 'Scale (base unit)', this._config.scale || '50px'));
    sizingContent.appendChild(this._createTextfield('value_font_size', 'Value font size', this._config.value_font_size));
    sizingContent.appendChild(this._createTextfield('unit_font_size', 'Unit font size', this._config.unit_font_size, 'Override unit of measurement font size (e.g., 20px, 1em)'));
    sizingContent.appendChild(this._createTextfield('title_font_size', 'Title font size', this._config.title_font_size));
    sizingContent.appendChild(this._createTextfield('card_padding', 'Card padding', this._config.card_padding));

    root.appendChild(this._createExpansionPanel('Sizing', sizingContent));

    // Section 5: Progress Bar
    const progressContent = document.createElement('div');
    progressContent.className = 'panel-content';

    const progressNote = document.createElement('div');
    progressNote.className = 'section-note';
    progressNote.textContent = 'Set min and max to enable progress bar display. An entity picked below overrides the matching static value, and falls back to it if the entity is unavailable.';
    progressContent.appendChild(progressNote);

    progressContent.appendChild(this._createTextfield('min', 'Minimum value', this._config.min, null, 'number'));
    progressContent.appendChild(this._createTextfield('max', 'Maximum value', this._config.max, null, 'number'));
    progressContent.appendChild(this._createEntityPicker('min_entity', 'Minimum from entity (optional)', this._config.min_entity));
    progressContent.appendChild(this._createTextfield('min_entity_attribute', 'Minimum entity attribute (optional)', this._config.min_entity_attribute, 'Read this attribute of the minimum entity instead of its state, e.g. min_temp'));
    progressContent.appendChild(this._createEntityPicker('max_entity', 'Maximum from entity (optional)', this._config.max_entity));
    progressContent.appendChild(this._createTextfield('max_entity_attribute', 'Maximum entity attribute (optional)', this._config.max_entity_attribute, 'Read this attribute of the maximum entity instead of its state, e.g. max_temp'));
    progressContent.appendChild(this._createSelect('from', 'Fill direction', this._config.from || 'left', [
      { value: 'left', label: 'Left to Right' },
      { value: 'right', label: 'Right to Left' },
      { value: 'top', label: 'Top to Bottom' },
      { value: 'bottom', label: 'Bottom to Top' }
    ]));

    root.appendChild(this._createExpansionPanel('Progress Bar', progressContent));

    // Section 6: None State Handling
    const noneContent = document.createElement('div');
    noneContent.className = 'panel-content';

    const noneNote = document.createElement('div');
    noneNote.className = 'section-note';
    noneNote.textContent = 'Configure display when sensor value is unavailable or NaN';
    noneContent.appendChild(noneNote);

    noneContent.appendChild(this._createTextfield('noneString', 'Display text when unavailable', this._config.noneString, 'e.g., Offline, N/A'));
    noneContent.appendChild(this._createTextfield('noneCardClass', 'Card CSS class when unavailable', this._config.noneCardClass));
    noneContent.appendChild(this._createTextfield('noneValueClass', 'Value CSS class when unavailable', this._config.noneValueClass));

    root.appendChild(this._createExpansionPanel('None State Handling', noneContent));

    // Section 7: Tap Action
    const tapContent = document.createElement('div');
    tapContent.className = 'panel-content';

    const tapAction = this._config.tap_action || { action: 'more-info' };

    tapContent.appendChild(this._createSelect('tap_action.action', 'Tap action', tapAction.action || 'more-info', [
      { value: 'more-info', label: 'More Info (default)' },
      { value: 'toggle', label: 'Toggle' },
      { value: 'call-service', label: 'Call Service' },
      { value: 'navigate', label: 'Navigate' },
      { value: 'url', label: 'Open URL' },
      { value: 'none', label: 'None (disabled)' }
    ]));

    // Conditional fields based on action type
    if (tapAction.action === 'navigate') {
      tapContent.appendChild(this._createTextfield('tap_action.navigation_path', 'Navigation path', tapAction.navigation_path, 'e.g., /lovelace/0'));
    }

    if (tapAction.action === 'url') {
      tapContent.appendChild(this._createTextfield('tap_action.url_path', 'URL', tapAction.url_path));
    }

    if (tapAction.action === 'call-service') {
      tapContent.appendChild(this._createTextfield('tap_action.service', 'Service', tapAction.service, 'e.g., light.toggle'));
      const serviceDataNote = document.createElement('div');
      serviceDataNote.className = 'section-note';
      serviceDataNote.textContent = 'For service_data, use YAML editor';
      tapContent.appendChild(serviceDataNote);
    }

    // NEW: Confirmation dialog before the tap action runs (issue #16)
    if (tapAction.action !== 'none') {
      tapContent.appendChild(this._createSwitch('tap_action.confirmation', 'Require confirmation', Boolean(tapAction.confirmation)));

      if (tapAction.confirmation) {
        tapContent.appendChild(this._createTextfield(
          'tap_action.confirmation_text',
          'Confirmation text (optional)',
          (typeof tapAction.confirmation === 'object' && tapAction.confirmation.text) || '',
          'Defaults to "Are you sure you want to run this action?"'
        ));
      }
    }

    root.appendChild(this._createExpansionPanel('Tap Action', tapContent));

    // Section 8: Severity Levels
    const severityContent = document.createElement('div');
    severityContent.className = 'panel-content';

    const severityNote = document.createElement('div');
    severityNote.className = 'section-note';
    // innerHTML is safe here: content is a static string with no user input.
    // rel="noopener noreferrer" per project security guidance for external links.
    severityNote.innerHTML = 'Define color thresholds. Colors apply when value is &lt;= the threshold. List in ascending order. Use the swatch to pick a color, or type a hex value, a CSS color name (green), or a CSS variable. <a href="https://htmlcolorcodes.com/color-names/" target="_blank" rel="noopener noreferrer">CSS color names reference</a>.';
    severityContent.appendChild(severityNote);

    const severityList = document.createElement('div');
    severityList.className = 'severity-list';

    const severities = this._config.severity || [];
    severities.forEach((sev, index) => {
      severityList.appendChild(this._createSeverityItem(index, sev));
    });

    severityContent.appendChild(severityList);

    const addBtn = document.createElement('button');
    addBtn.className = 'add-button';
    addBtn.textContent = 'Add Severity Level';
    addBtn.addEventListener('click', () => {
      const newSev = { value: 0, fill_color: '#cccccc' };
      const newSeverity = [...(this._config.severity || []), newSev];
      this._config = { ...this._config, severity: newSeverity };
      this._fireConfigChanged();
      // Add new item to DOM without full re-render
      const newIndex = newSeverity.length - 1;
      severityList.appendChild(this._createSeverityItem(newIndex, newSev));
    });
    severityContent.appendChild(addBtn);

    root.appendChild(this._createExpansionPanel('Severity Levels', severityContent));

    // Clear and render
    this.shadowRoot.innerHTML = '';
    this.shadowRoot.appendChild(style);
    this.shadowRoot.appendChild(root);
  }
}

customElements.define('bignumber-card-editor', BigNumberCardEditor);
customElements.define('bignumber-card', BigNumberCard);

// Configure the preview in the Lovelace card picker
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'bignumber-card',
  name: 'Big number card',
  preview: true,
  description: 'A simple card to display big numbers for sensors. It also supports severity levels as background.',

  // Suggest this card when the user picks an entity that is clearly numeric.
  // Only numeric domains and numeric sensors (those with a unit_of_measurement
  // or state_class attribute) are a good fit. Returning null for everything else
  // keeps the card picker clean and avoids misleading suggestions.
  getEntitySuggestion: (hass, entityId) => {
    const entityState = hass.states[entityId];
    if (!entityState) return null;

    const domain = entityId.split('.')[0];
    const attributes = entityState.attributes;

    // input_number, number, and counter are always numeric
    if (domain === 'input_number' || domain === 'number' || domain === 'counter') {
      return { config: { type: 'custom:bignumber-card', entity: entityId } };
    }

    // For sensors, only suggest when the entity exposes numeric data -
    // indicated by a non-empty unit_of_measurement or any state_class value.
    if (domain === 'sensor') {
      const hasUnit = attributes.unit_of_measurement !== undefined && attributes.unit_of_measurement !== '';
      const hasStateClass = attributes.state_class !== undefined;
      if (hasUnit || hasStateClass) {
        return { config: { type: 'custom:bignumber-card', entity: entityId } };
      }
    }

    return null;
  }
});
