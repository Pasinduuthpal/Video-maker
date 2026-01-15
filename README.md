# Cat Video Maker - Quick Start Guide

## 📋 Prerequisites

Before running the app, you need:

1. **Pexels API Key** (Free)
   - Visit: https://www.pexels.com/api/
   - Sign up for a free account
   - Get your API key from the dashboard

## 🚀 Setup Instructions

### Step 1: Configure API Key

Open `config.js` and replace `YOUR_PEXELS_API_KEY_HERE` with your actual Pexels API key:

```javascript
api: {
  pexels: {
    apiKey: 'your-actual-api-key-here',
    // ... rest of config
  }
}
```

### Step 2: Start Local Server

You need a local web server to run this app (can't open HTML directly due to CORS and ES modules).

**Option 1: Using npx (recommended)**
```bash
npx -y serve .
```

**Option 2: Using Python**
```bash
# Python 3
python3 -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

**Option 3: Using Node.js http-server**
```bash
npm install -g http-server
http-server
```

### Step 3: Open in Browser

Navigate to:
- If using serve: `http://localhost:3000` (or whatever port it shows)
- If using Python: `http://localhost:8000`

## 🎬 How to Use

### 1. Search for Videos
- Enter a search term like "cute cats", "funny kittens", or "cats playing"
- Click the **Search** button
- Browse through the video results

### 2. Select Videos
- Click on video thumbnails to select them (up to 3 videos)
- Selected videos will have a pink border
- Click again to deselect

### 3. Create Video
- Click **Create Video** button
- Wait while the app processes your videos:
  - Downloads videos
  - Trims to 15 seconds total
  - Converts to 9:16 vertical format
- The editor will appear with your processed video

### 4. Add Effects
- **Filters**: Choose from Vivid, Warm, Cool, Vintage, or Dramatic
- **Text Overlay**: Type text in the input field
- **Text Animation**: Select how the text appears (Fade In, Slide Up, etc.)
- **Overlays**: Add vignette or border effects

### 5. Export Video
- Click **Export Video** button
- Wait for processing (effects will be applied)
- Video will automatically download to your device
- File name: `cat-video-short.mp4`

## ⚠️ Important Notes

### First Load
- The first time you create a video, FFmpeg.wasm will download (~30MB)
- This may take a minute depending on your connection
- Subsequent uses will be faster

### Performance
- Video processing is CPU-intensive
- Processing time depends on:
  - Your device's CPU speed
  - Video quality/size
  - Number of effects applied
- Expect 30-60 seconds for a typical video

### Browser Compatibility
- ✅ Chrome/Edge (Recommended)
- ✅ Firefox
- ⚠️ Safari (may be slower)
- ❌ Internet Explorer (not supported)

### Video Selection Tips
- Choose videos already in vertical/portrait orientation for best results
- Shorter videos process faster
- HD videos give better quality but take longer to process

## 🐛 Troubleshooting

### "Please set your Pexels API key"
- Make sure you've added your API key to `config.js`
- Check that there are no extra quotes or spaces

### "Failed to load video processor"
- Check your internet connection (FFmpeg.wasm needs to download)
- Try refreshing the page
- Make sure you're using a modern browser

### Videos not downloading
- Check browser's download settings
- Some browsers may block automatic downloads
- Look for a download permission prompt

### Slow processing
- This is normal for browser-based video processing
- Try selecting only 1 video instead of multiple
- Close other browser tabs to free up memory

## 💡 Tips for Best Results

1. **Search specifically**: Use terms like "cats playing," "kittens sleeping," etc.
2. **Select variety**: Mix different types of clips for engaging content
3. **Keep text short**: 2-5 words work best for short videos
4. **Try different filters**: Each gives a unique mood to your video
5. **Preview before export**: Play the video first to check timing

## 📁 File Structure

```
Video maker/
├── index.html          # Main HTML file
├── styles.css          # All styling
├── config.js           # Configuration & API settings
├── app.js              # Main application logic
├── video-processor.js  # FFmpeg video processing
├── effects.js          # Effects and filters
├── exporter.js         # Video export & download
└── README.md          # This file
```

## 🎨 Customization

You can customize various settings in `config.js`:
- Video duration (default: 15 seconds)
- Output resolution (default: 1080x1920)
- Search results per page
- Effect presets
- And more!

## 📝 Credits

- Video API: [Pexels](https://www.pexels.com)
- Video Processing: [FFmpeg.wasm](https://ffmpegwasm.netlify.app/)
- Icons: Unicode Emoji

---

**Enjoy creating viral cat videos! 🐱✨**
