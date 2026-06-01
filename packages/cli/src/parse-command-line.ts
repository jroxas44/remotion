import {BrowserSafeApis} from '@remotion/renderer/client';
import type {LogLevel} from '@remotion/renderer';
import {Config} from './config';
import {parsedCli} from './parsed-cli';
import {Log} from './log';

export const parseCommandLine = (command: string, logLevel: LogLevel) => {
	if (parsedCli.png) {
		throw new Error(
			'The --png flag has been removed. Use --sequence --image-format=png from now on.',
		);
	}

	if (
		parsedCli['license-key'] &&
		parsedCli['license-key'].startsWith('rm_pub_')
	) {
		Config.setPublicLicenseKey(parsedCli['license-key']);
	}

	const coreCommands = new Set([
		'render',
		'still',
		'studio',
		'preview',
		'compositions',
		'bundle',
	]);

	if (coreCommands.has(command)) {
		const validFlags = new Set([
			...Object.values(BrowserSafeApis.options)
				.map((opt: any) => opt.cliFlag)
				.filter(Boolean),
			'image-format',
			'public-dir',
			'output',
			'png',
			'quality',
			'quiet',
			'q',
			'help',
			'browser-args',
			'license-key',
		]);

		const passedFlags = Object.keys(parsedCli).filter(
			(key) => key !== '_' && key !== '--',
		);

		for (const flag of passedFlags) {
			if (!validFlags.has(flag)) {
				Log.warn(
					{logLevel, indent: false},
					`Warning: Unknown command-line flag --${flag} was passed.`,
				);
				Log.warn(
					{logLevel, indent: false},
					'If you intended to pass props to your composition, use --props instead.',
				);
				Log.warn(
					{logLevel, indent: false},
					'See https://remotion.dev/docs/parameterized-rendering for details.',
				);
			}
		}
	}
};

