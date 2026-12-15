// Builds the Power Platform folder from dist-dataverse/ into ../output/power-platform/.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const code = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const target = code('../output/power-platform');
mkdirSync(`${target}/web-resources`, { recursive: true });

// The page first: the setup page shows its address. Types: 1 web page, 3 script.
const files = [
  { file: 'index.html', type: 1 },
  { file: 'app.js', type: 3 },
].map(({ file, type }) => {
  copyFileSync(code(`dist-dataverse/${file}`), `${target}/web-resources/${file}`);
  return { name: `brk_/bricks/${file}`, type, content: readFileSync(code(`dist-dataverse/${file}`)).toString('base64') };
});

const setup = readFileSync(code('dataverse/setup.template.html'), 'utf8').replace('__FILES__', () => JSON.stringify(files));
writeFileSync(`${target}/bricks-setup.html`, setup);
copyFileSync(code('dataverse/GUIDE.md'), `${target}/README.md`);
console.log(`Package written to ${target}`);
