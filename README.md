# @abakus/directus-nextjs

Type-safe Directus utilities and professional query interface for Next.js applications.

## Features

- 🔒 **Type-safe** - Full TypeScript support with auto-generated types
- 🎯 **Professional Query Builder** - Intuitive, type-safe query interface
- ⚡ **Next.js Optimized** - Server Components, Route Handlers, and Client hooks
- 🔄 **React Query Integration** - Built-in caching and revalidation
- 🛠️ **Type Generation** - Automatic TypeScript types from Directus schema
- 📦 **Tree-shakeable** - Import only what you need

## Installation

```bash
pnpm add @abakus/directus-nextjs
# or
npm install @abakus/directus-nextjs
```

## Quick Start

### 1. Generate Types

```bash
pnpm run generate-types --url https://your-directus.com --token YOUR_TOKEN
```

### 2. Create Client

```typescript
// lib/directus.ts
import { createDirectusClient } from '@abakus/directus-nextjs';
import type { Schema } from './generated/directus-schema';

export const directus = createDirectusClient<Schema>({
  url: process.env.DIRECTUS_URL!,
  token: process.env.DIRECTUS_TOKEN
});
```

### 3. Use in Components

#### Server Component
```typescript
import { directus } from '@/lib/directus';

export default async function CoursesPage() {
  const courses = await directus.items('courses')
    .readMany({
      filter: { status: { _eq: 'published' } },
      fields: ['id', 'name', 'description'],
      sort: ['-date_created']
    });
  
  return <CourseList courses={courses} />;
}
```

#### Client Component with Hook
```typescript
'use client';
import { useDirectusQuery } from '@abakus/directus-nextjs/hooks';

export function CourseList() {
  const { data: courses, isLoading } = useDirectusQuery(
    'courses',
    (client) => client.items('courses').readMany()
  );
  
  if (isLoading) return <Loading />;
  return <ul>{courses?.map(c => <li key={c.id}>{c.name}</li>)}</ul>;
}
```

## API Reference

### Type Generation

```bash
# Generate types from Directus instance
pnpm generate-types --url <URL> --token <TOKEN> --output ./src/generated/schema.ts

# With environment variables
DIRECTUS_URL=https://api.example.com
DIRECTUS_TOKEN=your-token
pnpm generate-types
```

### Query Builder

```typescript
// Read operations
await directus.items('courses').readMany({ limit: 10 });
await directus.items('courses').readOne('course-id');
await directus.items('courses').readByQuery({
  filter: { status: { _eq: 'published' } },
  search: 'typescript',
  sort: ['-date_created'],
  limit: 20,
  offset: 0
});

// Create
await directus.items('courses').createOne({
  name: 'New Course',
  slug: 'new-course'
});

// Update
await directus.items('courses').updateOne('id', {
  name: 'Updated Name'
});

// Delete
await directus.items('courses').deleteOne('id');
```

### React Hooks

```typescript
// Query hook
const { data, isLoading, error, refetch } = useDirectusQuery(
  'courses',
  (client) => client.items('courses').readMany()
);

// Mutation hook
const { mutate, isLoading } = useDirectusMutation('courses');
await mutate.createOne({ name: 'New Course' });
await mutate.updateOne('id', { name: 'Updated' });
await mutate.deleteOne('id');
```

## Advanced Usage

### Custom Query Builder

```typescript
const queryBuilder = directus.query('courses')
  .filter({ status: { _eq: 'published' } })
  .search('typescript')
  .sort('-date_created')
  .limit(10)
  .fields(['id', 'name', 'description'])
  .deep({ lessons: { _filter: { status: { _eq: 'published' } } } });

const results = await queryBuilder.execute();
```

### Server Actions

```typescript
'use server';
import { directus } from '@/lib/directus';
import { revalidatePath } from 'next/cache';

export async function createCourse(formData: FormData) {
  const course = await directus.items('courses').createOne({
    name: formData.get('name'),
    slug: formData.get('slug')
  });
  
  revalidatePath('/courses');
  return course;
}
```

## Development

```bash
# Install dependencies
pnpm install

# Build TypeScript
pnpm build

# Watch mode
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check
```

## License

MIT © Abakus Akademie
