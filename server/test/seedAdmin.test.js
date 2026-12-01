import assert from 'node:assert/strict';
import test from 'node:test';
import { seedAdmin } from '../src/scripts/seedAdmin.js';
import { configureMongoDns } from '../src/config/mongoDns.js';

function createDatabase() {
  return {
    connection: { readyState: 0 },
    connect: async function () {
      this.connection.readyState = 1;
    },
    disconnect: async function () {
      this.connection.readyState = 0;
    },
  };
}

const validEnv = {
  MONGO_URI: 'mongodb://localhost/test',
  ADMIN_EMAIL: 'admin@example.com',
};

test('rejects missing Mongo URI before connecting', async () => {
  const database = createDatabase();
  await assert.rejects(
    seedAdmin({
      env: { ADMIN_EMAIL: validEnv.ADMIN_EMAIL },
      database,
      configureDns: () => {},
    }),
    /MONGO_URI is required/,
  );
  assert.equal(database.connection.readyState, 0);
});

test('rejects invalid admin email before connecting', async () => {
  const database = createDatabase();
  await assert.rejects(
    seedAdmin({
      env: { ...validEnv, ADMIN_EMAIL: 'not-an-email' },
      database,
      configureDns: () => {},
    }),
    /ADMIN_EMAIL must be a valid email address/,
  );
  assert.equal(database.connection.readyState, 0);
});

test('dry run previews the target without updating the account', async () => {
  const database = createDatabase();
  const logs = [];
  let updateCalled = false;
  const userModel = {
    findOne: (filter) => ({
      select: async () => ({ ...filter, name: 'Current Name', role: 'student', status: 'pending' }),
    }),
    findOneAndUpdate: async () => {
      updateCalled = true;
    },
  };

  await seedAdmin({
    env: { ...validEnv, ADMIN_EMAIL: ' ADMIN@example.com ' },
    database,
    userModel,
    dryRun: true,
    logger: { info: (message) => logs.push(message) },
    configureDns: () => {},
  });

  assert.equal(updateCalled, false);
  assert.match(logs[0], /Target email: admin@example\.com/);
  assert.match(logs[0], /Proposed role\/status: admin\/approved/);
  assert.match(logs[0], /Current name: Current Name/);
  assert.equal(database.connection.readyState, 0);
});

test('disconnects after a database write failure', async () => {
  const database = createDatabase();
  const failure = new Error('write failed');
  const userModel = {
    findOneAndUpdate: async () => {
      throw failure;
    },
  };

  await assert.rejects(
    seedAdmin({
      env: validEnv,
      database,
      userModel,
      logger: { info: () => {} },
      configureDns: () => {},
    }),
    failure,
  );
  assert.equal(database.connection.readyState, 0);
});

test('upserts admin status without overwriting an existing name', async () => {
  const database = createDatabase();
  let updateArgs;
  const userModel = {
    findOneAndUpdate: async (...args) => {
      updateArgs = args;
    },
  };

  await seedAdmin({
    env: { ...validEnv, ADMIN_EMAIL: ' ADMIN@example.com ' },
    database,
    userModel,
    logger: { info: () => {} },
    configureDns: () => {},
  });

  assert.deepEqual(updateArgs[0], { email: 'admin@example.com' });
  assert.deepEqual(updateArgs[1].$set, { role: 'admin', status: 'approved' });
  assert.deepEqual(updateArgs[1].$setOnInsert, {
    email: 'admin@example.com',
    name: 'Academy Admin',
  });
  assert.equal(updateArgs[2].runValidators, true);
  assert.equal(updateArgs[2].upsert, true);
  assert.equal(database.connection.readyState, 0);
});

test('configures trimmed Mongo DNS servers when provided', () => {
  let configuredServers;
  configureMongoDns(
    { MONGO_DNS_SERVERS: ' 1.1.1.1, 1.0.0.1 ' },
    { setServers: (servers) => { configuredServers = servers; } },
  );
  assert.deepEqual(configuredServers, ['1.1.1.1', '1.0.0.1']);
});
