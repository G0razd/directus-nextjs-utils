/**
 * Type-safe Directus Client for Next.js
 * Professional query interface with full TypeScript support
 */

interface DirectusClientConfig {
  url: string;
  token?: string;
  fetch?: typeof fetch;
}

interface QueryOptions<T> {
  fields?: (keyof T | string)[];
  filter?: Record<string, any>;
  search?: string;
  sort?: string[];
  limit?: number;
  offset?: number;
  page?: number;
  deep?: Record<string, any>;
  aggregate?: Record<string, any>;
  groupBy?: string[];
}

interface DirectusResponse<T> {
  data: T;
  meta?: {
    total_count?: number;
    filter_count?: number;
  };
}

/**
 * Professional Query Builder
 * Fluent interface for building type-safe queries
 */
class QueryBuilder<T> {
  private options: QueryOptions<T> = {};
  private collectionName: string;
  private client: DirectusClient<any>;

  constructor(collection: string, client: DirectusClient<any>) {
    this.collectionName = collection;
    this.client = client;
  }

  /**
   * Select specific fields
   */
  fields(fields: (keyof T | string)[]): this {
    this.options.fields = fields;
    return this;
  }

  /**
   * Filter results
   */
  filter(filter: Record<string, any>): this {
    this.options.filter = filter;
    return this;
  }

  /**
   * Full-text search
   */
  search(query: string): this {
    this.options.search = query;
    return this;
  }

  /**
   * Sort results
   */
  sort(...fields: string[]): this {
    this.options.sort = fields;
    return this;
  }

  /**
   * Limit number of results
   */
  limit(count: number): this {
    this.options.limit = count;
    return this;
  }

  /**
   * Offset results (pagination)
   */
  offset(count: number): this {
    this.options.offset = count;
    return this;
  }

  /**
   * Page number (alternative to offset)
   */
  page(pageNumber: number): this {
    this.options.page = pageNumber;
    return this;
  }

  /**
   * Deep query for relations
   */
  deep(config: Record<string, any>): this {
    this.options.deep = config;
    return this;
  }

  /**
   * Aggregate functions
   */
  aggregate(config: Record<string, any>): this {
    this.options.aggregate = config;
    return this;
  }

  /**
   * Group by fields
   */
  groupBy(...fields: string[]): this {
    this.options.groupBy = fields;
    return this;
  }

  /**
   * Execute query and return results
   */
  async execute(): Promise<T[]> {
    return this.client.items(this.collectionName as any).readMany(this.options);
  }

  /**
   * Execute and return single result
   */
  async first(): Promise<T | null> {
    this.limit(1);
    const results = await this.execute();
    return results[0] || null;
  }

  /**
   * Count total results
   */
  async count(): Promise<number> {
    const response = await this.client.request<DirectusResponse<T[]>>(
      'GET',
      `/items/${this.collectionName}`,
      { ...this.options, limit: 1, meta: 'total_count' }
    );
    return response.meta?.total_count || 0;
  }
}

/**
 * Items API - CRUD operations for collections
 */
class ItemsAPI<T> {
  private collectionName: string;
  private client: DirectusClient<any>;

  constructor(collection: string, client: DirectusClient<any>) {
    this.collectionName = collection;
    this.client = client;
  }

  /**
   * Read multiple items
   */
  async readMany(options?: QueryOptions<T>): Promise<T[]> {
    const response = await this.client.request<DirectusResponse<T[]>>(
      'GET',
      `/items/${this.collectionName}`,
      options
    );
    return response.data;
  }

  /**
   * Read single item by ID
   */
  async readOne(id: string | number, options?: QueryOptions<T>): Promise<T> {
    const response = await this.client.request<DirectusResponse<T>>(
      'GET',
      `/items/${this.collectionName}/${id}`,
      options
    );
    return response.data;
  }

  /**
   * Read items by query
   */
  async readByQuery(options: QueryOptions<T>): Promise<T[]> {
    return this.readMany(options);
  }

  /**
   * Create single item
   */
  async createOne(data: Partial<T>): Promise<T> {
    const response = await this.client.request<DirectusResponse<T>>(
      'POST',
      `/items/${this.collectionName}`,
      undefined,
      data
    );
    return response.data;
  }

  /**
   * Create multiple items
   */
  async createMany(items: Partial<T>[]): Promise<T[]> {
    const response = await this.client.request<DirectusResponse<T[]>>(
      'POST',
      `/items/${this.collectionName}`,
      undefined,
      items
    );
    return response.data;
  }

  /**
   * Update single item
   */
  async updateOne(id: string | number, data: Partial<T>): Promise<T> {
    const response = await this.client.request<DirectusResponse<T>>(
      'PATCH',
      `/items/${this.collectionName}/${id}`,
      undefined,
      data
    );
    return response.data;
  }

  /**
   * Update multiple items
   */
  async updateMany(ids: (string | number)[], data: Partial<T>): Promise<T[]> {
    const response = await this.client.request<DirectusResponse<T[]>>(
      'PATCH',
      `/items/${this.collectionName}`,
      { keys: ids },
      data
    );
    return response.data;
  }

  /**
   * Delete single item
   */
  async deleteOne(id: string | number): Promise<void> {
    await this.client.request('DELETE', `/items/${this.collectionName}/${id}`);
  }

  /**
   * Delete multiple items
   */
  async deleteMany(ids: (string | number)[]): Promise<void> {
    await this.client.request('DELETE', `/items/${this.collectionName}`, { keys: ids });
  }
}

/**
 * Main Directus Client
 * Type-safe client for Directus CMS with professional query interface
 */
class DirectusClient<Schema extends Record<string, any>> {
  private config: DirectusClientConfig;
  private fetchFn: typeof fetch;

  constructor(config: DirectusClientConfig) {
    this.config = config;
    this.fetchFn = config.fetch || globalThis.fetch;

    if (!this.config.url) {
      throw new Error('DirectusClient: url is required');
    }
  }

  /**
   * Get items API for a collection
   */
  items<K extends keyof Schema>(collection: K): ItemsAPI<Schema[K]> {
    return new ItemsAPI(collection as string, this);
  }

  /**
   * Create query builder for a collection
   */
  query<K extends keyof Schema>(collection: K): QueryBuilder<Schema[K]> {
    return new QueryBuilder(collection as string, this);
  }

  /**
   * Raw request to Directus API
   */
  async request<T = any>(
    method: string,
    path: string,
    params?: Record<string, any>,
    body?: any
  ): Promise<T> {
    const url = new URL(path.startsWith('/') ? path : `/${path}`, this.config.url);

    // Add query parameters
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
            url.searchParams.set(key, JSON.stringify(value));
          } else {
            url.searchParams.set(key, String(value));
          }
        }
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.config.token) {
      headers['Authorization'] = `Bearer ${this.config.token}`;
    }

    const options: RequestInit = {
      method,
      headers,
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    try {
      const response = await this.fetchFn(url.toString(), options);

      if (!response.ok) {
        const error: any = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(`Directus API error: ${error.message || response.statusText}`);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return undefined as T;
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Unknown error occurred');
    }
  }

  /**
   * Test connection to Directus
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.request('GET', '/server/info');
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Create a new Directus client instance
 */
export function createDirectusClient<Schema extends Record<string, any>>(
  config: DirectusClientConfig
): DirectusClient<Schema> {
  return new DirectusClient<Schema>(config);
}

// Export types and classes
export type {
  DirectusClientConfig,
  QueryOptions,
  DirectusResponse,
};

export {
  DirectusClient,
  ItemsAPI,
  QueryBuilder,
};
