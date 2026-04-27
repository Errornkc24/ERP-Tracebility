const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

// Fabric network configuration — defaults for test-network
const CHANNEL_NAME = process.env.CHANNEL_NAME || 'mychannel';
const O2C_CHAINCODE = process.env.O2C_CHAINCODE || 'erp-o2c';
const R2C_CHAINCODE = process.env.R2C_CHAINCODE || 'erp-r2c';
const MSP_ID = process.env.MSP_ID || 'Org1MSP';
const PEER_ENDPOINT = process.env.PEER_ENDPOINT || 'localhost:2012';
const PEER_HOST_ALIAS = process.env.PEER_HOST_ALIAS || 'peer0.org1.example.com';

// Paths relative to test-network
const TEST_NETWORK = path.resolve(__dirname, '..', '..', '..', 'test-network');
const CRYPTO_PATH = path.join(TEST_NETWORK, 'organizations', 'peerOrganizations', 'org1.example.com');
const CERT_DIR = path.join(CRYPTO_PATH, 'users', 'User1@org1.example.com', 'msp', 'signcerts');
const KEY_DIR = path.join(CRYPTO_PATH, 'users', 'User1@org1.example.com', 'msp', 'keystore');
const TLS_CERT_PATH = path.join(CRYPTO_PATH, 'peers', 'peer0.org1.example.com', 'tls', 'ca.crt');

let gateway = null;
let client = null;
let o2cContract = null;
let r2cContract = null;

// Read-side pool: separate gateway pinned to peer0.org2 so heavy seed
// traffic on peer0.org1 doesn't starve UI queries.
const READ_PEER_ENDPOINT = process.env.READ_PEER_ENDPOINT || 'localhost:2022';
const READ_PEER_HOST_ALIAS = process.env.READ_PEER_HOST_ALIAS || 'peer0.org2.example.com';
const READ_ORG_PATH = path.join(TEST_NETWORK, 'organizations', 'peerOrganizations', 'org2.example.com');
const READ_TLS_CERT_PATH = path.join(READ_ORG_PATH, 'peers', 'peer0.org2.example.com', 'tls', 'ca.crt');
let readGateway = null;
let readClient = null;
let readO2CContract = null;
let readR2CContract = null;

function findFirstFile(dirPath) {
  const files = fs.readdirSync(dirPath);
  if (files.length === 0) throw new Error(`No files in ${dirPath}`);
  return path.join(dirPath, files[0]);
}

async function initFabric() {
  if (gateway) return;

  // Load TLS certificate
  const tlsCert = fs.readFileSync(TLS_CERT_PATH);
  const tlsCredentials = grpc.credentials.createSsl(tlsCert);

  // Create gRPC client connection
  client = new grpc.Client(PEER_ENDPOINT, tlsCredentials, {
    'grpc.ssl_target_name_override': PEER_HOST_ALIAS,
    'grpc.max_receive_message_length': 100 * 1024 * 1024,
    'grpc.max_send_message_length': 100 * 1024 * 1024,
  });

  // Load user identity
  const certPath = findFirstFile(CERT_DIR);
  const certificate = fs.readFileSync(certPath, 'utf8');

  const keyPath = findFirstFile(KEY_DIR);
  const privateKeyPem = fs.readFileSync(keyPath, 'utf8');
  const privateKey = crypto.createPrivateKey(privateKeyPem);

  const identity = { mspId: MSP_ID, credentials: Buffer.from(certificate) };
  const signer = signers.newPrivateKeySigner(privateKey);

  gateway = connect({ client, identity, signer });

  const network = gateway.getNetwork(CHANNEL_NAME);
  o2cContract = network.getContract(O2C_CHAINCODE);
  r2cContract = network.getContract(R2C_CHAINCODE);

  console.log(`Connected to Fabric (write): channel=${CHANNEL_NAME}, peer=${PEER_ENDPOINT}`);

  // Init read-side gateway (peer0.org2). Reuses same org1 user identity —
  // evaluateTransaction only needs a valid cert, endorsement policy irrelevant.
  try {
    if (fs.existsSync(READ_TLS_CERT_PATH)) {
      const readTls = grpc.credentials.createSsl(fs.readFileSync(READ_TLS_CERT_PATH));
      readClient = new grpc.Client(READ_PEER_ENDPOINT, readTls, {
        'grpc.ssl_target_name_override': READ_PEER_HOST_ALIAS,
        'grpc.max_receive_message_length': 100 * 1024 * 1024,
        'grpc.max_send_message_length': 100 * 1024 * 1024,
      });
      readGateway = connect({ client: readClient, identity, signer });
      const rn = readGateway.getNetwork(CHANNEL_NAME);
      readO2CContract = rn.getContract(O2C_CHAINCODE);
      readR2CContract = rn.getContract(R2C_CHAINCODE);
      console.log(`Connected to Fabric (read):  channel=${CHANNEL_NAME}, peer=${READ_PEER_ENDPOINT}`);
    }
  } catch (e) {
    console.warn(`Read-side gateway init failed (falling back to single peer): ${e.message}`);
  }
}

function getReadContractForProcess(businessProcess) {
  // Fall back to primary if read-side unavailable.
  if (businessProcess === 'O2C') return readO2CContract || o2cContract;
  return readR2CContract || r2cContract;
}

function getO2CContract() {
  if (!o2cContract) throw new Error('Fabric not initialized. Call initFabric() first.');
  return o2cContract;
}

function getR2CContract() {
  if (!r2cContract) throw new Error('Fabric not initialized. Call initFabric() first.');
  return r2cContract;
}

function getContractForProcess(businessProcess) {
  return businessProcess === 'O2C' ? getO2CContract() : getR2CContract();
}

function getGateway() {
  if (!gateway) throw new Error('Fabric not initialized.');
  return gateway;
}

function getNetwork() {
  if (!gateway) throw new Error('Fabric not initialized.');
  return gateway.getNetwork(CHANNEL_NAME);
}

function getChannelName() {
  return CHANNEL_NAME;
}

async function closeFabric() {
  if (gateway) { gateway.close(); gateway = null; o2cContract = null; r2cContract = null; }
  if (client)  { client.close();  client = null; }
  if (readGateway) { readGateway.close(); readGateway = null; readO2CContract = null; readR2CContract = null; }
  if (readClient)  { readClient.close();  readClient = null; }
}

// --- High-level helpers that call chaincode ---

async function submitRecord(record) {
  const contract = getContractForProcess(record.businessProcess);
  await contract.submitTransaction('PutRecord', JSON.stringify(record));
}

async function submitRecordsIndividually(records, businessProcess, windowSize = 20) {
  const contract = getContractForProcess(businessProcess);
  const size = Math.max(1, windowSize);
  const groups = new Map();

  for (const record of records) {
    const groupKey = `${record.rootId || record.recordId}|${record.moduleType || 'UNKNOWN'}`;
    const bucket = groups.get(groupKey) || [];
    bucket.push(record);
    groups.set(groupKey, bucket);
  }

  const submitWithRetry = async (record, attempts = 5) => {
    for (let a = 1; a <= attempts; a++) {
      try {
        const tx = await contract.submitAsync('PutRecord', { arguments: [JSON.stringify(record)] });
        const status = await tx.getStatus();
        if (status.successful) return;
        // status.code 11 = MVCC_READ_CONFLICT; 12 = PHANTOM_READ; both retryable
        if (a === attempts) {
          throw new Error(`transaction ${tx.getTransactionId()} failed with status code ${status.code}`);
        }
      } catch (err) {
        const msg = err.message || '';
        const retryable = /ABORTED|endorse|MVCC|PHANTOM|status code 11|status code 12|status code 10/.test(msg);
        if (!retryable || a === attempts) throw err;
      }
      await new Promise(r => setTimeout(r, 200 * Math.pow(2, a - 1) + Math.random() * 200));
    }
  };

  const groupRunners = Array.from(groups.values()).map(group => async () => {
    group.sort((a, b) => (a.version || 0) - (b.version || 0));
    for (const record of group) {
      await submitWithRetry(record);
    }
  });

  for (let i = 0; i < groupRunners.length; i += size) {
    const window = groupRunners.slice(i, i + size);
    await Promise.all(window.map(run => run()));
  }
}

async function submitRecordBatch(records, businessProcess) {
  const contract = getContractForProcess(businessProcess);
  await contract.submitTransaction('PutRecordBatch', JSON.stringify(records));
}

// Per-function TTL cache for evaluateTransaction. Dashboard/queries are
// expensive on-chain iterations; cache dedupes identical requests.
const EVAL_CACHE = new Map();
const EVAL_CACHE_TTL_MS = parseInt(process.env.EVAL_CACHE_TTL_MS || '60000');
function evalCacheGet(key) {
  const h = EVAL_CACHE.get(key);
  if (h && Date.now() - h.t < EVAL_CACHE_TTL_MS) return h.v;
  if (h) EVAL_CACHE.delete(key);
  return undefined;
}
function evalCacheSet(key, v) { EVAL_CACHE.set(key, { t: Date.now(), v }); }
function evalCacheBust() { EVAL_CACHE.clear(); }

async function evaluateTransaction(businessProcess, functionName, ...args) {
  const cacheKey = `ev:${businessProcess}:${functionName}:${JSON.stringify(args)}`;
  const cached = evalCacheGet(cacheKey);
  if (cached !== undefined) return cached;

  const primary = getContractForProcess(businessProcess);
  const readContract = getReadContractForProcess(businessProcess);
  const runOnce = async (contract) => {
    const result = await contract.evaluateTransaction(functionName, ...args);
    const text = Buffer.from(result).toString('utf8');
    return text ? JSON.parse(text) : null;
  };
  try {
    const v = await runOnce(readContract);
    evalCacheSet(cacheKey, v);
    return v;
  } catch (err) {
    const path = readContract === primary ? 'primary' : 'read';
    console.warn(`[evaluate] ${path} failed for ${functionName}: ${(err.message || '').slice(0, 180)}`);
    if (readContract === primary) throw err;
    try {
      const v = await runOnce(primary);
      evalCacheSet(cacheKey, v);
      return v;
    } catch (err2) {
      console.warn(`[evaluate] primary also failed for ${functionName}: ${(err2.message || '').slice(0, 180)}`);
      throw err2;
    }
  }
}

async function evaluateBoth(functionName, ...args) {
  const [o2c, r2c] = await Promise.all([
    evaluateTransaction('O2C', functionName, ...args).catch(() => null),
    evaluateTransaction('R2C', functionName, ...args).catch(() => null),
  ]);
  return { o2c, r2c };
}

module.exports = {
  initFabric,
  closeFabric,
  getO2CContract,
  getR2CContract,
  getContractForProcess,
  getGateway,
  getNetwork,
  getChannelName,
  submitRecord,
  submitRecordsIndividually,
  submitRecordBatch,
  evaluateTransaction,
  evaluateBoth,
  evalCacheBust,
  CHANNEL_NAME,
  O2C_CHAINCODE,
  R2C_CHAINCODE,
};
