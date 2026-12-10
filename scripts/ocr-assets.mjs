import { createRequire } from 'node:module';
import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const directory = (name) => dirname(require.resolve(name + '/package.json'));
const output = join(process.cwd(), 'public', 'ocr');
await mkdir(output, { recursive: true });
const tasks = [
  [join(directory('tesseract.js'), 'dist', 'worker.min.js'), 'worker.min.js'],
  [join(directory('tesseract.js'), 'dist', 'worker.min.js.LICENSE.txt'), 'worker.min.js.LICENSE.txt'],
  [join(directory('tesseract.js-core'), 'tesseract-core-lstm.wasm.js'), 'tesseract-core-lstm.wasm.js'],
];
for (const language of ['eng', 'hin']) {
  tasks.push([join(directory('@tesseract.js-data/' + language), '4.0.0_best_int', language + '.traineddata.gz'), language + '.traineddata.gz']);
}
await Promise.all(tasks.map(([source, name]) => copyFile(source, join(output, name))));
await mkdir('public/icons', { recursive: true });
const shield = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0d1211"/><path d="M256 124l103 42v84c0 61-45 109-103 137-58-28-103-76-103-137v-84z" fill="#174333" stroke="#72f0ad" stroke-width="12"/><path d="m210 253 32 32 62-67" fill="none" stroke="#a9ffd1" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>');
await Promise.all([192, 512].map(size => sharp(shield).resize(size).png().toFile(`public/icons/shield-${size}.png`)));
