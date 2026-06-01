import {readFileSync} from 'node:fs';
import {RenderInternals} from '@remotion/renderer';
import type {
	BatchDeleteEffectKeyframesRequest,
	BatchDeleteEffectKeyframesResponse,
} from '@remotion/studio-shared';
import {getAllSchemaKeys} from '@remotion/studio-shared';
import {parseAst} from '../../codemods/parse-ast';
import {updateEffectKeyframes} from '../../codemods/update-keyframes/update-keyframes';
import {writeFileAndNotifyFileWatchers} from '../../file-watcher';
import {resolveFileInsideProject} from '../../helpers/resolve-file-inside-project';
import type {ApiHandler} from '../api-types';
import {
	printUndoHint,
	pushToUndoStack,
	suppressUndoStackInvalidation,
} from '../undo-stack';
import {suppressBundlerUpdateForFile} from '../watch-ignore-next-change';
import {computeEffectPropStatus} from './can-update-effect-props';
import {findJsxElementAtNodePath} from './can-update-sequence-props';
import {logEffectUpdate} from './log-updates/log-effect-update';
import {withSavePropsLock} from './save-props-mutex';

export const batchDeleteEffectKeyframesHandler: ApiHandler<
	BatchDeleteEffectKeyframesRequest,
	BatchDeleteEffectKeyframesResponse
> = ({
	input: {
		fileName,
		sequenceNodePath,
		effectIndex,
		keyframes,
		schema,
		clientId,
	},
	remotionRoot,
	logLevel,
}) =>
	withSavePropsLock(async () => {
		RenderInternals.Log.trace(
			{indent: false, logLevel},
			`[batch-delete-effect-keyframes] Received request for fileName="${fileName}" effectIndex=${effectIndex} keyframes count=${keyframes.length}`,
		);
		const {absolutePath, fileRelativeToRoot} = resolveFileInsideProject({
			remotionRoot,
			fileName,
			action: 'modify',
		});

		const fileContents = readFileSync(absolutePath, 'utf-8');

		const {
			output,
			oldValueStrings,
			newValueStrings,
			formatted,
			logLine,
			effectCallee,
		} = await updateEffectKeyframes({
			input: fileContents,
			sequenceNodePath: sequenceNodePath.nodePath,
			effectIndex,
			updates: keyframes.map(({key, frame}) => ({
				key,
				operation: {
					type: 'remove',
					frame,
				},
			})),
		});

		const keyframesDesc = keyframes
			.map(({key, frame}) => `${key} at frame ${frame}`)
			.join(', ');
		const undoPropChange = `effect keyframes restored: ${keyframesDesc}`;
		const redoPropChange = `effect keyframes deleted: ${keyframesDesc}`;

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
			entryType: 'effect-props',
			suppressHmrOnFileRestore: true,
		});
		suppressUndoStackInvalidation(absolutePath);
		suppressBundlerUpdateForFile(absolutePath);
		writeFileAndNotifyFileWatchers(absolutePath, output, clientId);

		keyframes.forEach(({key}, idx) => {
			logEffectUpdate({
				fileRelativeToRoot,
				line: logLine,
				effectName: effectCallee,
				propKey: key,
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

		const ast = parseAst(readFileSync(absolutePath, 'utf-8'));
		const jsx = findJsxElementAtNodePath(ast, sequenceNodePath.nodePath);
		if (!jsx) {
			return {
				canUpdate: false,
				effectIndex,
				reason: 'not-found',
			};
		}

		return computeEffectPropStatus({
			jsx,
			effectIndex,
			keys: getAllSchemaKeys(schema),
		});
	});
