// Main Application Logic
import { CONFIG } from './config.js';
import VideoProcessor from './video-processor.js';
import EffectsManager from './effects.js';
import VideoExporter from './exporter.js';

class CatVideoMaker {
    constructor() {
        this.videoProcessor = new VideoProcessor();
        this.effectsManager = new EffectsManager();
        this.exporter = new VideoExporter(this.videoProcessor, this.effectsManager);

        this.selectedVideos = [];
        this.searchResults = [];

        this.initializeUI();
        this.setupEventListeners();
    }

    /**
     * Initialize UI elements
     */
    initializeUI() {
        this.elements = {
            searchInput: document.getElementById('searchInput'),
            searchBtn: document.getElementById('searchBtn'),
            searchBtnText: document.getElementById('searchBtnText'),
            loadingState: document.getElementById('loadingState'),
            loadingText: document.getElementById('loadingText'),
            videoGridSection: document.getElementById('videoGridSection'),
            videoGrid: document.getElementById('videoGrid'),
            selectionCount: document.getElementById('selectionCount'),
            downloadRawBtn: document.getElementById('downloadRawBtn'),
            createVideoBtn: document.getElementById('createVideoBtn'),
            editorSection: document.getElementById('editorSection'),
            previewVideo: document.getElementById('previewVideo'),
            exportBtn: document.getElementById('exportBtn'),
            exportBtnText: document.getElementById('exportBtnText'),
            textInput: document.getElementById('textInput'),
            transitionsPanel: document.getElementById('transitionsPanel'),
            filtersPanel: document.getElementById('filtersPanel'),
            textAnimationsPanel: document.getElementById('textAnimationsPanel'),
            overlaysPanel: document.getElementById('overlaysPanel')
        };

        this.populateEffectPanels();
    }

    /**
     * Populate effect control panels
     */
    populateEffectPanels() {
        // Transitions
        CONFIG.effects.transitions.forEach(transition => {
            const btn = this.createEffectButton(transition.name, transition.id, 'transition');
            this.elements.transitionsPanel.appendChild(btn);
        });

        // Filters
        CONFIG.effects.filters.forEach(filter => {
            const btn = this.createEffectButton(filter.name, filter.id, 'filter');
            if (filter.id === 'none') btn.classList.add('active');
            this.elements.filtersPanel.appendChild(btn);
        });

        // Text Animations
        CONFIG.effects.textAnimations.forEach(animation => {
            const btn = this.createEffectButton(animation.name, animation.id, 'textAnimation');
            this.elements.textAnimationsPanel.appendChild(btn);
        });

        // Overlays
        CONFIG.effects.overlays.forEach(overlay => {
            const btn = this.createEffectButton(overlay.name, overlay.id, 'overlay');
            this.elements.overlaysPanel.appendChild(btn);
        });
    }

    /**
     * Create effect button
     */
    createEffectButton(name, id, type) {
        const btn = document.createElement('button');
        btn.className = 'effect-btn';
        btn.textContent = name;
        btn.dataset.effectType = type;
        btn.dataset.effectId = id;

        btn.addEventListener('click', () => {
            if (type === 'overlay') {
                btn.classList.toggle('active');
                this.effectsManager.toggleOverlay(id);
            } else {
                // Remove active class from siblings
                const siblings = btn.parentElement.querySelectorAll('.effect-btn');
                siblings.forEach(s => s.classList.remove('active'));
                btn.classList.add('active');

                // Set effect
                if (type === 'transition') {
                    this.effectsManager.setTransition(id);
                } else if (type === 'filter') {
                    this.effectsManager.setFilter(id);
                } else if (type === 'textAnimation') {
                    this.effectsManager.setTextAnimation(id);
                }
            }
        });

        return btn;
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Search
        this.elements.searchBtn.addEventListener('click', () => this.searchVideos());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchVideos();
        });

        // Download raw videos button
        this.elements.downloadRawBtn.addEventListener('click', () => this.downloadRawVideos());

        // Create video button
        this.elements.createVideoBtn.addEventListener('click', () => this.createVideo());

        // Export button
        this.elements.exportBtn.addEventListener('click', () => this.exportVideo());
    }

    /**
     * Search for cat videos using Pexels API
     */
    async searchVideos() {
        const query = this.elements.searchInput.value.trim();
        if (!query) {
            alert('Please enter a search term');
            return;
        }

        // Check if API key is set
        if (!CONFIG.api.pexels.apiKey || CONFIG.api.pexels.apiKey === 'YOUR_PEXELS_API_KEY_HERE') {
            alert('Please set your Pexels API key in config.js\n\nGet a free API key at: https://www.pexels.com/api/');
            return;
        }

        this.showLoading('Searching for adorable cats...');
        this.elements.videoGridSection.classList.add('hidden');

        try {
            const response = await fetch(
                `${CONFIG.api.pexels.baseUrl}${CONFIG.api.pexels.searchEndpoint}?query=${encodeURIComponent(query)}&per_page=${CONFIG.api.pexels.perPage}&orientation=portrait`,
                {
                    headers: {
                        'Authorization': CONFIG.api.pexels.apiKey
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const data = await response.json();

            if (!data.videos || data.videos.length === 0) {
                throw new Error('No videos found. Try a different search term.');
            }

            this.searchResults = data.videos;
            this.displayVideos(this.searchResults);

        } catch (error) {
            console.error('Search error:', error);
            alert(error.message || 'Failed to search videos. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Display video search results
     */
    displayVideos(videos) {
        this.elements.videoGrid.innerHTML = '';
        this.selectedVideos = [];
        this.updateSelectionCount();

        videos.forEach(video => {
            const card = this.createVideoCard(video);
            this.elements.videoGrid.appendChild(card);
        });

        this.elements.videoGridSection.classList.remove('hidden');

        // Animate in
        setTimeout(() => {
            this.elements.videoGridSection.classList.add('fade-in');
        }, 10);
    }

    /**
     * Create video card element
     */
    createVideoCard(video) {
        const card = document.createElement('div');
        card.className = 'video-card';
        card.dataset.videoId = video.id;

        // Find best quality video file (prefer HD portrait)
        const videoFile = video.video_files.find(f =>
            f.quality === 'hd' && f.width < f.height
        ) || video.video_files.find(f =>
            f.width < f.height
        ) || video.video_files[0];

        card.innerHTML = `
      <div class="video-thumbnail">
        <img src="${video.image}" alt="${video.url}">
        <div class="video-duration">${this.formatDuration(video.duration)}</div>
      </div>
      <div class="video-info">
        <div class="video-title">${video.user.name || 'Cat Video'}</div>
        <div class="video-meta">${videoFile.width}x${videoFile.height} • ${videoFile.quality?.toUpperCase() || 'SD'}</div>
      </div>
    `;

        card.addEventListener('click', () => {
            const isSelected = card.classList.contains('selected');

            if (isSelected) {
                card.classList.remove('selected');
                this.selectedVideos = this.selectedVideos.filter(v => v.id !== video.id);
            } else {
                // Limit selection to 3 videos
                if (this.selectedVideos.length >= 3) {
                    alert('You can select up to 3 videos');
                    return;
                }

                card.classList.add('selected');
                this.selectedVideos.push({
                    id: video.id,
                    url: videoFile.link,
                    thumbnail: video.image,
                    duration: video.duration
                });
            }

            this.updateSelectionCount();
        });

        return card;
    }

    /**
     * Format duration from seconds to MM:SS
     */
    formatDuration(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * Update selection count display
     */
    updateSelectionCount() {
        const count = this.selectedVideos.length;
        this.elements.selectionCount.textContent = count > 0 ? `(${count} selected)` : '';
        this.elements.createVideoBtn.disabled = count === 0;
        this.elements.downloadRawBtn.disabled = count === 0;
    }

    /**
     * Download raw videos directly without processing
     */
    async downloadRawVideos() {
        if (this.selectedVideos.length === 0) {
            return;
        }

        this.showLoading(`Downloading ${this.selectedVideos.length} video(s)...`);

        try {
            for (let i = 0; i < this.selectedVideos.length; i++) {
                const video = this.selectedVideos[i];
                this.updateLoadingText(`Downloading video ${i + 1} of ${this.selectedVideos.length}...`);

                // Fetch the video
                const response = await fetch(video.url);
                const blob = await response.blob();

                // Create download link
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `cat-video-${i + 1}.mp4`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                // Small delay between downloads to avoid overwhelming the browser
                if (i < this.selectedVideos.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }

            this.hideLoading();
            alert(`Successfully downloaded ${this.selectedVideos.length} video(s)! Check your downloads folder.`);

        } catch (error) {
            console.error('Download error:', error);
            alert(error.message || 'Failed to download videos. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Create video from selected clips
     */
    async createVideo() {
        if (this.selectedVideos.length === 0) {
            return;
        }

        this.showLoading('Preparing your video...');

        try {
            const videoUrls = this.selectedVideos.map(v => v.url);

            let processedVideo;
            if (videoUrls.length === 1) {
                processedVideo = await this.videoProcessor.processSingleVideo(
                    videoUrls[0],
                    (msg) => this.updateLoadingText(msg)
                );
            } else {
                processedVideo = await this.videoProcessor.concatenateVideos(
                    videoUrls,
                    (msg) => this.updateLoadingText(msg)
                );
            }

            // Load video into preview
            this.elements.previewVideo.src = processedVideo.url;
            this.elements.previewVideo.load();

            // Show editor
            this.elements.editorSection.classList.add('active');
            this.elements.editorSection.scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            console.error('Video creation error:', error);
            alert(error.message || 'Failed to create video. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Export final video with effects
     */
    async exportVideo() {
        this.showLoading('Exporting your masterpiece...');
        this.elements.exportBtn.disabled = true;

        try {
            const text = this.elements.textInput.value.trim();

            const result = await this.exporter.exportVideo(
                text,
                (msg) => this.updateLoadingText(msg)
            );

            // Update preview with final video
            this.elements.previewVideo.src = result.url;
            this.elements.previewVideo.load();

            // Download video
            this.updateLoadingText('Downloading video...');
            this.exporter.downloadVideo(result.blob);

            this.hideLoading();
            alert('Video downloaded successfully! Check your downloads folder.');

        } catch (error) {
            console.error('Export error:', error);
            alert(error.message || 'Failed to export video. Please try again.');
        } finally {
            this.hideLoading();
            this.elements.exportBtn.disabled = false;
        }
    }

    /**
     * Show loading state
     */
    showLoading(message) {
        this.elements.loadingText.textContent = message;
        this.elements.loadingState.classList.add('active');
        this.elements.searchBtn.disabled = true;
    }

    /**
     * Update loading text
     */
    updateLoadingText(message) {
        this.elements.loadingText.textContent = message;
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        this.elements.loadingState.classList.remove('active');
        this.elements.searchBtn.disabled = false;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.catVideoMaker = new CatVideoMaker();
    console.log('🐱 Cat Video Maker initialized!');
    console.log('💡 Don\'t forget to set your Pexels API key in config.js');
});
