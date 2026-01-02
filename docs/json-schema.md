# Sprite Editor JSON Export Schema

This document describes the JSON format exported by the Sprite Editor.

## Root Object

```json
{
  "image": "spritesheet.png",
  "sprites": [...],
  "animations": [...]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `image` | string | The filename of the source PNG sprite sheet |
| `sprites` | array | List of sprite definitions |
| `animations` | array | List of animation definitions (optional) |

---

## Sprites

Each sprite represents a rectangular region of the sprite sheet.

```json
{
  "name": "player_idle_1",
  "x": 0,
  "y": 0,
  "width": 32,
  "height": 32
}
```

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Unique identifier for the sprite |
| `x` | number | X position in pixels from the left edge of the sprite sheet |
| `y` | number | Y position in pixels from the top edge of the sprite sheet |
| `width` | number | Width of the sprite in pixels |
| `height` | number | Height of the sprite in pixels |

---

## Animations

Each animation contains a sequence of frames and associated metadata.

```json
{
  "name": "player_run",
  "fps": 12,
  "defaultOrigin": { "preset": "center", "custom": null },
  "defaultDuration": 1,
  "propertySchema": [...],
  "metadata": {},
  "frames": [...]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Name of the animation |
| `fps` | number | Frames per second for playback |
| `defaultOrigin` | OriginPoint | Default origin point for new frames |
| `defaultDuration` | number | Default frame duration (in animation frames) |
| `propertySchema` | array | Schema defining custom properties for frames |
| `metadata` | object | Optional custom JSON metadata for the animation |
| `frames` | array | List of animation frames |

---

## Origin Point

Defines the pivot/anchor point for a sprite or frame.

```json
{
  "preset": "center",
  "custom": null
}
```

**or**

```json
{
  "preset": null,
  "custom": { "x": 0.5, "y": 0.75 }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `preset` | string \| null | One of: `top-left`, `top`, `top-right`, `center-left`, `center`, `center-right`, `bottom-left`, `bottom`, `bottom-right` |
| `custom` | object \| null | Custom coordinates with `x` and `y` in 0-1 range (0 = left/top, 1 = right/bottom) |

---

## Property Schema

Defines the structure of custom properties that can be applied to frames.

```json
{
  "id": "schema_123456789_0",
  "name": "hitbox",
  "type": "box",
  "defaultValue": { "x": 0, "y": 0, "width": 16, "height": 16, "enabled": true },
  "color": "#00ff88"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier for the property |
| `name` | string | Display name of the property |
| `type` | string | One of: `pixel-point`, `percent-point`, `box`, `circle`, `integer`, `float`, `string`, `boolean` |
| `defaultValue` | varies | Default value for new frames (type depends on `type`) |
| `color` | string | Optional hex color for visual properties (`box`, `circle`, `pixel-point`, `percent-point`) |

---

## Property Types

### pixel-point / percent-point

```json
{
  "x": 10,
  "y": 20,
  "enabled": true
}
```

| Field | Type | Description |
|-------|------|-------------|
| `x` | number | X coordinate (pixels for `pixel-point`, 0-1 for `percent-point`) |
| `y` | number | Y coordinate (pixels for `pixel-point`, 0-1 for `percent-point`) |
| `enabled` | boolean | Optional. If `false`, the point is hidden in preview. Default: `true` |

### box

```json
{
  "x": 0,
  "y": 0,
  "width": 16,
  "height": 16,
  "enabled": true
}
```

| Field | Type | Description |
|-------|------|-------------|
| `x` | number | X offset from the frame's origin (center of the box) |
| `y` | number | Y offset from the frame's origin (center of the box) |
| `width` | number | Width of the box in pixels |
| `height` | number | Height of the box in pixels |
| `enabled` | boolean | Optional. If `false`, the box is hidden in preview. Default: `true` |

### circle

```json
{
  "x": 0,
  "y": 0,
  "radius": 8,
  "enabled": true
}
```

| Field | Type | Description |
|-------|------|-------------|
| `x` | number | X offset from the frame's origin (center of the circle) |
| `y` | number | Y offset from the frame's origin (center of the circle) |
| `radius` | number | Radius of the circle in pixels |
| `enabled` | boolean | Optional. If `false`, the circle is hidden in preview. Default: `true` |

### integer / float

```json
42
```

A simple numeric value. `integer` is whole numbers only, `float` allows decimals.

### string

```json
"attack"
```

A simple text value.

### boolean

```json
true
```

A true/false value.

---

## Animation Frame

Each frame in an animation.

```json
{
  "sprite": "player_run_1",
  "region": null,
  "origin": { "preset": "bottom", "custom": null },
  "duration": 2,
  "propertyValues": {
    "schema_123456789_0": { "x": 0, "y": -5, "width": 20, "height": 32, "enabled": true }
  },
  "metadata": {}
}
```

| Field | Type | Description |
|-------|------|-------------|
| `sprite` | string \| null | Name of the sprite to use for this frame |
| `region` | ManualRegion \| null | Manual region definition (used if `sprite` is null) |
| `origin` | OriginPoint | Origin/pivot point for this frame |
| `duration` | number | Duration in animation frames (at the animation's FPS) |
| `propertyValues` | object | Map of property schema IDs to their values |
| `metadata` | object | Optional custom JSON metadata for this frame |

---

## Manual Region

Used when a frame references a manual region instead of a named sprite.

```json
{
  "x": 128,
  "y": 64,
  "width": 32,
  "height": 32
}
```

| Field | Type | Description |
|-------|------|-------------|
| `x` | number | X position in the sprite sheet |
| `y` | number | Y position in the sprite sheet |
| `width` | number | Width in pixels |
| `height` | number | Height in pixels |

---

## Complete Example

```json
{
  "image": "characters.png",
  "sprites": [
    { "name": "hero_idle_1", "x": 0, "y": 0, "width": 32, "height": 48 },
    { "name": "hero_idle_2", "x": 32, "y": 0, "width": 32, "height": 48 },
    { "name": "hero_run_1", "x": 0, "y": 48, "width": 32, "height": 48 },
    { "name": "hero_run_2", "x": 32, "y": 48, "width": 32, "height": 48 }
  ],
  "animations": [
    {
      "name": "hero_idle",
      "fps": 8,
      "defaultOrigin": { "preset": "bottom", "custom": null },
      "defaultDuration": 4,
      "propertySchema": [
        {
          "id": "hitbox",
          "name": "Hitbox",
          "type": "box",
          "defaultValue": { "x": 0, "y": -16, "width": 20, "height": 32, "enabled": true },
          "color": "#00ff88"
        }
      ],
      "frames": [
        {
          "sprite": "hero_idle_1",
          "region": null,
          "origin": { "preset": "bottom", "custom": null },
          "duration": 4,
          "propertyValues": {
            "hitbox": { "x": 0, "y": -16, "width": 20, "height": 32, "enabled": true }
          }
        },
        {
          "sprite": "hero_idle_2",
          "region": null,
          "origin": { "preset": "bottom", "custom": null },
          "duration": 4,
          "propertyValues": {
            "hitbox": { "x": 0, "y": -16, "width": 20, "height": 32, "enabled": true }
          }
        }
      ]
    }
  ]
}
```

---

## Notes

- All coordinate values are in pixels unless otherwise specified
- The `enabled` property on visual types (`box`, `circle`, `pixel-point`, `percent-point`) controls visibility in the editor preview. It is always exported for these types
- The `metadata` fields accept any valid JSON and are passed through as-is
- Property values in `propertyValues` are keyed by the property schema's `id` field
- Duration is measured in animation frames, not seconds. Actual time = `duration / fps`

