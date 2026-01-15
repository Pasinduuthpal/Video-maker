// Video Processor using Canvas and MediaRecorder API (Browser Native)
import { CONFIG } from './config.js';

class VideoProcessor {
    constructor() {
        this.currentVideo = null;
        this.selectedVideos = [];
    }

    /**
     * Load video and get metadata
     */
    async loadVideoElement(url) {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.crossOrigin = 'anonymous';
            video.preload = 'metadata';

            video.onloadedmetadata = () => {
                resolve({
                    video,
                    duration: video.duration,
                    width: video.videoWidth,
                    height: video.videoHeight
                });
            };

            video.onerror = () => {
                reject(new Error('Failed to load video'));
            };

            video.src = url;
        });
    }

    /**
     * Process single video: crop to 9:16 and trim
     */
    async processSingleVideo(videoUrl, progressCallback) {
        try {
            progressCallback?.('Loading video...');
            const { video, duration, width, height } = await this.loadVideoElement(videoUrl);

            progressCallback?.('Processing video...');

            // Target dimensions (9:16 aspect ratio)
            const targetWidth = CONFIG.video.output.width;
            const targetHeight = CONFIG.video.output.height;

            // Create canvas
            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');

            // Calculate crop dimensions to maintain aspect ratio
            const sourceAspect = width / height;
            const targetAspect = targetWidth / targetHeight;

            let sx, sy, sWidth, sHeight;

            if (sourceAspect > targetAspect) {
                // Source is wider, crop width
                sHeight = height;
                sWidth = height * targetAspect;
                sx = (width - sWidth) / 2;
                sy = 0;
            } else {
                // Source is taller, crop height
                sWidth = width;
                sHeight = width / targetAspect;
                sx = 0;
                sy = (height - sHeight) / 2;
            }

            // Set up MediaRecorder
            const stream = canvas.captureStream(30); // 30 FPS

            // Add audio track if present
            if (video.mozHasAudio || video.webkitAudioDecodedByteCount || video.audioTracks?.length) {
                try {
                    const audioContext = new AudioContext();
                    const source = audioContext.createMediaElementSource(video);
                    const dest = audioContext.createMediaStreamDestination();
                    source.connect(dest);
                    source.connect(audioContext.destination);

                    dest.stream.getAudioTracks().forEach(track => {
                        stream.addTrack(track);
                    });
                } catch (e) {
                    console.warn('Could not capture audio:', e);
                }
            }

            const chunks = [];
            const recorder = new MediaRecorder(stream, {
                mimeType: 'video/webm;codecs=vp8,opus',
                videoBitsPerSecond: 2500000 // 2.5 Mbps
            });

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            const recordingComplete = new Promise((resolve) => {
                recorder.onstop = () => {
                    const blob = new Blob(chunks, { type: 'video/webm' });
                    resolve(blob);
                };
            });

            // Start recording
            recorder.start();

            // Play and render video
            video.play();
            const targetDuration = Math.min(duration, CONFIG.video.targetDuration);
            const startTime = Date.now();

            const renderFrame = () => {
                const elapsed = (Date.now() - startTime) / 1000;

                if (elapsed < targetDuration && !video.paused && !video.ended) {
                    // Draw cropped video to canvas
                    ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);
                    requestAnimationFrame(renderFrame);
                } else {
                    video.pause();
                    recorder.stop();
                }
            };

            renderFrame();

            progressCallback?.('Finalizing video...');
            const blob = await recordingComplete;

            this.currentVideo = {
                blob: blob,
                url: URL.createObjectURL(blob),
                filename: 'processed-video.webm'
            };

            // Clean up
            video.src = '';

            return this.currentVideo;
        } catch (error) {
            console.error('Error processing video:', error);
            throw error;
        }
    }

    /**
     * Concatenate multiple videos
     */
    async concatenateVideos(videoUrls, progressCallback) {
        try {
            // Target dimensions
            const targetWidth = CONFIG.video.output.width;
            const targetHeight = CONFIG.video.output.height;

            // Create canvas
            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');

            // Set up MediaRecorder
            const stream = canvas.captureStream(30);
            const chunks = [];
            const recorder = new MediaRecorder(stream, {
                mimeType: 'video/webm;codecs=vp8,opus',
                videoBitsPerSecond: 2500000
            });

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            const recordingComplete = new Promise((resolve) => {
                recorder.onstop = () => {
                    const blob = new Blob(chunks, { type: 'video/webm' });
                    resolve(blob);
                };
            });

            // Start recording
            recorder.start();

            // Process each video sequentially
            const durationPerVideo = CONFIG.video.targetDuration / videoUrls.length;

            for (let i = 0; i < videoUrls.length; i++) {
                progressCallback?.(`Processing video ${i + 1} of ${videoUrls.length}...`);

                const { video, width, height } = await this.loadVideoElement(videoUrls[i]);

                // Calculate crop dimensions
                const sourceAspect = width / height;
                const targetAspect = targetWidth / targetHeight;

                let sx, sy, sWidth, sHeight;

                if (sourceAspect > targetAspect) {
                    sHeight = height;
                    sWidth = height * targetAspect;
                    sx = (width - sWidth) / 2;
                    sy = 0;
                } else {
                    sWidth = width;
                    sHeight = width / targetAspect;
                    sx = 0;
                    sy = (height - sHeight) / 2;
                }

                // Play and render this video segment
                video.play();
                const startTime = Date.now();

                await new Promise((resolve) => {
                    const renderFrame = () => {
                        const elapsed = (Date.now() - startTime) / 1000;

                        if (elapsed < durationPerVideo && !video.paused && !video.ended) {
                            ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);
                            requestAnimationFrame(renderFrame);
                        } else {
                            video.pause();
                            video.src = '';
                            resolve();
                        }
                    };
                    renderFrame();
                });
            }

            // Stop recording
            recorder.stop();

            progressCallback?.('Finalizing video...');
            const blob = await recordingComplete;

            this.currentVideo = {
                blob: blob,
                url: URL.createObjectURL(blob),
                filename: 'concatenated-video.webm'
            };

            return this.currentVideo;
        } catch (error) {
            console.error('Error concatenating videos:', error);
            throw error;
        }
    }

    /**
     * Convert WebM to MP4 (if needed) - Note: This is optional and requires backend
     * For now, we'll just keep it as WebM which is widely supported
     */
    async convertToMP4(webmBlob) {
        // This would require a backend server with FFmpeg
        // For now, return WebM as-is
        console.log('MP4 conversion would require backend processing');
        return webmBlob;
    }

    /**
     * Clean up current video
     */
    cleanup() {
        if (this.currentVideo?.url) {
            URL.revokeObjectURL(this.currentVideo.url);
        }
        this.currentVideo = null;
    }
}

export default VideoProcessor;
