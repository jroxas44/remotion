import {readFileSync} from 'node:fs';
import {RenderInternals} from '@remotion/renderer';
import type {
	BatchDeleteSequenceKeyframesRequest,
	BatchDeleteSequenceKeyframesResponse,
} from '@remotion/studio-shared';
import {getAllSchemaKeys} from '@remotion/studio-shared';
import {updateSequenceKeyframes} from '../../codemods/update-keyframes/update-keyframes';
import {writeFileAndNotifyFileWatchers} from '../../file-watcher';
import {resolveFileInsideProject} from '../../helpers/resolve-file-inside-project';
import type {ApiHandler} from '../api-types';
import {
	printUndoHint,
	pushToUndoStack,
	suppressUndoStackInvalidation,
} from '../undo-stack';
import {suppressBundlerUpdateForFile} from '../watch-ignore-next-change';
import {computeSequencePropsStatusFromContent} from './can-update-sequence-props';
import {logUpdate} from './log-updates/log-update';
import {withSavePropsLock} from './save-props-mutex';

export const batchDeleteSequenceKeyframesHandler: ApiHandler<
	BatchDeleteSequenceKeyframesRequest,
	BatchDeleteSequenceKeyframesResponse
> = ({
	input: {fileName, nodePath, keyframes, schema, clientId},
	remotionRoot,
	logLevel,
}) =>
	withSavePropsLock(async () => {
		RenderInternals.Log.trace(
			{indent: false, logLevel},
			`[batch-delete-sequence-keyframes] Received request for fileName="${fileName}" keyframes count=${keyframes.length}`,
		);
		const {absolutePath, fileRelativeToRoot} = resolveFileInsideProject({
			remotionRoot,
			fileName,
			action: 'modify',
		});

		const fileContents = readFileSync(absolutePath, 'utf-8');

		const {output, oldValueStrings, newValueStrings, formatted, logLine} =
			await updateSequenceKeyframes({
				input: fileContents,
				nodePath: nodePath.nodePath,
				updates: keyframes.map(({key, frame}) => ({
					key,
					operation: {
						type: 'remove',
						frame,
					},
				})),
			});

		// Build nice descriptions for undo/redo
		const keyframesDesc = keyframes
			.map(({key, frame}) => `${key} at frame ${frame}`)
			.join(', ');
		const undoPropChange = `keyframes restored: ${keyframesDesc}`;
		const redoPropChange = `keyframes deleted: ${keyframesDesc}`;

		pushToUndoStack({
			filePath: absolutePath,
			oldContents: fileContents,
			newContents: null,
			logLevel,
			remotionRoot,
			logLine,
			description: {
				undoMessage: `↩️  ${undoPropChange}`,
				redoMessage: `↪️  ${redoPropChange}`,
			},
			entryType: 'sequence-props',
			suppressHmrOnFileRestore: true,
		});
		suppressUndoStackInvalidation(absolutePath);
		suppressBundlerUpdateForFile(absolutePath);
		writeFileAndNotifyFileWatchers(absolutePath, output, clientId);

		// Log each keyframe update
		keyframes.forEach(({key}, idx) => {
			logUpdate({
				fileRelativeToRoot,
				line: logLine,
				key,
				oldValueString: oldValueStrings[idx],
				newValueString: newValueStrings[idx],
				defaultValueString: null,
				formatted,
				logLevel,
				removedProps: [],
				addedProps: [],
			});
		});

		printUndoHint(logLevel);

		const status = computeSequencePropsStatusFromContent({
			fileContents: output,
			keys: getAllSchemaKeys(schema),
			nodePath: nodePath.nodePath,
			effects: [],
		});

		return {
			canUpdate: true,
			props: status.props,
			results: [{fileName, nodePath, props: status.props}],
		};
	});
