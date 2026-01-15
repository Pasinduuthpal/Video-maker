// Video Exporter Module
import { CONFIG } from './config.js';

class VideoExporter {
    constructor(videoProcessor, effectsManager) {
        this.videoProcessor = videoProcessor;
        this.effectsManager = effectsManager;
    }

    /**
     * Export video with all effects applied
     */
    async exportVideo(text = '', progressCallback) {
        try {
            if (!this.videoProcessor.currentVideo) {
                throw new Error('No video to export');
            }

            const ffmpeg = this.videoProcessor.ffmpeg;
            if (!ffmpeg || !this.videoProcessor.loaded) {
                throw new Error('Video processor not initialized');
            }

            // Start with the base processed video
            let currentFile = this.videoProcessor.currentVideo.filename;

            // Apply all effects
            progressCallback?.('Applying effects...');
            const finalFile = await this.effectsManager.applyAllEffects(
                ffmpeg,
                currentFile,
                text,
                progressCallback
            );

            // If effects were applied, we need to update the final file
            let outputData;
            if (finalFile !== currentFile) {
                // Copy final file to output
                await ffmpeg.run('-i', finalFile, '-c', 'copy', 'final_output.mp4');
                outputData = ffmpeg.FS('readFile', 'final_output.mp4');

                // Clean up temporary files
                try {
                    ffmpeg.FS('unlink', finalFile);
                    ffmpeg.FS('unlink', 'final_output.mp4');
                } catch (e) {
                    console.warn('Cleanup warning:', e);
                }
            } else {
                // No effects applied, use current video
                outputData = this.videoProcessor.currentVideo.data;
            }

            // Create blob and URL
            const blob = new Blob([outputData.buffer], { type: 'video/mp4' });
            const url = URL.createObjectURL(blob);

            progressCallback?.('Export complete!');

            return {
                blob,
                url,
                data: outputData
            };

        } catch (error) {
            console.error('Export error:', error);
            throw new Error(`Failed to export video: ${error.message}`);
        }
    }

    /**
     * Download video to device
     */
    downloadVideo(blob, filename = 'cat-video-short.mp4') {
        try {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.style.display = 'none';

            document.body.appendChild(a);
            a.click();

            // Cleanup
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);

            console.log('Video downloaded successfully');
        } catch (error) {
            console.error('Download error:', error);
            throw new Error('Failed to download video');
        }
    }

    /**
     * Get export progress
     */
    getProgress() {
        // This could be enhanced to track actual FFmpeg progress
        return {
            stage: 'processing',
            percent: 0
        };
    }
}

export default VideoExporter;
