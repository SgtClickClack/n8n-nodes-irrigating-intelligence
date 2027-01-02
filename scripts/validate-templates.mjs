// Checks every workflow in templates/ against the built node. Run `npm run build` first.
//   node scripts/validate-templates.mjs              check the templates
//   node scripts/validate-templates.mjs --self-test  also prove that broken templates are caught
// Development only: package.json "files" ships dist/, so this is not in the npm package.
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { NodeHelpers } = require('n8n-workflow');
const pkg = require('../package.json');
const { IrrigatingIntelligence } = require('../dist/nodes/IrrigatingIntelligence/IrrigatingIntelligence.node.js');

const description = new IrrigatingIntelligence().description;
const NODE_TYPE = `${pkg.name}.${description.name}`;
const FREE_TIER_PER_MINUTE = 5;
const LOOP = 'n8n-nodes-base.splitInBatches';
const templatesDir = new URL('../templates/', import.meta.url);

const isExpression = (value) => typeof value === 'string' && value.startsWith('=');

/** Checks one value against its property definition in the built node. */
function checkValue(prop, value, path) {
	if (isExpression(value)) {
		return prop.noDataExpression ? [`${path} does not accept an expression`] : [];
	}
	if (prop.type === 'options' && !prop.options.some((o) => o.value === value)) {
		return [`${path} has the unknown value "${value}" (allowed: ${prop.options.map((o) => o.value).join(', ')})`];
	}
	if (prop.type === 'collection') {
		return Object.entries(value).flatMap(([key, inner]) => {
			const option = prop.options.find((o) => o.name === key);
			return option ? checkValue(option, inner, `${path}.${key}`) : [`${path}.${key} is not a field of this operation`];
		});
	}
	if (prop.type === 'boolean' && typeof value !== 'boolean') return [`${path} must be true or false`];
	if (prop.type === 'number') {
		const { minValue = -Infinity, maxValue = Infinity } = prop.typeOptions ?? {};
		if (typeof value !== 'number' || value < minValue || value > maxValue) return [`${path} is not a number in range`];
	}
	return [];
}

/** Checks the type version, resource, operation and fields of one Irrigating Intelligence node. */
function checkApiNode(node) {
	const problems = [];
	if (![description.version].flat().includes(node.typeVersion)) problems.push(`unknown typeVersion ${node.typeVersion}`);

	const values = { ...node.parameters };
	const visible = [];
	// Properties are declared parent first, so defaults fill in as we go.
	for (const prop of description.properties) {
		if (!NodeHelpers.displayParameter(values, prop, node, description)) continue;
		visible.push(prop.name);
		values[prop.name] ??= prop.default;
		problems.push(...checkValue(prop, values[prop.name], prop.name));
		if (prop.required && values[prop.name] === '') problems.push(`required field ${prop.name} is empty`);
	}
	for (const key of Object.keys(node.parameters)) {
		if (!visible.includes(key)) problems.push(`${key} is not a field of operation "${values.operation}"`);
	}
	return problems;
}

/** n8n caps Retry On Fail at 5 tries and a 5000 ms wait, and applies defaults of 3 and 1000. */
function checkRetry(node) {
	if (!node.retryOnFail) return [];
	const problems = [];
	if (!(node.maxTries >= 2 && node.maxTries <= 5)) problems.push('maxTries must be 2 to 5');
	if (!(node.waitBetweenTries >= 0 && node.waitBetweenTries <= 5000)) problems.push('waitBetweenTries must be 0 to 5000');
	return problems;
}

/** Looped API calls, counting every retry, must fit the free tier and be followed by a wait of a minute. */
function checkLoopPacing(nodes) {
	const loop = nodes.find((n) => n.type === LOOP);
	const apiNodes = nodes.filter((n) => n.type === NODE_TYPE);
	if (!loop || apiNodes.length === 0) return [];
	const perItem = apiNodes.reduce((sum, n) => sum + (n.retryOnFail ? n.maxTries : 1), 0);
	const calls = perItem * (loop.parameters.batchSize ?? 1);
	const problems = [];
	if (calls > FREE_TIER_PER_MINUTE) {
		problems.push(`one loop can make ${calls} API calls, the free tier allows ${FREE_TIER_PER_MINUTE} a minute`);
	}
	const seconds = nodes
		.filter((n) => n.type === 'n8n-nodes-base.wait' && n.parameters.unit === 'seconds')
		.map((n) => Math.max(...(String(n.parameters.amount).match(/\d+/g) ?? [0]).map(Number)));
	if (!seconds.some((s) => s >= 60)) problems.push('the loop has no wait of 60 seconds or more');
	return problems;
}

function validate(text) {
	const workflow = JSON.parse(text);
	const { nodes, connections } = workflow;
	const problems = [];
	if (!workflow.name) problems.push('the workflow has no name');

	for (const key of ['id', 'name']) {
		const seen = new Set();
		for (const node of nodes) {
			if (!node[key]) problems.push(`a node has no ${key}`);
			if (seen.has(node[key])) problems.push(`duplicate node ${key} "${node[key]}"`);
			seen.add(node[key]);
		}
	}

	const names = new Set(nodes.map((n) => n.name));
	for (const [source, outputs] of Object.entries(connections)) {
		if (!names.has(source)) problems.push(`connection from the missing node "${source}"`);
		for (const target of Object.values(outputs).flat(2)) {
			if (target && !names.has(target.node)) problems.push(`"${source}" connects to the missing node "${target.node}"`);
		}
	}
	for (const [, name] of text.matchAll(/\$\('([^']+)'\)/g)) {
		if (!names.has(name)) problems.push(`an expression refers to the missing node "${name}"`);
	}

	for (const node of nodes) {
		const found = [];
		if (node.type === NODE_TYPE) found.push(...checkApiNode(node));
		else if (!/^(n8n-nodes-base|@n8n\/n8n-nodes-langchain)\./.test(node.type)) found.push(`unknown node type ${node.type}`);
		if (typeof node.typeVersion !== 'number') found.push('typeVersion is not a number');
		found.push(...checkRetry(node));
		if (node.onError === 'continueErrorOutput' && node.type === NODE_TYPE && !connections[node.name]?.main?.[1]?.length) {
			found.push('the error output is on but not connected');
		}
		for (const credential of Object.values(node.credentials ?? {})) {
			if (!['', 'YOUR_CREDENTIAL_ID'].includes(credential.id)) found.push('contains a real credential id');
		}
		problems.push(...found.map((p) => `${node.name}: ${p}`));
	}

	if (/kb_(free|live)_\w{6,}/.test(text)) problems.push('contains an API key');
	problems.push(...checkLoopPacing(nodes));
	return problems;
}

/** Each case breaks the onboarding template in one way. The validator must report the expected problem. */
const SELF_TESTS = [
	['wrong operation name', /operation has the unknown value "abn-gst-kyb"/, (w, api) => (api.parameters.operation = 'abn-gst-kyb')],
	['operation from another resource', /operation has the unknown value "domain-intel"/, (w, api) => (api.parameters.operation = 'domain-intel')],
	['unknown field', /abnNumber is not a field/, (w, api) => (api.parameters.abnNumber = '1')],
	['empty required field', /required field abn is empty/, (w, api) => (api.parameters.abn = '')],
	['wrong typeVersion', /unknown typeVersion 2/, (w, api) => (api.typeVersion = 2)],
	['renamed node', /missing node/, (w, api) => (api.name = 'Renamed')],
	['duplicate id', /duplicate node id/, (w, api) => (w.nodes[0].id = api.id)],
	['error output not connected', /error output is on but not connected/, (w, api) => w.connections[api.name].main.pop()],
	['too many retries', /API calls, the free tier allows/, (w, api) => (api.maxTries = 5)],
	['retry wait above the n8n cap', /waitBetweenTries must be/, (w, api) => (api.waitBetweenTries = 15000)],
	['embedded API key', /contains an API key/, (w) => (w.name = ['kb', 'free', 'abcdef123456'].join('_'))],
];

function selfTest() {
	const source = readFileSync(new URL('01-australian-kyb-onboarding.json', templatesDir), 'utf8');
	let missed = 0;
	for (const [label, expected, breakIt] of SELF_TESTS) {
		const workflow = JSON.parse(source);
		breakIt(workflow, workflow.nodes.find((n) => n.type === NODE_TYPE));
		const match = validate(JSON.stringify(workflow)).find((p) => expected.test(p));
		if (!match) missed++;
		console.log(`${match ? 'caught' : 'MISSED'}  ${label}${match ? `: ${match}` : ''}`);
	}
	return missed;
}

let failures = 0;
for (const file of readdirSync(templatesDir).filter((f) => f.endsWith('.json')).sort()) {
	const problems = validate(readFileSync(new URL(file, templatesDir), 'utf8'));
	failures += problems.length;
	console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${file}`);
	for (const problem of problems) console.log(`      ${problem}`);
}
if (process.argv.includes('--self-test')) failures += selfTest();
process.exitCode = failures ? 1 : 0;
