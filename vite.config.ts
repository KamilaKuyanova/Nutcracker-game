import { defineConfig, type Plugin } from 'vite';
import { readdirSync, statSync } from 'node:fs';
import { join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSETS_DIR = normalize(fileURLToPath(new URL('./public/assets', import.meta.url)));

function scanAssets(dir = ASSETS_DIR): string[] {
  let out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out = out.concat(scanAssets(full));
    else out.push('assets/' + relative(ASSETS_DIR, full).split(sep).join('/'));
  }
  return out.sort();
}

function assetListPlugin(): Plugin {
  const id = 'virtual:asset-list';
  const resolved = '\0' + id;
  return {
    name: 'asset-list',
    resolveId: (source) => (source === id ? resolved : undefined),
    load: (moduleId) => (moduleId === resolved ? `export default ${JSON.stringify(scanAssets())};` : undefined),
    configureServer(server) {
      server.watcher.add(ASSETS_DIR);
      const onChange = (file: string) => {
        if (!normalize(file).startsWith(ASSETS_DIR)) return;
        const mod = server.moduleGraph.getModuleById(resolved);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [assetListPlugin()],
  build: {
    target: 'es2022',
    assetsDir: 'bundle',
    chunkSizeWarningLimit: 1500,
  },
  server: { port: 5173 },
});
