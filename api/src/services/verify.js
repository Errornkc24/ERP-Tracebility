const fabric = require('./fabric');
const protos = require('@hyperledger/fabric-protos');

/**
 * Verify a transaction on the Fabric ledger using qscc system chaincode.
 * Returns real block data, endorsers, and validation status.
 */
async function verifyTransaction(txId) {
  const network = fabric.getNetwork();
  const channelName = fabric.getChannelName();
  const qscc = network.getContract('qscc');

  try {
    const txBytes = await qscc.evaluateTransaction('GetTransactionByID', channelName, txId);
    const processedTx = protos.peer.ProcessedTransaction.deserializeBinary(txBytes);
    const validationCode = processedTx.getValidationcode();

    const envelope = processedTx.getTransactionenvelope();
    const payloadBytes = envelope.getPayload_asU8();
    const payloadMsg = protos.common.Payload.deserializeBinary(payloadBytes);
    const header = payloadMsg.getHeader();
    const channelHeaderBytes = header.getChannelHeader_asU8();
    const channelHeader = protos.common.ChannelHeader.deserializeBinary(channelHeaderBytes);

    const ts = channelHeader.getTimestamp();
    const timestamp = ts
      ? new Date(ts.getSeconds() * 1000 + (ts.getNanos() || 0) / 1e6).toISOString()
      : null;

    let chaincodeId = '';
    try {
      const extBytes = channelHeader.getExtension_asU8();
      const headerExt = protos.peer.ChaincodeHeaderExtension.deserializeBinary(extBytes);
      const ccId = headerExt.getChaincodeId();
      chaincodeId = ccId ? ccId.getName() : '';
    } catch {
      chaincodeId = 'unknown';
    }

    let blockNumber = 0;
    try {
      const blockBytes = await qscc.evaluateTransaction('GetBlockByTxID', channelName, txId);
      const block = protos.common.Block.deserializeBinary(blockBytes);
      const blockHeader = block.getHeader();
      blockNumber = Number(blockHeader.getNumber());
    } catch {
      // Block number unavailable
    }

    const endorsers = [];
    const mspIds = new Set();
    try {
      const txData = payloadMsg.getData_asU8();
      const tx = protos.peer.Transaction.deserializeBinary(txData);
      const actions = tx.getActionsList();
      if (actions && actions.length > 0) {
        const actionPayloadBytes = actions[0].getPayload_asU8();
        const chaincodeActionPayload = protos.peer.ChaincodeActionPayload.deserializeBinary(actionPayloadBytes);
        const endorsedAction = chaincodeActionPayload.getAction();
        if (endorsedAction) {
          const endorsements = endorsedAction.getEndorsementsList();
          for (const endorsement of endorsements) {
            try {
              const endorserBytes = endorsement.getEndorser_asU8();
              const identity = protos.msp.SerializedIdentity.deserializeBinary(endorserBytes);
              const mspid = identity.getMspid();
              if (mspid) {
                mspIds.add(mspid);
                endorsers.push(mspid);
              }
            } catch {
              // Skip malformed endorser
            }
          }
        }
      }
    } catch {
      // Could not parse endorsements
    }

    const validationCodeNames = {
      0: 'VALID',
      10: 'ENDORSEMENT_POLICY_FAILURE',
      11: 'MVCC_READ_CONFLICT',
      12: 'PHANTOM_READ_CONFLICT',
      13: 'DUPLICATE_TXID',
      15: 'BAD_PAYLOAD',
      254: 'NOT_VALIDATED',
      255: 'INVALID_OTHER_REASON',
    };

    return {
      verified: validationCode === 0,
      txId,
      blockNumber,
      channelId: channelHeader.getChannelId() || channelName,
      timestamp,
      endorsers: [...new Set(endorsers)],
      mspIds: [...mspIds],
      validationCode: validationCodeNames[validationCode] || `UNKNOWN(${validationCode})`,
      chaincodeId,
      type: channelHeader.getType(),
    };
  } catch (err) {
    if (err.message && (err.message.includes('not found') || err.message.includes('Failed to get transaction'))) {
      return {
        verified: false,
        txId,
        error: 'Transaction not found on ledger',
      };
    }
    throw err;
  }
}

module.exports = { verifyTransaction };
