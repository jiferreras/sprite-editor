# Sprite Editor

A modern web-based sprite sheet editor built with React, TypeScript, and Vite.

## Features

- **PNG Sprite Sheet Import**: Drag & drop or use the file picker to import PNG sprite sheets
- **Automatic Slicing**: Two slicing modes available:
  - **Grid Mode**: Slice sprites uniformly by specifying cell width, height, and optional offset
  - **Contour Mode**: Automatically detect sprites by finding connected non-transparent regions (or by color key)
- **Sprite Management**:
  - View all detected sprites with thumbnails
  - Rename sprites
  - Resize individual sprites (adjust width, height, x, y)
  - Delete unwanted sprites
- **Canvas Viewport**:
  - Zoom in/out with mouse wheel
  - Pan with middle-click or Alt+click drag
  - Click to select sprites
  - Visual bounding boxes around all sprites
- **JSON Export**: Export sprite coordinates and animations in JSON format
- **Animations Tab**: Full animation editor
  - Create and manage multiple animations
  - Add frames from sliced sprites or define manual regions
  - Configure frame properties: origin point and duration
  - Add custom properties per frame: pixel point, percent point, box, circle, integer, float, string
  - Visual preview with origin marker and shape overlays (boxes/circles with colored wireframes)

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

## Usage

1. **Import a Sprite Sheet**: Click "Import PNG" or drag a PNG file onto the canvas area
2. **Configure Slicing**:
   - For **Grid Mode**: Set cell width/height and optional offset
   - For **Contour Mode**: Adjust tolerance and optionally set a background color key
3. **Slice Sprites**: Click "Slice Sprites" to detect sprites
4. **Edit Sprites**: Click on sprites to select them, then edit name/size/position in the sidebar
5. **Export**: Click "Export JSON" to download coordinates file

## JSON Export Format

```json
{
  "image": "spritesheet.png",
  "sprites": [
    { "name": "sprite_0", "x": 0, "y": 0, "width": 32, "height": 32 },
    { "name": "sprite_1", "x": 32, "y": 0, "width": 32, "height": 32 }
  ],
  "animations": [
    {
      "name": "walk",
      "defaultOrigin": { "preset": "center", "custom": null },
      "defaultDuration": 1,
      "frames": [
        {
          "sprite": "sprite_0",
          "region": null,
          "origin": { "preset": "center", "custom": null },
          "duration": 2,
          "properties": [
            {
              "name": "hitbox",
              "type": "box",
              "value": { "x": 4, "y": 4, "width": 24, "height": 24 },
              "color": "#00ff88"
            }
          ]
        }
      ]
    }
  ]
}
```

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Zustand** - State management
- **CSS Modules** - Scoped styling
- **Canvas API** - Image manipulation

## License

MIT
