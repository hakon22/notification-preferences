/**
 * В контейнере `localhost` — сам контейнер, а не хост с Postgres.
 * `docker-compose.dev.yml` задаёт `host.docker.internal` через `extra_hosts`.
 */
export const resolveDatabaseUrl = (raw: string): string => {
  if (process.env.IS_DOCKER !== 'TRUE') {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      parsed.hostname = 'host.docker.internal';
      return parsed.toString();
    }
  } catch {
    console.error('Failed to parse database URL:', raw);
  }
  return raw;
};
