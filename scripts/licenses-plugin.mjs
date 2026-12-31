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

    // Models, materials and map data. Every file in public/assets needs a line in the credits.json of its folder.
    const credits = readdirSync('public/assets').sort().flatMap((zone) => {
      const lines = JSON.parse(readFileSync(`public/assets/${zone}/credits.json`, 'utf8'));
      const missing = readdirSync(`public/assets/${zone}`).filter((file) => file !== 'credits.json' && !Object.keys(lines).some((id) => file.startsWith(id)));
      if (missing.length) this.error(`public/assets/${zone}: no credit for ${missing.join(', ')}`);
      return Object.values(lines);
    });
    const channels = [...new Set(Object.values(JSON.parse(readFileSync('src/learn/videos.json', 'utf8'))).map(({ channel }) => channel))].sort((a, b) => a.localeCompare(b));
    this.emitFile({ type: 'asset', fileName: 'credits.txt', source: `GISW Open World

Campus map, libraries and parks: © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright
Font Andika: SIL International, OFL 1.1
Software: see licenses.txt

Models, materials and light

${[...new Set(credits)].sort().join('\n')}

Learning videos: played by YouTube, not part of this game, © their channels

${channels.join('\n')}
` });
  },
});
