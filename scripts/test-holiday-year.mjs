// Runs the built node with a stubbed HTTP helper and checks which holiday years reach the API.
// Run after `npm run build`. Sends no real requests.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { NodeOperationError } = require('n8n-workflow');
const { IrrigatingIntelligence } = require('../dist/nodes/IrrigatingIntelligence/IrrigatingIntelligence.node.js');

const node = new IrrigatingIntelligence();
const TIMEZONE = 'Australia/Brisbane';
const CURRENT = Number(new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, year: 'numeric' }).format(new Date()));

/** Executes the node with one item per year; returns the years sent, the output and any thrown error. */
async function run(years, continueOnFail) {
	const sent = [];
	const context = {
		getInputData: () => years.map(() => ({ json: {} })),
		getNodeParameter: (name, i, fallback) =>
			({ operation: 'au-holidays', holidayState: 'QLD', year: years[i] })[name] ?? fallback,
		getTimezone: () => TIMEZONE,
		getNode: () => ({ id: '1', name: 'Test', type: 'test', typeVersion: 1, position: [0, 0], parameters: {} }),
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				sent.push(options.qs.year);
				return { ok: true };
			},
		},
	};
	try {
		const [output] = await node.execute.call(context);
		return { sent, output };
	} catch (error) {
		return { sent, error };
	}
}

const accepted = [
	[0, CURRENT], ['0', CURRENT], ['', CURRENT], [null, CURRENT], [undefined, CURRENT],
	[2000, 2000], [CURRENT, CURRENT], [2100, 2100], ['2028', 2028], [' 2028 ', 2028],
];
const rejected = [1, 1999, '1999', 2101, -1, 2027.5, '2027.5', 'next year', NaN, Infinity, true, [2027], {}];

let failed = 0;
function check(label, ok, detail) {
	if (!ok) failed++;
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
}
const show = (value) => (typeof value === 'number' ? String(value) : JSON.stringify(value));

for (const continueOnFail of [false, true]) {
	const mode = `continueOnFail=${continueOnFail}`;
	for (const [year, want] of accepted) {
		const { sent, error } = await run([year], continueOnFail);
		check(`${mode} year ${show(year)}`, !error && sent.length === 1 && sent[0] === want, `sent ${show(sent)}`);
	}
	for (const year of rejected) {
		// The bad item comes second, so the reported item index has to be 1.
		const { sent, output, error } = await run([2027, year, 2028], continueOnFail);
		const ok = continueOnFail
			? !error && sent.join() === '2027,2028' && output.length === 3 &&
				/^Year must be/.test(output[1].json.error) && output[1].pairedItem.item === 1
			: error instanceof NodeOperationError && /^Year must be/.test(error.message) &&
				error.context.itemIndex === 1 && sent.join() === '2027';
		check(`${mode} year ${show(year)} rejected`, ok, `sent ${show(sent)}; ${error?.description ?? output?.[1].json.error}`);
	}
}

console.log(failed ? `${failed} check(s) failed` : 'All holiday year checks passed');
process.exit(failed ? 1 : 0);
