// Configuration for Cat Video Maker App

export const CONFIG = {
  // API Configuration
  api: {
    pexels: {
      // Get your free API key from: https://www.pexels.com/api/
      apiKey: 'wkeDE3bhfyjQKqZu3wOUfgbtaw4kmUTVZ5tYRgKpGY5SdVXVwUj9sz9I',
      baseUrl: 'https://api.pexels.com/videos',
      searchEndpoint: '/search',
      perPage: 20, // Number of results per search
    }
  },

  // Video Processing Settings
  video: {
    targetDuration: 15, // seconds
    aspectRatio: {
      width: 9,
      height: 16
    },
    output: {
      width: 1080,
      height: 1920,
      format: 'mp4',
      codec: 'libx264',
      preset: 'medium',
      crf: 23, // Constant Rate Factor (lower = better quality, 18-28 is good)
      audioBitrate: '128k',
      videoBitrate: '2M'
    }
  },

  // Effect Presets
  effects: {
    transitions: [
      { id: 'fade', name: 'Fade', duration: 0.5 },
      { id: 'slide', name: 'Slide', duration: 0.7 },
      { id: 'zoom', name: 'Zoom', duration: 0.6 },
      { id: 'blur', name: 'Blur Transition', duration: 0.5 }
    ],

    filters: [
      { id: 'none', name: 'Original', values: {} },
      { id: 'vivid', name: 'Vivid', values: { saturation: 1.3, contrast: 1.1 } },
      { id: 'warm', name: 'Warm', values: { temperature: 20, saturation: 1.1 } },
      { id: 'cool', name: 'Cool', values: { temperature: -20, saturation: 1.1 } },
      { id: 'vintage', name: 'Vintage', values: { sepia: 0.3, vignette: 0.4 } },
      { id: 'dramatic', name: 'Dramatic', values: { contrast: 1.3, brightness: 0.9 } }
    ],

    textAnimations: [
      { id: 'fade-in', name: 'Fade In', duration: 1 },
      { id: 'slide-up', name: 'Slide Up', duration: 0.8 },
      { id: 'bounce', name: 'Bounce', duration: 1.2 },
      { id: 'scale', name: 'Scale', duration: 0.8 },
      { id: 'typewriter', name: 'Typewriter', duration: 1.5 }
    ],

    overlays: [
      { id: 'vignette', name: 'Vignette', intensity: 0.5 },
      { id: 'border', name: 'Border', color: '#ffffff', width: 10 },
      { id: 'particles', name: 'Particles', count: 50 }
    ]
  },

  // UI Settings
  ui: {
    maxVideoPreviewSize: 5, // Max number of videos to show in preview
    loadingMessages: [
      'Finding adorable cats...',
      'Searching for the cutest videos...',
      'Processing your masterpiece...',
      'Adding some magic...',
      'Almost there...'
    ]
  }
};
