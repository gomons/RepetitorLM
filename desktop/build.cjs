const { packager } = require('@electron/packager');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { createReadStream } = require('node:fs');
const { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const tag = 'b12839';
const checksum = '84a10eecb8f9094c177f209e40d12620a261bd7a48207dc2bd176eea5f67a355';

async function build() {
  const stage = await mkdtemp(join(tmpdir(), 'repetitor-build-'));
  try {
    const source = join(stage, 'app');
    const engine = join(stage, 'engine');
    const archive = join(stage, 'llama.tar.gz');
    await mkdir(source);
    await mkdir(engine);
    const asset = 'llama-' + tag + '-bin-macos-arm64.tar.gz';
    execFileSync('curl', ['--fail', '--location', '--output', archive,
      'https://github.com/ggml-org/llama.cpp/releases/download/' + tag + '/' + asset], { stdio: 'inherit' });
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive)) hash.update(chunk);
    if (hash.digest('hex') !== checksum) throw Error('llama.cpp archive checksum mismatch');
    execFileSync('tar', ['-xzf', archive, '-C', engine]);
    const entries = await readdir(engine, { recursive: true });
    const binary = entries.find(path => path.endsWith('/llama-server') || path === 'llama-server');
    if (!binary) throw Error('llama-server is missing from the archive');
    const bundledEngine = join(source, 'engine');
    await mkdir(bundledEngine);
    for (const path of entries.filter(path => /(^|\/)(llama-server|[^/]+\.dylib|LICENSE[^/]*)$/.test(path))) {
      const name = path.split('/').pop();
      await cp(join(engine, path), join(bundledEngine, name), { dereference: true });
    }
    for (const name of ['package.json', 'main.cjs', 'inference.cjs', 'setup.html', 'setup.js']) {
      await cp(join(__dirname, name), join(source, name));
    }
    for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.txt', 'licenses']) {
      await cp(resolve(__dirname, '..', name), join(source, name), { recursive: true });
    }
    await cp(resolve(__dirname, '../web/static'), join(source, 'web'), { recursive: true });
    const indexPath = join(source, 'web/index.html');
    const index = await readFile(indexPath, 'utf8');
    await writeFile(indexPath, index.replace(/(class="app-version">)[^<]+/, (_, prefix) => prefix + require('./package.json').version));
    const configPath = join(source, 'web/config.json');
    const config = JSON.parse(await readFile(configPath, 'utf8'));
    config.defaults.model = 'Gemma 4 12B IT QAT (GGUF)';
    await writeFile(configPath, JSON.stringify(config, null, 2));
    await rm(join(source, 'web/debug.html'));
    await rm(join(source, 'web/debug.js'));
    await rm(join(source, 'web/debug.css'));
    const paths = await packager({
      dir: source, out: resolve(__dirname, 'dist'), overwrite: true,
      name: 'RepetitorLM', asar: false, platform: 'darwin', arch: 'arm64',
      icon: join(__dirname, 'RepetitorLM.icns'),
      appBundleId: 'com.gomons.repetitorlm', electronVersion: require('electron/package.json').version
    });
    for (const path of paths) {
      const bundle = join(path, 'RepetitorLM.app');
      execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', bundle], { stdio: 'inherit' });
      execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle], { stdio: 'inherit' });
    }
    console.log(paths.join('\n'));
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

build().catch(error => { console.error(error); process.exitCode = 1; });
