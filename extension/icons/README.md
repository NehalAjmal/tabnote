# TabNote Extension Icons

The extension requires PNG icon files in the following sizes:
- icon16.png (16x16 pixels) - Small icon for browser toolbar
- icon48.png (48x48 pixels) - Medium icon
- icon128.png (128x128 pixels) - Large icon for Chrome Web Store

## Quick Icon Creation

You can create these icons using:
1. **Online tool:** https://www.favicon-generator.org/
   - Create a simple blue background (#667eea) with white "TN" text
   - Generate 16x16, 48x48, and 128x128 sizes

2. **Using Canvas in browser console:**
   - See instructions below

3. **Using image editor:**
   - Photoshop, GIMP, or similar

## Canvas-based icon generator (paste in browser console)

```javascript
// Create 16x16 icon
const canvas = document.createElement('canvas');
canvas.width = 16;
canvas.height = 16;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#667eea';
ctx.fillRect(0, 0, 16, 16);
ctx.fillStyle = 'white';
ctx.font = 'bold 10px Arial';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('TN', 8, 8);
canvas.toBlob(blob => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'icon16.png';
  a.click();
});
```

Repeat for icon48 and icon128, adjusting canvas.width/height and font size.
