import { readdirSync, readFileSync } from 'node:fs';

/** Most licences ask for their text to travel with the code, so the build puts them into licenses.txt. */
export const licenses = () => ({
  name: 'licenses',
  apply: 'build',
  generateBundle() {
    const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
    const source = Object.keys(dependencies)
      .map((name) => {
        const folder = `node_modules/${name}`;
        const { version, license } = JSON.parse(readFileSync(`${folder}/package.json`, 'utf8'));
        const texts = readdirSync(folder)
          .filter((file) => /^(licen[cs]e|notice)/i.test(file))
          .map((file) => readFileSync(`${folder}/${file}`, 'utf8').trim());
        if (texts.length === 0) this.error(`${name} has no licence file`);
        return `${name} ${version} (${license})\n\n${texts.join('\n\n')}`;
      })
      .concat(readFileSync('src/vendor/crypto-manager/LICENSES.txt', 'utf8').trim())
      .join(`\n\n${'='.repeat(78)}\n\n`);
    this.emitFile({ type: 'asset', fileName: 'licenses.txt', source });
  },
});
