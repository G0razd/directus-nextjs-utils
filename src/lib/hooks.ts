/**
 * React Hooks for Directus with Next.js
 * Client-side hooks with caching and revalidation
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { DirectusClient, QueryOptions } from './client';

export interface UseQueryOptions {
  enabled?: boolean;
  refetchInterval?: number;
  refetchOnWindowFocus?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: Error) => void;
}

export interface UseQueryResult<T> {
  data: T | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  isRefetching: boolean;
}

export interface UseMutationResult<T> {
  mutate: (data: any) => Promise<T>;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  data: T | null;
  reset: () => void;
}

/**
 * Cache for query results
 */
const queryCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TIME = 5 * 60 * 1000; // 5 minutes

function getCacheKey(collection: string, queryFn: string): string {
  return `${collection}:${queryFn}`;
}

/**
 * useDirectusQuery - Fetch data from Directus with caching
 * 
 * @example
 * const { data, isLoading, error } = useDirectusQuery(
 *   'courses',
 *   (client) => client.items('courses').readMany({ limit: 10 })
 * );
 */
export function useDirectusQuery<T>(
  collection: string,
  queryFn: (client: DirectusClient<any>) => Promise<T>,
  options: UseQueryOptions = {}
): UseQueryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefetching, setIsRefetching] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const clientRef = useRef<DirectusClient<any> | null>(null);
  const queryFnRef = useRef(queryFn);
  queryFnRef.current = queryFn;

  const cacheKey = getCacheKey(collection, queryFn.toString());

  const fetchData = useCallback(async (isRefetch = false) => {
    if (!clientRef.current) {
      console.warn('DirectusClient not provided. Use DirectusProvider.');
      return;
    }

    try {
      if (isRefetch) {
        setIsRefetching(true);
      } else {
        setIsLoading(true);
      }
      setIsError(false);
      setError(null);

      // Check cache
      const cached = queryCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TIME) {
        setData(cached.data);
        setIsLoading(false);
        return;
      }

      const result = await queryFnRef.current(clientRef.current);
      
      // Update cache
      queryCache.set(cacheKey, { data: result, timestamp: Date.now() });
      
      setData(result);
      options.onSuccess?.(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      setIsError(true);
      options.onError?.(error);
    } finally {
      setIsLoading(false);
      setIsRefetching(false);
    }
  }, [cacheKey, options]);

  const refetch = useCallback(() => fetchData(true), [fetchData]);

  // Initial fetch
  useEffect(() => {
    if (options.enabled !== false) {
      fetchData();
    }
  }, [fetchData, options.enabled]);

  // Refetch interval
  useEffect(() => {
    if (!options.refetchInterval) return;

    const interval = setInterval(() => {
      fetchData(true);
    }, options.refetchInterval);

    return () => clearInterval(interval);
  }, [fetchData, options.refetchInterval]);

  // Refetch on window focus
  useEffect(() => {
    if (!options.refetchOnWindowFocus) return;

    const handleFocus = () => fetchData(true);
    window.addEventListener('focus', handleFocus);

    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchData, options.refetchOnWindowFocus]);

  return {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  };
}

/**
 * useDirectusMutation - Perform mutations (create, update, delete)
 * 
 * @example
 * const { mutate, isLoading } = useDirectusMutation('courses');
 * await mutate.createOne({ name: 'New Course' });
 */
export function useDirectusMutation<T = any>(
  collection: string
): UseMutationResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const clientRef = useRef<DirectusClient<any> | null>(null);

  const mutate = useCallback(async (mutationData: any): Promise<T> => {
    if (!clientRef.current) {
      throw new Error('DirectusClient not provided. Use DirectusProvider.');
    }

    try {
      setIsLoading(true);
      setIsError(false);
      setError(null);

      const result = await mutationData(clientRef.current.items(collection));
      
      setData(result);
      
      // Invalidate related cache entries
      for (const key of queryCache.keys()) {
        if (key.startsWith(`${collection}:`)) {
          queryCache.delete(key);
        }
      }

      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error);
      setIsError(true);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [collection]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setIsError(false);
  }, []);

  return {
    mutate,
    isLoading,
    isError,
    error,
    data,
    reset,
  };
}

/**
 * useDirectusItems - Convenient hook for CRUD operations
 * 
 * @example
 * const items = useDirectusItems('courses');
 * 
 * // Read
 * const courses = await items.readMany();
 * 
 * // Create
 * await items.createOne({ name: 'New Course' });
 * 
 * // Update
 * await items.updateOne('id', { name: 'Updated' });
 * 
 * // Delete
 * await items.deleteOne('id');
 */
export function useDirectusItems<T = any>(collection: string) {
  const clientRef = useRef<DirectusClient<any> | null>(null);

  return {
    readMany: useCallback(
      (options?: QueryOptions<T>) => {
        if (!clientRef.current) {
          throw new Error('DirectusClient not provided');
        }
        return clientRef.current.items(collection).readMany(options);
      },
      [collection]
    ),
    
    readOne: useCallback(
      (id: string | number, options?: QueryOptions<T>) => {
        if (!clientRef.current) {
          throw new Error('DirectusClient not provided');
        }
        return clientRef.current.items(collection).readOne(id, options);
      },
      [collection]
    ),
    
    createOne: useCallback(
      (data: Partial<T>) => {
        if (!clientRef.current) {
          throw new Error('DirectusClient not provided');
        }
        return clientRef.current.items(collection).createOne(data);
      },
      [collection]
    ),
    
    createMany: useCallback(
      (items: Partial<T>[]) => {
        if (!clientRef.current) {
          throw new Error('DirectusClient not provided');
        }
        return clientRef.current.items(collection).createMany(items);
      },
      [collection]
    ),
    
    updateOne: useCallback(
      (id: string | number, data: Partial<T>) => {
        if (!clientRef.current) {
          throw new Error('DirectusClient not provided');
        }
        return clientRef.current.items(collection).updateOne(id, data);
      },
      [collection]
    ),
    
    deleteOne: useCallback(
      (id: string | number) => {
        if (!clientRef.current) {
          throw new Error('DirectusClient not provided');
        }
        return clientRef.current.items(collection).deleteOne(id);
      },
      [collection]
    ),
  };
}

/**
 * Invalidate query cache
 */
export function invalidateQueries(collection?: string) {
  if (collection) {
    for (const key of queryCache.keys()) {
      if (key.startsWith(`${collection}:`)) {
        queryCache.delete(key);
      }
    }
  } else {
    queryCache.clear();
  }
}

/**
 * Clear all query cache
 */
export function clearQueryCache() {
  queryCache.clear();
}
