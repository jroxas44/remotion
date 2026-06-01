import {TARGET_SAMPLE_RATE} from './constants';

export const sliceWaveformPeaks = ({
	durationInFrames,
	fps,
	peaks,
	playbackRate,
	startFrom,
}: {
	readonly peaks: Float32Array;
	readonly startFrom: number;
	readonly durationInFrames: number;
	readonly fps: number;
	readonly playbackRate: number;
}) => {
	if (peaks.length === 0) {
		return peaks;
	}

	const startTimeInSeconds = startFrom / fps;
	const durationInSeconds = (durationInFrames / fps) * playbackRate;

	const startPeakIndex = Math.floor(startTimeInSeconds * TARGET_SAMPLE_RATE);
	const endPeakIndex = Math.ceil(
		(startTimeInSeconds + durationInSeconds) * TARGET_SAMPLE_RATE,
	);

	const requestedLength = Math.max(0, endPeakIndex - startPeakIndex);
	if (requestedLength === 0) {
		return new Float32Array(0);
	}

	const result = new Float32Array(requestedLength);

	const sourceStart = Math.max(0, startPeakIndex);
	const sourceEnd = Math.min(peaks.length, endPeakIndex);

	if (sourceStart < sourceEnd) {
		const slice = peaks.subarray(sourceStart, sourceEnd);
		const targetOffset = startPeakIndex < 0 ? -startPeakIndex : 0;
		result.set(slice, targetOffset);
	}

	return result;
};
