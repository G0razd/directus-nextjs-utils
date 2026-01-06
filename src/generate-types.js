#!/usr/bin/env node

/**
 * Directus TypeScript Type Generator
 * Generates type-safe TypeScript interfaces from Directus schema
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Parse CLI arguments
const args = process.argv.slice(2);
const getArg = (name) => {
  const index = args.indexOf(name);
  return index !== -1 ? args[index + 1] : null;
};

const DIRECTUS_URL = getArg('--url') || process.env.DIRECTUS_URL || 'http://localhost:8055';
const DIRECTUS_TOKEN = getArg('--token') || process.env.DIRECTUS_TOKEN || process.env.DIRECTUS_SETUP_TOKEN;
const OUTPUT_PATH = getArg('--output') || path.join(__dirname, 'generated', 'directus-schema.ts');

if (!DIRECTUS_TOKEN) {
  console.error('❌ Error: DIRECTUS_TOKEN is required');
  console.error('   Use --token <TOKEN> or set DIRECTUS_URL environment variable');
  process.exit(1);
}

console.log('🔄 Fetching Directus schema...');
console.log(`   URL: ${DIRECTUS_URL}`);

/**
 * Type mapping from Directus field types to TypeScript
 */
const TYPE_MAP = {
  string: 'string',
  text: 'string',
  integer: 'number',
  bigInteger: 'number',
  float: 'number',
  decimal: 'number',
  boolean: 'boolean',
  date: 'string',
  time: 'string',
  datetime: 'string',
  timestamp: 'string',
  json: 'Record<string, any>',
  csv: 'string[]',
  uuid: 'string',
  hash: 'string'
};

/**
 * Fetch schema from Directus
 */
async function fetchSchema() {
  try {
    const response = await fetch(`${DIRECTUS_URL}/collections`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch collections: ${response.statusText}`);
    }

    const collections = await response.json();
    return collections.data;
  } catch (error) {
    console.error('❌ Failed to fetch schema:', error.message);
    process.exit(1);
  }
}

/**
 * Fetch fields for all collections
 */
async function fetchFields() {
  try {
    const response = await fetch(`${DIRECTUS_URL}/fields`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch fields: ${response.statusText}`);
    }

    const fields = await response.json();
    return fields.data;
  } catch (error) {
    console.error('❌ Failed to fetch fields:', error.message);
    process.exit(1);
  }
}

/**
 * Map Directus field type to TypeScript type
 */
function mapFieldType(field) {
  // Handle relations
  if (field.schema?.foreign_key_table) {
    return `string`; // FK reference
  }

  // Handle special meta types
  if (field.meta?.special?.includes('m2o')) {
    return `${toPascalCase(field.meta.related_collection)} | string`;
  }

  if (field.meta?.special?.includes('o2m')) {
    return `${toPascalCase(field.meta.related_collection)}[]`;
  }

  if (field.meta?.special?.includes('m2m')) {
    return `${toPascalCase(field.meta.related_collection)}[]`;
  }

  // Standard type mapping
  const baseType = TYPE_MAP[field.type] || 'any';
  
  // Handle nullable
  return field.schema?.is_nullable ? `${baseType} | null` : baseType;
}

/**
 * Convert snake_case to PascalCase
 */
function toPascalCase(str) {
  return str
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

/**
 * Generate TypeScript interface for a collection
 */
function generateInterface(collection, fields) {
  const collectionFields = fields.filter(f => f.collection === collection.collection);
  
  const interfaceName = toPascalCase(collection.collection);
  const lines = [
    `export interface ${interfaceName} {`
  ];

  for (const field of collectionFields) {
    const fieldType = mapFieldType(field);
    const optional = field.schema?.is_nullable || field.schema?.default_value !== undefined ? '?' : '';
    
    // Add JSDoc comment if description exists
    if (field.meta?.note) {
      lines.push(`  /** ${field.meta.note} */`);
    }
    
    lines.push(`  ${field.field}${optional}: ${fieldType};`);
  }

  lines.push('}');
  lines.push('');
  
  return lines.join('\n');
}

/**
 * Generate complete schema file
 */
async function generateTypes() {
  const collections = await fetchSchema();
  const fields = await fetchFields();

  // Filter out system collections
  const userCollections = collections.filter(c => !c.collection.startsWith('directus_'));

  console.log(`✓ Found ${userCollections.length} collections`);

  const lines = [
    '/**',
    ' * Auto-generated TypeScript interfaces for Directus schema',
    ` * Generated: ${new Date().toISOString()}`,
    ` * Source: ${DIRECTUS_URL}`,
    ' */',
    '',
    '/* eslint-disable */',
    '// @ts-nocheck',
    '',
  ];

  // Generate interfaces
  for (const collection of userCollections) {
    lines.push(generateInterface(collection, fields));
  }

  // Generate Schema type
  lines.push('/**');
  lines.push(' * Complete Directus schema');
  lines.push(' */');
  lines.push('export interface Schema {');
  for (const collection of userCollections) {
    lines.push(`  ${collection.collection}: ${toPascalCase(collection.collection)};`);
  }
  lines.push('}');
  lines.push('');

  // Generate collection names union
  lines.push('/**');
  lines.push(' * Available collection names');
  lines.push(' */');
  lines.push('export type CollectionName = keyof Schema;');
  lines.push('');

  // Write to file
  const outputDir = path.dirname(OUTPUT_PATH);
  await fs.mkdir(outputDir, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, lines.join('\n'), 'utf8');

  console.log(`✅ Types generated successfully!`);
  console.log(`   Output: ${OUTPUT_PATH}`);
  console.log(`   Collections: ${userCollections.map(c => c.collection).join(', ')}`);
}

// Run generator
generateTypes().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
