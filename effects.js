// Effects and Animations Module
import { CONFIG } from './config.js';

class EffectsManager {
    constructor() {
        this.activeEffects = {
            transition: null,
            filter: 'none',
            textAnimation: null,
            overlays: []
        };
    }

    /**
     * Apply text overlay with animation to video
     */
    async applyTextOverlay(ffmpeg, inputFile, outputFile, text, animation = 'fade-in') {
        if (!text || text.trim() === '') {
            return inputFile; // No text, return original
        }

        try {
            const animationConfig = CONFIG.effects.textAnimations.find(a => a.id === animation);
            const duration = animationConfig?.duration || 1;

            // Create filter for text with animation
            let textFilter = `drawtext=text='${text.replace(/'/g, "\\'")}':`;
            textFilter += `fontsize=60:fontcolor=white:`;
            textFilter += `x=(w-text_w)/2:y=(h-text_h)/2:`;
            textFilter += `borderw=3:bordercolor=black:`;

            // Add animation based on type
            switch (animation) {
                case 'fade-in':
                    textFilter += `alpha='if(lt(t,${duration}),t/${duration},1)'`;
                    break;
                case 'slide-up':
                    textFilter += `y='if(lt(t,${duration}),h-(h-((h-text_h)/2))*(t/${duration}),(h-text_h)/2)'`;
                    break;
                case 'scale':
                    textFilter += `fontsize='if(lt(t,${duration}),60*(t/${duration}),60)'`;
                    break;
                default:
                    textFilter += `enable='gte(t,0)'`;
            }

            await ffmpeg.run(
                '-i', inputFile,
                '-vf', textFilter,
                '-codec:a', 'copy',
                outputFile
            );

            return outputFile;
        } catch (error) {
            console.error('Failed to apply text overlay:', error);
            return inputFile; // Return original on error
        }
    }

    /**
     * Apply color filter to video
     */
    async applyFilter(ffmpeg, inputFile, outputFile, filterType = 'none') {
        if (filterType === 'none') {
            return inputFile;
        }

        const filter = CONFIG.effects.filters.find(f => f.id === filterType);
        if (!filter || !filter.values) {
            return inputFile;
        }

        try {
            let filterString = '';
            const values = filter.values;

            // Build filter chain
            if (values.saturation) {
                filterString += `eq=saturation=${values.saturation}:`;
            }
            if (values.contrast) {
                filterString += `eq=contrast=${values.contrast}:`;
            }
            if (values.brightness !== undefined) {
                filterString += `eq=brightness=${(values.brightness - 1) * 0.1}:`;
            }

            // Remove trailing colon
            filterString = filterString.replace(/:$/, '');

            if (filterString) {
                await ffmpeg.run(
                    '-i', inputFile,
                    '-vf', filterString,
                    '-codec:a', 'copy',
                    outputFile
                );
                return outputFile;
            }

            return inputFile;
        } catch (error) {
            console.error('Failed to apply filter:', error);
            return inputFile;
        }
    }

    /**
     * Apply vignette overlay
     */
    async applyVignette(ffmpeg, inputFile, outputFile, intensity = 0.5) {
        try {
            const vignetteFilter = `vignette=angle=PI/4:intensity=${intensity}`;

            await ffmpeg.run(
                '-i', inputFile,
                '-vf', vignetteFilter,
                '-codec:a', 'copy',
                outputFile
            );

            return outputFile;
        } catch (error) {
            console.error('Failed to apply vignette:', error);
            return inputFile;
        }
    }

    /**
     * Apply border overlay
     */
    async applyBorder(ffmpeg, inputFile, outputFile, color = '#ffffff', width = 10) {
        try {
            const borderFilter = `pad=width=iw+${width * 2}:height=ih+${width * 2}:x=${width}:y=${width}:color=${color}`;

            await ffmpeg.run(
                '-i', inputFile,
                '-vf', borderFilter,
                '-codec:a', 'copy',
                outputFile
            );

            return outputFile;
        } catch (error) {
            console.error('Failed to apply border:', error);
            return inputFile;
        }
    }

    /**
     * Apply all effects to a video
     */
    async applyAllEffects(ffmpeg, inputFile, text = '', progressCallback) {
        let currentFile = inputFile;
        let tempFile = '';
        let fileCounter = 0;

        try {
            // Apply filter
            if (this.activeEffects.filter && this.activeEffects.filter !== 'none') {
                progressCallback?.('Applying color filter...');
                tempFile = `temp_filter_${fileCounter++}.mp4`;
                currentFile = await this.applyFilter(ffmpeg, currentFile, tempFile, this.activeEffects.filter);
            }

            // Apply text overlay
            if (text && text.trim() !== '') {
                progressCallback?.('Adding text overlay...');
                tempFile = `temp_text_${fileCounter++}.mp4`;
                currentFile = await this.applyTextOverlay(
                    ffmpeg,
                    currentFile,
                    tempFile,
                    text,
                    this.activeEffects.textAnimation || 'fade-in'
                );
            }

            // Apply vignette if enabled
            if (this.activeEffects.overlays.includes('vignette')) {
                progressCallback?.('Adding vignette...');
                tempFile = `temp_vignette_${fileCounter++}.mp4`;
                currentFile = await this.applyVignette(ffmpeg, currentFile, tempFile);
            }

            // Apply border if enabled
            if (this.activeEffects.overlays.includes('border')) {
                progressCallback?.('Adding border...');
                tempFile = `temp_border_${fileCounter++}.mp4`;
                currentFile = await this.applyBorder(ffmpeg, currentFile, tempFile);
            }

            return currentFile;
        } catch (error) {
            console.error('Error applying effects:', error);
            throw error;
        }
    }

    /**
     * Set active transition
     */
    setTransition(transitionId) {
        this.activeEffects.transition = transitionId;
    }

    /**
     * Set active filter
     */
    setFilter(filterId) {
        this.activeEffects.filter = filterId;
    }

    /**
     * Set text animation
     */
    setTextAnimation(animationId) {
        this.activeEffects.textAnimation = animationId;
    }

    /**
     * Toggle overlay
     */
    toggleOverlay(overlayId) {
        const index = this.activeEffects.overlays.indexOf(overlayId);
        if (index > -1) {
            this.activeEffects.overlays.splice(index, 1);
        } else {
            this.activeEffects.overlays.push(overlayId);
        }
    }

    /**
     * Get active effects
     */
    getActiveEffects() {
        return { ...this.activeEffects };
    }

    /**
     * Reset all effects
     */
    reset() {
        this.activeEffects = {
            transition: null,
            filter: 'none',
            textAnimation: null,
            overlays: []
        };
    }
}

export default EffectsManager;
