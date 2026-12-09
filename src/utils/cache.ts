/**
 *
 * implement a simple caching mechanism for web content
 *
 * @param ttl : cache time in seconds
 *
 **/

let cachedItems = 0;

type CacheData = { data: any; timestamp: number } | undefined;

const memStats = function () {
  const used = process.memoryUsage();
  const now = new Date();

  console.log('cached items: ' + cachedItems);
  console.log(
    'mem stats ==> ' +
      now.toLocaleTimeString() +
      ' heapUsed: ' +
      Math.round((used.heapUsed / 1024 / 1024) * 100) / 100 +
      ' MB',
  );
};

export class Cache {
  private cache: {
    [key: string]: CacheData;
  } = {};
  private ttl: number;

  constructor(ttl: number) {
    this.ttl = ttl;
  }

  private remove = (cache: { [key: string]: CacheData }, key: string) => {
    this.cache[key] = undefined;

    cachedItems = cachedItems - 1;
  };

  private flush = (cache: { [key: string]: CacheData }) => {
    // internal function to remove any expired cache entries
    const now = Date.now();

    const keys = Object.keys(cache);
    for (const key of keys) {
      const entry = cache[key];

      if (entry) {
        if (now - entry.timestamp > this.ttl * 1000) {
          console.log('removing expired entry ' + key);

          this.remove(cache, key);
        }
      }
    }
  };

  public get = (key: string) => {
    this.flush(this.cache);

    const entry = this.cache[key];
    let data = null;

    if (entry) {
      const now = Date.now();
      console.log(
        `cache hit for ${key}: ${
          (this.ttl * 1000 - (now - entry.timestamp)) / 1000
        }s until cache expires`,
      );

      data = this.cache[key]?.data;
    } else {
      console.log('no cache entry for ' + key);
    }

    memStats();

    return data;
  };

  public put = (key: string, obj: any) => {
    if (obj) {
      console.log('setting cache entry for ' + key);

      this.cache[key] = {
        data: obj,
        timestamp: Date.now(),
      };

      cachedItems = cachedItems + 1;
    } else {
      // putting a null/undefined object deletes this entry from the cache
      console.log('removing cache entry for ' + key);

      this.remove(this.cache, key);
    }

    memStats();
  };
}
