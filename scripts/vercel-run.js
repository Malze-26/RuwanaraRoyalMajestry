const { execSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');
const mode = process.argv[2];

function run(cmd, cwd) {
  console.log(`[vercel-run] (${path.basename(cwd)}) $ ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

if (mode === 'install') {
  run('npm install', backendDir);
  run('npm install', frontendDir);
} else if (mode === 'build') {
  run('npm run prisma:generate', backendDir);
  run('npm run build', frontendDir);
} else {
  console.error(`Usage: node scripts/vercel-run.js <install|build> (received: ${mode})`);
  process.exit(1);
}
