#!/usr/bin/env node

/**
 * Test Runner for @abakus/directus-nextjs
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runTest(testFile) {
  return new Promise((resolve) => {
    const testPath = path.join(__dirname, testFile);
    const proc = spawn('node', ['--loader', 'ts-node/esm', testPath], {
      stdio: 'inherit',
      cwd: __dirname
    });
    
    proc.on('close', (code) => {
      resolve(code === 0);
    });
  });
}

async function main() {
  console.log('\n🧪 Running @abakus/directus-nextjs Tests\n');
  console.log('==================================================\n');
  
  const tests = [
    'client.test.ts'
  ];
  
  const results = [];
  
  for (const test of tests) {
    console.log(`📂 Running ${test}...`);
    const success = await runTest(test);
    results.push({ test, success });
  }
  
  console.log('\n==================================================');
  console.log('📊 Test Results');
  console.log('==================================================\n');
  
  const passed = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  for (const result of results) {
    const status = result.success ? '✓ PASS' : '✗ FAIL';
    console.log(`${status} ${result.test}`);
  }
  
  console.log(`\nTotal: ${passed} passed, ${failed} failed\n`);
  
  if (failed > 0) {
    console.error('❌ Some tests failed!');
    process.exit(1);
  } else {
    console.log('✅ All tests passed!');
    process.exit(0);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
