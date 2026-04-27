# ERP Traceability — Hyperledger Fabric

End-to-end ERP audit trail on Hyperledger Fabric. O2C (Order-to-Cash) and R2C (Return-to-Cash) lifecycles stored as immutable records on chain. Real on-chain verification via `qscc`.

## Architecture

```
┌─────────────┐    ┌──────────────┐    ┌────────────────────┐
│   Frontend  │───▶│   Express    │───▶│  Fabric Gateway    │
│  (React)    │    │   API :3001  │    │  (Node SDK)        │
└─────────────┘    └──────────────┘    └────────┬───────────┘
                                                │
                                        ┌───────▼────────────┐
                                        │  Fabric Network    │
                                        │  ─ peer0.org1      │
                                        │  ─ peer0.org2      │
                                        │  ─ orderer         │
                                        │  ─ CouchDB state   │
                                        │                    │
                                        │  Chaincodes:       │
                                        │    erp-o2c (Go)    │
                                        │    erp-r2c (Go)    │
                                        └────────────────────┘
```

Every record write = real Fabric transaction. Verify-on-chain hits `qscc.GetTransactionByID` + `GetBlockByTxID` to pull actual block number, endorsers, MSP IDs, validation code.

## Prerequisites

- Docker + docker compose
- Go 1.21+
- Node.js 18+
- Fabric binaries + images. Install via:
  ```bash
  curl -sSL https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh | bash -s -- binary docker
  ```
  Binaries land in `./bin/`. Images pulled for Fabric 2.5+.

## Deploy (one-shot)

```bash
./deploy.sh
```

Script does:
1. `network.sh up createChannel -ca -s couchdb` (brings up peers + orderer + CAs + CouchDB)
2. Builds Go chaincode (`go mod tidy` + `go mod vendor` in each chaincode dir)
3. Deploys `erp-o2c` + `erp-r2c` chaincodes with `network.sh deployCC`
4. `npm install` in API dir
5. Writes `api/.env` with Fabric connection params
6. Invokes `InitLedger` on both chaincodes to verify

## Run

Start API (auto-seeds empty ledger):
```bash
cd api && npm start
```

Start frontend:
```bash
cd frontend && npm run dev
```

Open http://localhost:5173

## Reseed manually

```bash
cd api && npm run seed
```

Tunable via env:
```
SEED_O2C_CYCLES=150
SEED_R2C_CYCLES=50
SEED_BATCH_SIZE=50
```

`SEED_BATCH_SIZE` is the submit window size used while seeding. Each record is now sent as its own Fabric transaction via `PutRecord`, while up to `SEED_BATCH_SIZE` transactions may be in flight together so the orderer can still include multiple transactions in one block.

## Tear down

```bash
cd test-network && ./network.sh down
```

## Chaincode API

Both `erp-o2c` and `erp-r2c` expose:

| Function              | Type     | Description                                    |
|-----------------------|----------|------------------------------------------------|
| `PutRecord`           | submit   | Append 1 record                                |
| `PutRecordBatch`      | submit   | Append N records in one tx (available, not used by seeder) |
| `GetRecord`           | evaluate | Latest version of record by ID                 |
| `GetRecordVersion`    | evaluate | Specific version of record                     |
| `GetRecordHistory`    | evaluate | All versions for rootId + moduleType           |
| `GetChain`            | evaluate | Latest per module for rootId                   |
| `Search`              | evaluate | CouchDB regex across recordId/actor/state      |
| `GetDashboardStats`   | evaluate | Aggregate stats                                |
| `GetModuleCounts`     | evaluate | Per-module rootId counts                       |
| `GetRecentActivity`   | evaluate | Recent N records                               |
| `GetO2CFunnel`/`GetR2CFunnel` | evaluate | Pipeline funnel                        |
| `GetTopActors`        | evaluate | Actors by action count                         |
| `GetStateDistribution`| evaluate | Per-module state histogram                     |
| `GetDisputeTrend`     | evaluate | Daily anomaly counts                           |
| `GetOrgComparison`    | evaluate | Per-org per-module counts                      |
| `GetAllActors`        | evaluate | All distinct actors                            |
| `GetActorProfile`     | evaluate | Actor's full activity                          |
| `GetRecordByTxID`     | evaluate | Lookup record by Fabric tx ID                  |
| `AdvancedQuery`       | evaluate | Raw CouchDB selector passthrough               |

## API endpoints

All at `/api/v1/*`, proxied from Vite dev server:

- `GET /dashboard/stats` — merged O2C+R2C stats
- `GET /dashboard/activity?limit=N`
- `GET /dashboard/volume?days=N`
- `GET /dashboard/o2c-funnel`, `/dashboard/r2c-funnel`
- `GET /dashboard/top-actors?limit=N`
- `GET /dashboard/state-distribution`
- `GET /dashboard/dispute-trend`
- `GET /dashboard/org-comparison`
- `GET /dashboard/module-counts`
- `GET /search?q=...`
- `GET /records/:id`
- `GET /records/:id/history`
- `GET /records/:id/chain`
- `GET /modules/:type?page=1&limit=50&state=&from=&to=&actorId=&org=&search=`
- `GET /actors`
- `GET /actors/:userId`
- `GET /query?moduleType=&process=O2C|R2C&...`
- `GET /audit/verify/:txId` — **real on-chain verify via qscc**
- `POST /seed`
- `GET /status`

## Verify on-chain

Click "Verify On-Chain" on any record detail page. API calls:

```
qscc.GetTransactionByID(channel, txId) → ProcessedTransaction
qscc.GetBlockByTxID(channel, txId)     → Block
```

Decodes protobuf, extracts:
- validation code (0 = VALID)
- block number
- endorsing MSP IDs from `ChaincodeActionPayload.action.endorsements`
- channel header timestamp
- chaincode ID from header extension

Returns to frontend as JSON. Shows all fields in verify card.

## Project layout

```
.
├── api/
│   ├── src/
│   │   ├── index.js              # Express routes
│   │   ├── services/
│   │   │   ├── fabric.js         # Fabric Gateway client
│   │   │   ├── verify.js         # qscc-based verify
│   │   │   └── seeder.js         # Submits seed via chaincode
│   │   └── data/                 # Actors, customers, products fixtures
│   ├── package.json
│   └── .env                      # Written by deploy.sh
├── chaincode/
│   ├── erp-o2c/                  # Go chaincode — O2C modules
│   │   ├── main.go
│   │   ├── chaincode.go
│   │   ├── go.mod
│   │   └── META-INF/statedb/couchdb/indexes/indexDoc.json
│   ├── erp-r2c/                  # Go chaincode — R2C modules
│   └── erp-common/models.go
├── frontend/                     # React + Vite + Tailwind UI
├── test-network/                 # Fabric test-network (unchanged from samples)
└── deploy.sh                     # One-shot bring-up
```

## Environment vars (`api/.env`)

```
CHANNEL_NAME=mychannel
O2C_CHAINCODE=erp-o2c
R2C_CHAINCODE=erp-r2c
MSP_ID=Org1MSP
PEER_ENDPOINT=localhost:7051
PEER_HOST_ALIAS=peer0.org1.example.com
PORT=3001
```

## No standalone mode

API refuses to start if Fabric unreachable. SQLite removed. All reads + writes flow through chaincode. Verify endpoint calls real `qscc` — no simulation.
