// Video Processor using FFmpeg.wasm
import { CONFIG } from './config.js';

class VideoProcessor {
    constructor() {
        this.ffmpeg = null;
        this.loaded = false;
        this.currentVideo = null;
        this.selectedVideos = [];
    }

    /**
     * Load FFmpeg.wasm library
     */
    async loadFFmpeg() {
        if (this.loaded) return;

        try {
            // Load FFmpeg from CDN
            const { createFFmpeg, fetchFile } = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js');

            this.ffmpeg = createFFmpeg({
                log: true,
                corePath: 'https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js',
            });

            await this.ffmpeg.load();
            this.loaded = true;
            console.log('FFmpeg loaded successfully');
        } catch (error) {
            console.error('Failed to load FFmpeg:', error);
            throw new Error('Failed to load video processor. Please refresh the page.');
        }
    }

    /**
     * Download video from URL
     */
    async downloadVideo(url, filename = 'input.mp4') {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const arrayBuffer = await blob.arrayBuffer();

            // Write to FFmpeg virtual filesystem
            this.ffmpeg.FS('writeFile', filename, new Uint8Array(arrayBuffer));
            return filename;
        } catch (error) {
            console.error('Failed to download video:', error);
            throw new Error('Failed to download video');
        }
    }

    /**
     * Get video metadata (duration, dimensions)
     */
    async getVideoMetadata(filename) {
        try {
            await this.ffmpeg.run('-i', filename);
        } catch (error) {
            // FFmpeg returns error when just probing, but we can parse the output
            const output = error.message || '';

            // Extract duration
            const durationMatch = output.match(/Duration: (\d{2}):(\d{2}):(\d{2}\.\d{2})/);
            let duration = 0;
            if (durationMatch) {
                const hours = parseInt(durationMatch[1]);
                const minutes = parseInt(durationMatch[2]);
                const seconds = parseFloat(durationMatch[3]);
                duration = hours * 3600 + minutes * 60 + seconds;
            }

            // Extract dimensions
            const dimensionsMatch = output.match(/(\d{3,5})x(\d{3,5})/);
            let width = 1920, height = 1080;
            if (dimensionsMatch) {
                width = parseInt(dimensionsMatch[1]);
                height = parseInt(dimensionsMatch[2]);
            }

            return { duration, width, height };
        }
    }

    /**
     * Trim video to target duration
     */
    async trimVideo(inputFile, outputFile, duration = CONFIG.video.targetDuration) {
        try {
            await this.ffmpeg.run(
                '-i', inputFile,
                '-t', duration.toString(),
                '-c', 'copy',
                outputFile
            );
            return outputFile;
        } catch (error) {
            console.error('Failed to trim video:', error);
            throw new Error('Failed to trim video');
        }
    }

    /**
     * Convert video to 9:16 aspect ratio
     */
    async convertTo9x16(inputFile, outputFile) {
        const { width: targetWidth, height: targetHeight } = CONFIG.video.output;

        try {
            // Scale and crop to 9:16 with padding if needed
            await this.ffmpeg.run(
                '-i', inputFile,
                '-vf', `scale=${targetWidth}:${targetHeight}:force_original_aspect_ratio=increase,crop=${targetWidth}:${targetHeight}`,
                '-c:v', CONFIG.video.output.codec,
                '-preset', CONFIG.video.output.preset,
                '-crf', CONFIG.video.output.crf.toString(),
                '-c:a', 'aac',
                '-b:a', CONFIG.video.output.audioBitrate,
                outputFile
            );
            return outputFile;
        } catch (error) {
            console.error('Failed to convert aspect ratio:', error);
            throw new Error('Failed to convert video aspect ratio');
        }
    }

    /**
     * Process single video: download, trim, and convert
     */
    async processSingleVideo(videoUrl, progressCallback) {
        try {
            // Ensure FFmpeg is loaded
            if (!this.loaded) {
                progressCallback?.('Loading video processor...');
                await this.loadFFmpeg();
            }

            // Download video
            progressCallback?.('Downloading video...');
            const inputFile = await this.downloadVideo(videoUrl, 'input.mp4');

            // Get metadata
            progressCallback?.('Analyzing video...');
            const metadata = await this.getVideoMetadata(inputFile);
            console.log('Video metadata:', metadata);

            // Trim to 15 seconds
            progressCallback?.('Trimming video...');
            const trimmedFile = 'trimmed.mp4';
            await this.trimVideo(inputFile, trimmedFile);

            // Convert to 9:16
            progressCallback?.('Converting to 9:16 format...');
            const outputFile = 'output.mp4';
            await this.convertTo9x16(trimmedFile, outputFile);

            // Read the processed video
            const data = this.ffmpeg.FS('readFile', outputFile);

            // Clean up
            this.ffmpeg.FS('unlink', inputFile);
            this.ffmpeg.FS('unlink', trimmedFile);

            this.currentVideo = {
                data: data,
                blob: new Blob([data.buffer], { type: 'video/mp4' }),
                url: URL.createObjectURL(new Blob([data.buffer], { type: 'video/mp4' })),
                filename: outputFile
            };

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
            if (!this.loaded) {
                progressCallback?.('Loading video processor...');
                await this.loadFFmpeg();
            }

            const processedFiles = [];

            // Process each video
            for (let i = 0; i < videoUrls.length; i++) {
                progressCallback?.(`Processing video ${i + 1} of ${videoUrls.length}...`);

                const inputFile = await this.downloadVideo(videoUrls[i], `input${i}.mp4`);
                const trimmedFile = `trimmed${i}.mp4`;
                const convertedFile = `converted${i}.mp4`;

                // Calculate duration per video to fit in 15 seconds total
                const durationPerVideo = CONFIG.video.targetDuration / videoUrls.length;

                await this.trimVideo(inputFile, trimmedFile, durationPerVideo);
                await this.convertTo9x16(trimmedFile, convertedFile);

                processedFiles.push(convertedFile);

                // Clean up intermediate files
                this.ffmpeg.FS('unlink', inputFile);
                this.ffmpeg.FS('unlink', trimmedFile);
            }

            // Create concat file
            const concatContent = processedFiles.map(f => `file '${f}'`).join('\n');
            this.ffmpeg.FS('writeFile', 'concat.txt', concatContent);

            // Concatenate
            progressCallback?.('Merging videos...');
            await this.ffmpeg.run(
                '-f', 'concat',
                '-safe', '0',
                '-i', 'concat.txt',
                '-c', 'copy',
                'output.mp4'
            );

            // Read the final video
            const data = this.ffmpeg.FS('readFile', 'output.mp4');

            // Clean up
            processedFiles.forEach(f => this.ffmpeg.FS('unlink', f));
            this.ffmpeg.FS('unlink', 'concat.txt');

            this.currentVideo = {
                data: data,
                blob: new Blob([data.buffer], { type: 'video/mp4' }),
                url: URL.createObjectURL(new Blob([data.buffer], { type: 'video/mp4' })),
                filename: 'output.mp4'
            };

            return this.currentVideo;
        } catch (error) {
            console.error('Error concatenating videos:', error);
            throw error;
        }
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
