#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { create, UserError } from '../lib/create.js';

const USAGE = `Copy a live Gno.land app and make it yours.

  sourdough new <template> <folder> [options]

  --title "Coffee Club"   title shown in your app
  --accent "#FF7A1A"      accent color
  --address g1...         your address, used in the package path
  --network onyx-1        onyx-1 (default) or gnoland-1
`;

try {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        title: { type: 'string' },
        accent: { type: 'string' },
        address: { type: 'string' },
        network: { type: 'string', default: 'onyx-1' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    throw new UserError(error.message);
  }
  const { values, positionals } = parsed;
  const { help, ...options } = values;
  const [command, template, folder, ...extra] = positionals;
  if (help || !command) {
    console.log(USAGE);
  } else {
    if (command !== 'new' || extra.length) throw new UserError(`Unknown command.\n\n${USAGE}`);
    await create({ template, folder, ...options }, (step, text) => console.log(`[${step}/5] ${text}`));
    console.log(`\nNext: cd ${folder} && npm install && npm run dev`);
  }
} catch (error) {
  console.error(error instanceof UserError ? `\n${error.message}` : error);
  process.exitCode = 1;
}
