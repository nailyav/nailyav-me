const { spawn } = require('node:child_process');
const { resolve } = require('node:path');

const api = spawn(process.execPath, [resolve(__dirname, 'japanese.cjs')], { stdio: 'inherit' });
const web = spawn(process.execPath, [
    require.resolve('webpack/bin/webpack.js'), 'serve', '--host', '127.0.0.1', '--env', 'port=8000', ...process.argv.slice(2),
], { stdio: 'inherit' });

let stopping = false;
function stop(exitCode) {
    if (stopping) return;
    stopping = true;
    process.exitCode = exitCode;
    api.kill();
    web.kill();
}
for (const child of [api, web]) {
    child.on('exit', (code) => stop(code ?? 0));
    child.on('error', (error) => {
        console.error(error);
        stop(1);
    });
}
process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));
