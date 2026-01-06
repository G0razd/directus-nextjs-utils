/**
 * @abakus/directus-nextjs
 * Type-safe Directus utilities for Next.js
 */

export {
  DirectusClient,
  QueryBuilder,
  ItemsAPI,
  createDirectusClient,
  type DirectusClientConfig,
  type QueryOptions,
  type DirectusResponse,
} from './lib/client';

export {
  useDirectusQuery,
  useDirectusMutation,
  useDirectusItems,
  invalidateQueries,
  clearQueryCache,
  type UseQueryOptions,
  type UseQueryResult,
  type UseMutationResult,
} from './lib/hooks';

// Re-export for convenience
export type { Schema, CollectionName } from './generated/directus-schema';
