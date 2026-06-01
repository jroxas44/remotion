import {
	optimisticDeleteEffectKeyframe,
	optimisticDeleteSequenceKeyframe,
	optimisticBatchDeleteSequenceKeyframes,
	optimisticBatchDeleteEffectKeyframes,
} from '@remotion/studio-shared';
import type {SequencePropsSubscriptionKey, SequenceSchema} from 'remotion';
import {callApi} from '../call-api';
import {enqueueSavePropChange} from './save-prop-queue';
import type {SetCodeValues} from './save-sequence-prop';

export const callDeleteSequenceKeyframe = ({
	fileName,
	nodePath,
	fieldKey,
	sourceFrame,
	schema,
	setCodeValues,
	clientId,
}: {
	fileName: string;
	nodePath: SequencePropsSubscriptionKey;
	fieldKey: string;
	sourceFrame: number;
	schema: SequenceSchema;
	setCodeValues: SetCodeValues;
	clientId: string;
}): Promise<void> => {
	return enqueueSavePropChange({
		nodePath,
		setCodeValues,
		applyOptimistic: (prev) =>
			optimisticDeleteSequenceKeyframe({
				previous: prev,
				fieldKey,
				frame: sourceFrame,
			}),
		apiCall: () =>
			callApi('/api/delete-sequence-keyframe', {
				fileName,
				nodePath,
				key: fieldKey,
				frame: sourceFrame,
				schema,
				clientId,
			}),
		errorLabel: 'Could not delete keyframe',
	});
};

export const callDeleteEffectKeyframe = ({
	fileName,
	nodePath,
	effectIndex,
	fieldKey,
	sourceFrame,
	schema,
	setCodeValues,
	clientId,
}: {
	fileName: string;
	nodePath: SequencePropsSubscriptionKey;
	effectIndex: number;
	fieldKey: string;
	sourceFrame: number;
	schema: SequenceSchema;
	setCodeValues: SetCodeValues;
	clientId: string;
}): Promise<void> => {
	return enqueueSavePropChange({
		nodePath,
		setCodeValues,
		applyOptimistic: (prev) =>
			optimisticDeleteEffectKeyframe({
				previous: prev,
				effectIndex,
				fieldKey,
				frame: sourceFrame,
			}),
		apiCall: () =>
			callApi('/api/delete-effect-keyframe', {
				fileName,
				sequenceNodePath: nodePath,
				effectIndex,
				key: fieldKey,
				frame: sourceFrame,
				schema,
				clientId,
			}),
		errorLabel: 'Could not delete keyframe',
	});
};

export const callBatchDeleteSequenceKeyframes = ({
	fileName,
	nodePath,
	keyframes,
	schema,
	setCodeValues,
	clientId,
}: {
	fileName: string;
	nodePath: SequencePropsSubscriptionKey;
	keyframes: Array<{key: string; frame: number}>;
	schema: SequenceSchema;
	setCodeValues: SetCodeValues;
	clientId: string;
}): Promise<void> => {
	return enqueueSavePropChange({
		nodePath,
		setCodeValues,
		applyOptimistic: (prev) =>
			optimisticBatchDeleteSequenceKeyframes({
				previous: prev,
				keyframes,
			}),
		apiCall: () =>
			callApi('/api/batch-delete-sequence-keyframes', {
				fileName,
				nodePath,
				keyframes,
				schema,
				clientId,
			}),
		errorLabel: 'Could not batch delete keyframes',
	});
};

export const callBatchDeleteEffectKeyframes = ({
	fileName,
	nodePath,
	effectIndex,
	keyframes,
	schema,
	setCodeValues,
	clientId,
}: {
	fileName: string;
	nodePath: SequencePropsSubscriptionKey;
	effectIndex: number;
	keyframes: Array<{key: string; frame: number}>;
	schema: SequenceSchema;
	setCodeValues: SetCodeValues;
	clientId: string;
}): Promise<void> => {
	return enqueueSavePropChange({
		nodePath,
		setCodeValues,
		applyOptimistic: (prev) =>
			optimisticBatchDeleteEffectKeyframes({
				previous: prev,
				effectIndex,
				keyframes,
			}),
		apiCall: () =>
			callApi('/api/batch-delete-effect-keyframes', {
				fileName,
				nodePath,
				effectIndex,
				keyframes,
				schema,
				clientId,
			}),
		errorLabel: 'Could not batch delete keyframes',
	});
};
