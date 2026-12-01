import dns from 'node:dns';

export function configureMongoDns(env = process.env, resolver = dns) {
  const servers = env.MONGO_DNS_SERVERS
    ?.split(',')
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers?.length) resolver.setServers(servers);
}
