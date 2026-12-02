import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

test('legacy form launch, waiting page and escaping', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'docview-launch-'));
  await writeFile(join(dist, 'index.html'), '<html><head></head><body><app-root></app-root></body></html>');
  for (const name of ['wait.html', 'test-dossier-client.html', 'test-dossier-client.js']) {
    await copyFile(new URL('../public/' + name, import.meta.url), join(dist, name));
  }
  const server = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('../', import.meta.url),
    env: {...process.env, PORT: '0', VIEWER_DIST: dist},
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const exited = once(server, 'exit');
  try {
    let output = '';
    const address = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server did not start')), 10000);
      server.stdout.on('data', chunk => {
        output += chunk;
        const match = output.match(/DocView listening on (http:\/\/[^\s]+)/);
        if (match) { clearTimeout(timeout); resolve(match[1]); }
      });
      server.on('error', error => { clearTimeout(timeout); reject(error); });
      server.on('exit', () => { clearTimeout(timeout); reject(new Error('Server exited: ' + output)); });
      server.stderr.on('data', chunk => { output += chunk; });
    });
    for (const path of ['/wait.html', '/test-dossier-client.html', '/test-dossier-client.js']) {
      assert.equal((await fetch(address + path)).status, 200);
    }
    const params = {nbId: 1, nomClient: 'Client é & </script><script>test</script>', refDeclaration: '007123456', sessionId: 'F', idFlux: ['test']};
    const fields = {jsonDoc: JSON.stringify(params)};
    const response = await fetch(address + '/faces/view.faces', {method: 'POST', body: new URLSearchParams(fields)});
    assert.equal(response.status, 200);
    const html = await response.text();
    const block = html.match(/id="viewer-launch" type="application\/json">([\s\S]*?)<\/script>/)[1];
    assert.equal(block.includes('<'), false);
    assert.deepEqual(JSON.parse(block), fields);
    assert.deepEqual(JSON.parse(JSON.parse(block).jsonDoc), params);
    assert.equal((await fetch(address + '/faces/view.faces', {method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'})).status, 415);
  } finally {
    server.kill();
    await exited;
    await rm(dist, {recursive:true, force:true});
  }
});
