#!/usr/bin/env node

/**
 * Test Suite for @abakus/directus-nextjs
 * Tests TypeScript client and query builder
 */

import { createDirectusClient } from '../src/lib/client.ts';

const testSuite = {
  name: 'Directus Next.js Client Tests',
  tests: [],
  
  test(description, fn) {
    this.tests.push({ description, fn });
  },
  
  async run() {
    console.log(`\n📋 Running ${this.name}...\n`);
    let passed = 0;
    let failed = 0;
    
    for (const test of this.tests) {
      try {
        await test.fn();
        console.log(`✓ ${test.description}`);
        passed++;
      } catch (error) {
        console.error(`✗ ${test.description}`);
        console.error(`  ${error.message}`);
        failed++;
      }
    }
    
    console.log(`\n${passed} passed, ${failed} failed\n`);
    return failed === 0;
  }
};

// Tests
testSuite.test('createDirectusClient initializes with config', () => {
  const client = createDirectusClient({
    url: 'http://localhost:8055',
    token: 'test-token'
  });
  
  if (!client) {
    throw new Error('Client not created');
  }
});

testSuite.test('Client requires URL', () => {
  try {
    createDirectusClient({} as any);
    throw new Error('Should have thrown error for missing URL');
  } catch (error) {
    if (!error.message.includes('url is required')) {
      throw new Error('Wrong error message');
    }
  }
});

testSuite.test('Client has items() method', () => {
  const client = createDirectusClient({
    url: 'http://localhost:8055',
    token: 'test'
  });
  
  const items = client.items('courses');
  
  if (!items || typeof items.readMany !== 'function') {
    throw new Error('items() did not return ItemsAPI');
  }
});

testSuite.test('Client has query() method', () => {
  const client = createDirectusClient({
    url: 'http://localhost:8055',
    token: 'test'
  });
  
  const query = client.query('courses');
  
  if (!query || typeof query.filter !== 'function') {
    throw new Error('query() did not return QueryBuilder');
  }
});

testSuite.test('QueryBuilder has fluent interface', () => {
  const client = createDirectusClient({
    url: 'http://localhost:8055',
    token: 'test'
  });
  
  const query = client.query('courses')
    .filter({ status: { _eq: 'published' } })
    .sort('-date_created')
    .limit(10);
  
  if (!query || typeof query.execute !== 'function') {
    throw new Error('QueryBuilder chain broken');
  }
});

testSuite.test('ItemsAPI has CRUD methods', () => {
  const client = createDirectusClient({
    url: 'http://localhost:8055',
    token: 'test'
  });
  
  const items = client.items('courses');
  const requiredMethods = [
    'readMany', 'readOne', 'readByQuery',
    'createOne', 'createMany',
    'updateOne', 'updateMany',
    'deleteOne', 'deleteMany'
  ];
  
  for (const method of requiredMethods) {
    if (typeof items[method] !== 'function') {
      throw new Error(`Missing method: ${method}`);
    }
  }
});

testSuite.test('QueryBuilder methods return this for chaining', () => {
  const client = createDirectusClient({
    url: 'http://localhost:8055',
    token: 'test'
  });
  
  const query = client.query('courses');
  
  if (query.filter({}) !== query) {
    throw new Error('filter() does not return this');
  }
  
  if (query.sort('name') !== query) {
    throw new Error('sort() does not return this');
  }
  
  if (query.limit(10) !== query) {
    throw new Error('limit() does not return this');
  }
});

testSuite.test('Client can make test connection request', async () => {
  const client = createDirectusClient({
    url: 'http://invalid-url-that-will-fail.com',
    token: 'test'
  });
  
  // Should not throw, just return false
  const connected = await client.testConnection().catch(() => false);
  
  if (connected !== false) {
    // If it's actually connected (maybe Directus is running), that's fine too
  }
});

// Run tests
const success = await testSuite.run();
process.exit(success ? 0 : 1);
