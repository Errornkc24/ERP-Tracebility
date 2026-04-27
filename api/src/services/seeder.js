const { v4: uuidv4 } = require('uuid');
const { getActorForModule } = require('../data/actors');
const { CUSTOMERS } = require('../data/customers');
const { PRODUCTS } = require('../data/products');
const fabric = require('./fabric');

// Seeded RNG for reproducibility
function createRng(seed = 42) {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const O2C_MODULES = ['SALES_ORDER', 'CREDIT_CHECK', 'INVENTORY_RESERVATION', 'PICK_PACK', 'SHIPMENT', 'INVOICE', 'PAYMENT_RECEIPT', 'GL_ENTRY'];
const R2C_MODULES = ['RETURN_REQUEST', 'RETURN_AUTHORIZATION', 'RETURN_SHIPMENT', 'QUALITY_INSPECTION', 'CREDIT_MEMO', 'REFUND_CREDIT_NOTE', 'INVENTORY_RESTOCK', 'GL_REVERSAL_ENTRY'];

const O2C_HAPPY_PATH = {
  SALES_ORDER: ['Created', 'Confirmed'],
  CREDIT_CHECK: ['Initiated', 'Approved'],
  INVENTORY_RESERVATION: ['Reserved'],
  PICK_PACK: ['Pick List Generated', 'Picked', 'Packed', 'Quality Checked'],
  SHIPMENT: ['Dispatched', 'In Transit', 'Delivered'],
  INVOICE: ['Generated', 'Sent'],
  PAYMENT_RECEIPT: ['Pending', 'Fully Paid'],
  GL_ENTRY: ['Posted'],
};

const R2C_HAPPY_PATH = {
  RETURN_REQUEST: ['Submitted', 'Approved'],
  RETURN_AUTHORIZATION: ['Issued'],
  RETURN_SHIPMENT: ['Awaiting', 'In Transit', 'Received'],
  QUALITY_INSPECTION: ['Pending', 'Pass'],
  CREDIT_MEMO: ['Drafted', 'Approved', 'Issued'],
  REFUND_CREDIT_NOTE: ['Pending', 'Processed'],
  INVENTORY_RESTOCK: ['Restocked'],
  GL_REVERSAL_ENTRY: ['Posted'],
};

function generateBusinessDate(rng, baseDate, offsetDays) {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + offsetDays);
  const hour = 3 + Math.floor(rng() * 10);
  const minute = Math.floor(rng() * 60);
  date.setHours(hour, minute, Math.floor(rng() * 60), 0);
  if (date.getDay() === 0) date.setDate(date.getDate() + 1);
  return date.toISOString();
}

function pickItems(rng, count) {
  const items = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    let idx;
    do { idx = Math.floor(rng() * PRODUCTS.length); } while (used.has(idx));
    used.add(idx);
    const p = PRODUCTS[idx];
    const qty = Math.floor(rng() * 100) + 5;
    const lineTotal = qty * p.unitPrice;
    items.push({
      lineId: `L${String(i + 1).padStart(3, '0')}`,
      itemCode: p.sku,
      description: p.name,
      hsn: p.hsn,
      quantity: qty,
      unitPrice: p.unitPrice,
      taxRate: p.taxRate,
      lineTotal,
    });
  }
  return items;
}

function buildSalesOrderPayload(rng, customer, items) {
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const taxAmount = items.reduce((s, i) => s + (i.lineTotal * i.taxRate / 100), 0);
  return {
    salesOrderNumber: `SO-2024-${String(Math.floor(rng() * 90000) + 10000).padStart(5, '0')}`,
    customerCode: customer.code,
    customerName: customer.name,
    customerGST: customer.gst,
    shippingCity: customer.city,
    shippingState: customer.state,
    lineItems: items,
    subtotal: Math.round(subtotal),
    taxAmount: Math.round(taxAmount),
    totalAmount: Math.round(subtotal + taxAmount),
    currency: 'INR',
    paymentTerms: ['NET30', 'NET45', 'NET60', 'ADVANCE'][Math.floor(rng() * 4)],
    priority: rng() > 0.8 ? 'HIGH' : rng() > 0.5 ? 'MEDIUM' : 'LOW',
  };
}

function buildInvoicePayload(soPayload, rng) {
  return {
    invoiceNumber: `INV-2024-${String(Math.floor(rng() * 90000) + 10000).padStart(5, '0')}`,
    salesOrderRef: soPayload.salesOrderNumber,
    customerCode: soPayload.customerCode,
    customerName: soPayload.customerName,
    customerGST: soPayload.customerGST,
    lineItems: soPayload.lineItems,
    subtotal: soPayload.subtotal,
    taxAmount: soPayload.taxAmount,
    totalAmount: soPayload.totalAmount,
    currency: 'INR',
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    paymentTerms: soPayload.paymentTerms,
    bankDetails: { ifsc: 'HDFC0001234', account: 'XXXX4521' },
  };
}

function buildCreditCheckPayload(soPayload, rng) {
  return {
    creditCheckId: `CC-${String(Math.floor(rng() * 90000) + 10000)}`,
    customerCode: soPayload.customerCode,
    customerName: soPayload.customerName,
    requestedAmount: soPayload.totalAmount,
    creditLimit: Math.round(soPayload.totalAmount * (1 + rng())),
    currentOutstanding: Math.round(soPayload.totalAmount * rng() * 0.5),
    riskScore: Math.round(rng() * 100),
    decision: 'PENDING',
  };
}

function buildShipmentPayload(soPayload, rng) {
  return {
    shipmentId: `SHP-${String(Math.floor(rng() * 90000) + 10000)}`,
    salesOrderRef: soPayload.salesOrderNumber,
    carrier: ['BlueDart', 'DTDC', 'FedEx India', 'Delhivery', 'Gati'][Math.floor(rng() * 5)],
    trackingNumber: `TRK${String(Math.floor(rng() * 9000000) + 1000000)}`,
    origin: 'Mumbai Warehouse',
    destination: `${soPayload.shippingCity}, ${soPayload.shippingState}`,
    weight: Math.round(rng() * 500 + 10) + ' kg',
    packages: Math.floor(rng() * 10) + 1,
    estimatedDelivery: new Date(Date.now() + Math.floor(rng() * 7 + 3) * 86400000).toISOString().split('T')[0],
  };
}

function buildPaymentPayload(invoicePayload, rng) {
  return {
    paymentId: `PAY-${String(Math.floor(rng() * 90000) + 10000)}`,
    invoiceRef: invoicePayload.invoiceNumber,
    customerCode: invoicePayload.customerCode,
    customerName: invoicePayload.customerName,
    amountDue: invoicePayload.totalAmount,
    amountReceived: 0,
    paymentMode: ['NEFT', 'RTGS', 'UPI', 'Cheque', 'Wire Transfer'][Math.floor(rng() * 5)],
    bankRef: `BANK-${String(Math.floor(rng() * 900000) + 100000)}`,
    currency: 'INR',
  };
}

function buildGLPayload(soPayload, rng) {
  return {
    glEntryId: `GL-${String(Math.floor(rng() * 90000) + 10000)}`,
    journalNumber: `JV-2024-${String(Math.floor(rng() * 9000) + 1000)}`,
    accountCode: ['4100-REVENUE', '1200-AR', '2100-TAX-OUTPUT', '5100-COGS'][Math.floor(rng() * 4)],
    debitAmount: soPayload.totalAmount,
    creditAmount: soPayload.totalAmount,
    currency: 'INR',
    period: '2024-Q1',
    narration: `Revenue recognition for ${soPayload.salesOrderNumber}`,
  };
}

function buildPickPackPayload(soPayload, rng) {
  return {
    pickListId: `PL-${String(Math.floor(rng() * 90000) + 10000)}`,
    salesOrderRef: soPayload.salesOrderNumber,
    warehouseZone: ['Zone-A', 'Zone-B', 'Zone-C', 'Zone-D'][Math.floor(rng() * 4)],
    totalItems: soPayload.lineItems.length,
    pickedItems: 0,
    packedBoxes: 0,
    qcStatus: 'PENDING',
  };
}

function buildInventoryPayload(soPayload, rng) {
  return {
    reservationId: `RES-${String(Math.floor(rng() * 90000) + 10000)}`,
    salesOrderRef: soPayload.salesOrderNumber,
    warehouseId: ['WH-MUM-01', 'WH-DEL-01', 'WH-BLR-01', 'WH-CHN-01'][Math.floor(rng() * 4)],
    items: soPayload.lineItems.map(li => ({
      itemCode: li.itemCode,
      requested: li.quantity,
      reserved: li.quantity,
      available: Math.floor(li.quantity * (1 + rng())),
    })),
  };
}

function buildReturnRequestPayload(rng, customer) {
  const reasonCodes = ['DEFECTIVE', 'WRONG_ITEM', 'DAMAGED_IN_TRANSIT', 'NOT_AS_DESCRIBED', 'QUALITY_ISSUE', 'DUPLICATE_ORDER'];
  return {
    rmaNumber: `RMA-${String(Math.floor(rng() * 90000) + 10000)}`,
    originalOrderRef: `SO-2024-${String(Math.floor(rng() * 90000) + 10000)}`,
    customerCode: customer.code,
    customerName: customer.name,
    reasonCode: reasonCodes[Math.floor(rng() * reasonCodes.length)],
    description: 'Customer reported issue with received goods',
    requestedAction: rng() > 0.5 ? 'REFUND' : 'REPLACEMENT',
    itemCount: Math.floor(rng() * 5) + 1,
    estimatedValue: Math.round(rng() * 200000 + 5000),
  };
}

function buildReturnAuthPayload(rmaPayload, rng) {
  return {
    authorizationId: `RA-${String(Math.floor(rng() * 90000) + 10000)}`,
    rmaRef: rmaPayload.rmaNumber,
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    returnAddress: 'Mumbai Returns Center, Andheri East, Mumbai - 400069',
    shippingLabel: rng() > 0.5 ? 'PRE-PAID' : 'CUSTOMER-PAID',
    inspectionRequired: true,
  };
}

function buildReturnShipmentPayload(rmaPayload, rng) {
  return {
    returnShipmentId: `RSHP-${String(Math.floor(rng() * 90000) + 10000)}`,
    rmaRef: rmaPayload.rmaNumber,
    carrier: ['BlueDart', 'DTDC', 'India Post'][Math.floor(rng() * 3)],
    trackingNumber: `RTRK${String(Math.floor(rng() * 9000000) + 1000000)}`,
    origin: `${CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)].city}`,
    destination: 'Mumbai Returns Center',
    packageCount: Math.floor(rng() * 3) + 1,
  };
}

function buildQAPayload(rmaPayload, rng) {
  return {
    inspectionId: `QA-${String(Math.floor(rng() * 90000) + 10000)}`,
    rmaRef: rmaPayload.rmaNumber,
    inspectedItems: rmaPayload.itemCount,
    defectsFound: Math.floor(rng() * rmaPayload.itemCount),
    severity: ['MINOR', 'MAJOR', 'CRITICAL'][Math.floor(rng() * 3)],
    notes: 'Inspection completed per standard QA checklist',
    photoEvidence: rng() > 0.3,
  };
}

function buildCreditMemoPayload(rmaPayload, rng) {
  return {
    creditMemoId: `CM-${String(Math.floor(rng() * 90000) + 10000)}`,
    rmaRef: rmaPayload.rmaNumber,
    customerCode: rmaPayload.customerCode,
    customerName: rmaPayload.customerName,
    amount: rmaPayload.estimatedValue,
    taxCredit: Math.round(rmaPayload.estimatedValue * 0.18),
    totalCredit: Math.round(rmaPayload.estimatedValue * 1.18),
    currency: 'INR',
  };
}

function buildRefundPayload(cmPayload, rng) {
  return {
    refundId: `REF-${String(Math.floor(rng() * 90000) + 10000)}`,
    creditMemoRef: cmPayload.creditMemoId,
    customerCode: cmPayload.customerCode,
    refundAmount: cmPayload.totalCredit,
    refundMode: ['NEFT', 'ORIGINAL_PAYMENT', 'CREDIT_NOTE'][Math.floor(rng() * 3)],
    currency: 'INR',
  };
}

function buildRestockPayload(rmaPayload, rng) {
  return {
    restockId: `RST-${String(Math.floor(rng() * 90000) + 10000)}`,
    rmaRef: rmaPayload.rmaNumber,
    warehouseId: ['WH-MUM-01', 'WH-DEL-01'][Math.floor(rng() * 2)],
    itemCount: rmaPayload.itemCount,
    disposition: ['RESTOCK', 'QUARANTINE', 'WRITE_OFF'][Math.floor(rng() * 3)],
  };
}

function buildGLReversalPayload(cmPayload, rng) {
  return {
    glReversalId: `GLR-${String(Math.floor(rng() * 90000) + 10000)}`,
    creditMemoRef: cmPayload.creditMemoId,
    journalNumber: `JV-REV-2024-${String(Math.floor(rng() * 9000) + 1000)}`,
    accountCode: '4100-REVENUE-REVERSAL',
    debitAmount: cmPayload.totalCredit,
    creditAmount: cmPayload.totalCredit,
    narration: `Revenue reversal for ${cmPayload.creditMemoId}`,
  };
}

function computeDelta(prevPayload, newPayload) {
  const delta = [];
  for (const key of Object.keys(newPayload)) {
    if (key === 'lineItems') continue;
    if (JSON.stringify(prevPayload[key]) !== JSON.stringify(newPayload[key])) {
      delta.push({ field: key, from: prevPayload[key], to: newPayload[key] });
    }
  }
  return delta.length > 0 ? delta : null;
}

async function seed() {
  const rng = createRng(42);
  let blockNumber = 1;
  const baseDate = new Date();
  baseDate.setMonth(baseDate.getMonth() - 18);
  const envInt = (name, fallback) => {
    const raw = process.env[name];
    if (raw == null || raw === '') return fallback;
    const parsed = parseInt(raw, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
  };

  console.log('Generating and submitting O2C records to Fabric...');

  // Submit one Fabric transaction per record.
  // Records are sent in windows so the orderer can still cut blocks containing multiple transactions.
  const O2C_CYCLES = envInt('SEED_O2C_CYCLES', 150);
  const R2C_CYCLES = envInt('SEED_R2C_CYCLES', 50);
  const O2C_TARGET = envInt('SEED_O2C_TARGET', 0);
  const R2C_TARGET = envInt('SEED_R2C_TARGET', 0);
  const SUBMIT_WINDOW_SIZE = envInt('SEED_BATCH_SIZE', 50);

  let totalRecords = 0;
  let o2cCount = 0;
  const startedAt = Date.now();
  const logProgress = (label, n, target) => {
    const elapsed = (Date.now() - startedAt) / 1000;
    const rate = n / Math.max(elapsed, 1);
    const eta = target > n ? Math.round((target - n) / Math.max(rate, 0.1)) : 0;
    console.log(`  ${label}: ${n}${target ? '/' + target : ''} records  |  ${rate.toFixed(1)} tx/s  |  elapsed ${Math.round(elapsed)}s${eta ? `  |  ETA ${eta}s` : ''}`);
  };

  // O2C Lifecycles — target counts CYCLES (one cycle = one rootId lifecycle).
  let o2cBatch = [];
  const o2cLimit = O2C_TARGET > 0 ? O2C_TARGET : O2C_CYCLES;
  for (let cycle = 0; cycle < o2cLimit; cycle++) {
    o2cCount = cycle + 1;
    const rootId = uuidv4();
    const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)];
    const org = rng() > 0.5 ? 'ORG_A' : 'ORG_B';
    const itemCount = Math.floor(rng() * 4) + 1;
    const items = pickItems(rng, itemCount);
    const soPayload = buildSalesOrderPayload(rng, customer, items);
    const dayOffset = Math.floor(rng() * 540);

    const completionDepth = cycle < (O2C_CYCLES * 0.6) ? 8 : Math.floor(rng() * 7) + 1;

    const isDisputed = rng() < 0.05;
    const isFailedPayment = rng() < 0.03;
    const isCreditRejected = rng() < 0.04;
    const isModified = rng() < 0.1;
    const isFailedDelivery = rng() < 0.02;

    let parentId = null;
    const modulePayloads = {};

    for (let moduleIdx = 0; moduleIdx < Math.min(completionDepth, O2C_MODULES.length); moduleIdx++) {
      const moduleType = O2C_MODULES[moduleIdx];
      const happyPath = O2C_HAPPY_PATH[moduleType];
      let states = [...happyPath];

      if (moduleType === 'INVOICE' && isDisputed) states = ['Generated', 'Sent', 'Disputed', 'Revised'];
      if (moduleType === 'PAYMENT_RECEIPT' && isFailedPayment) states = ['Pending', 'Partial Payment', 'Written Off'];
      if (moduleType === 'CREDIT_CHECK' && isCreditRejected) states = ['Initiated', 'Rejected'];
      if (moduleType === 'SALES_ORDER' && isModified) states = ['Created', 'Modified', 'Confirmed'];
      if (moduleType === 'SHIPMENT' && isFailedDelivery) states = ['Dispatched', 'In Transit', 'Failed Delivery'];

      let payload;
      switch (moduleType) {
        case 'SALES_ORDER': payload = soPayload; break;
        case 'CREDIT_CHECK': payload = buildCreditCheckPayload(soPayload, rng); break;
        case 'INVENTORY_RESERVATION': payload = buildInventoryPayload(soPayload, rng); break;
        case 'PICK_PACK': payload = buildPickPackPayload(soPayload, rng); break;
        case 'SHIPMENT': payload = buildShipmentPayload(soPayload, rng); break;
        case 'INVOICE': payload = buildInvoicePayload(soPayload, rng); break;
        case 'PAYMENT_RECEIPT': payload = buildPaymentPayload(modulePayloads['INVOICE'] || soPayload, rng); break;
        case 'GL_ENTRY': payload = buildGLPayload(soPayload, rng); break;
        default: payload = {};
      }
      modulePayloads[moduleType] = payload;

      let prevPayload = null;
      let prevState = null;
      const moduleRecordId = uuidv4();

      for (let stateIdx = 0; stateIdx < states.length; stateIdx++) {
        const currentState = states[stateIdx];
        const actor = getActorForModule(moduleType, rng);
        const eventTime = generateBusinessDate(rng, baseDate, dayOffset + moduleIdx * 2 + stateIdx);

        let currentPayload = { ...payload };
        if (stateIdx > 0) {
          if (moduleType === 'INVOICE' && currentState === 'Disputed') {
            const origQty = currentPayload.lineItems[0].quantity;
            const newQty = Math.floor(origQty * 0.9);
            currentPayload = {
              ...currentPayload,
              lineItems: currentPayload.lineItems.map((li, idx) => idx === 0 ? { ...li, quantity: newQty, lineTotal: newQty * li.unitPrice } : li),
              subtotal: Math.round(currentPayload.subtotal * 0.9),
              totalAmount: Math.round(currentPayload.totalAmount * 0.9),
              disputeReason: 'Quantity mismatch reported by customer',
            };
          }
          if (moduleType === 'PAYMENT_RECEIPT' && currentState === 'Fully Paid') currentPayload = { ...currentPayload, amountReceived: currentPayload.amountDue };
          if (moduleType === 'PAYMENT_RECEIPT' && currentState === 'Partial Payment') currentPayload = { ...currentPayload, amountReceived: Math.round(currentPayload.amountDue * 0.6) };
          if (moduleType === 'PICK_PACK' && currentState === 'Picked') currentPayload = { ...currentPayload, pickedItems: currentPayload.totalItems };
          if (moduleType === 'PICK_PACK' && currentState === 'Packed') currentPayload = { ...currentPayload, packedBoxes: Math.floor(rng() * 5) + 1 };
          if (moduleType === 'CREDIT_CHECK' && currentState === 'Approved') currentPayload = { ...currentPayload, decision: 'APPROVED' };
          if (moduleType === 'CREDIT_CHECK' && currentState === 'Rejected') currentPayload = { ...currentPayload, decision: 'REJECTED', rejectionReason: 'Credit limit exceeded' };
        }

        const delta = prevPayload ? computeDelta(prevPayload, currentPayload) : null;
        const tags = [];
        if (isDisputed && moduleType === 'INVOICE') tags.push('disputed');
        if (soPayload.priority === 'HIGH') tags.push('high-value');
        if (soPayload.totalAmount > 500000) tags.push('high-value');
        if (isFailedPayment && moduleType === 'PAYMENT_RECEIPT') tags.push('payment-issue');

        o2cBatch.push({
          recordId: stateIdx === 0 ? moduleRecordId : uuidv4(),
          moduleType,
          businessProcess: 'O2C',
          organizationId: org,
          parentId,
          rootId,
          version: stateIdx + 1,
          state: currentState,
          previousState: prevState,
          payload: currentPayload,
          previousPayload: prevPayload,
          delta,
          actor,
          timestamps: {
            eventTime,
            blockTime: new Date(new Date(eventTime).getTime() + 500).toISOString(),
            erpSourceTime: new Date(new Date(eventTime).getTime() - 1000).toISOString(),
          },
          blockchainMeta: {
            txId: '', // Will be set by chaincode from real tx
            blockNumber: 0,
            channelId: 'erp-channel',
          },
          tags,
          comments: stateIdx === 0 ? `${moduleType} created for ${soPayload.salesOrderNumber}` : null,
        });

        prevPayload = currentPayload;
        prevState = currentState;
      }

      parentId = moduleRecordId;
      if (moduleType === 'CREDIT_CHECK' && isCreditRejected) break;
      if (moduleType === 'SHIPMENT' && isFailedDelivery) break;
    }

    // Submit a window of independent transactions. Target counts only
    // initial records (version=1); state-change versions count as extra tx.
    if (o2cBatch.length >= SUBMIT_WINDOW_SIZE) {
      await fabric.submitRecordsIndividually(o2cBatch, 'O2C', SUBMIT_WINDOW_SIZE);
      totalRecords += o2cBatch.length;
      o2cCount += o2cBatch.filter(r => r.version === 1).length;
      logProgress('O2C', o2cCount, O2C_TARGET);
      o2cBatch = [];
    }
  }

  // Flush remaining O2C
  if (o2cBatch.length > 0) {
    await fabric.submitRecordsIndividually(o2cBatch, 'O2C', SUBMIT_WINDOW_SIZE);
    totalRecords += o2cBatch.length;
    o2cCount += o2cBatch.filter(r => r.version === 1).length;
    console.log(`  O2C: submitted ${totalRecords} records (final batch)`);
  }

  console.log('Generating and submitting R2C records to Fabric...');

  // R2C Lifecycles
  let r2cBatch = [];
  let r2cCount = 0;
  const r2cLimit = R2C_TARGET > 0 ? Number.MAX_SAFE_INTEGER : R2C_CYCLES;
  for (let cycle = 0; cycle < r2cLimit; cycle++) {
    if (R2C_TARGET > 0 && r2cCount >= R2C_TARGET) break;
    const rootId = uuidv4();
    const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)];
    const org = rng() > 0.5 ? 'ORG_A' : 'ORG_B';
    const dayOffset = Math.floor(rng() * 540);

    const completionDepth = cycle < (R2C_CYCLES * 0.5) ? 8 : Math.floor(rng() * 7) + 1;
    const isEscalated = rng() < 0.02;
    const isQAFail = rng() < 0.05;
    const isRefundFailed = rng() < 0.03;
    const isLost = rng() < 0.02;

    let parentId = null;
    const modulePayloads = {};

    for (let moduleIdx = 0; moduleIdx < Math.min(completionDepth, R2C_MODULES.length); moduleIdx++) {
      const moduleType = R2C_MODULES[moduleIdx];
      const happyPath = R2C_HAPPY_PATH[moduleType];
      let states = [...happyPath];

      if (moduleType === 'RETURN_REQUEST' && isEscalated) states = ['Submitted', 'Escalated', 'Approved'];
      if (moduleType === 'QUALITY_INSPECTION' && isQAFail) states = ['Pending', 'Fail'];
      if (moduleType === 'REFUND_CREDIT_NOTE' && isRefundFailed) states = ['Pending', 'Failed', 'Reprocessed'];
      if (moduleType === 'RETURN_SHIPMENT' && isLost) states = ['Awaiting', 'In Transit', 'Lost'];

      let payload;
      const rmaPayload = modulePayloads['RETURN_REQUEST'];
      const cmPayload = modulePayloads['CREDIT_MEMO'];

      switch (moduleType) {
        case 'RETURN_REQUEST': payload = buildReturnRequestPayload(rng, customer); break;
        case 'RETURN_AUTHORIZATION': payload = buildReturnAuthPayload(rmaPayload || { rmaNumber: 'RMA-00000' }, rng); break;
        case 'RETURN_SHIPMENT': payload = buildReturnShipmentPayload(rmaPayload || { rmaNumber: 'RMA-00000' }, rng); break;
        case 'QUALITY_INSPECTION': payload = buildQAPayload(rmaPayload || { rmaNumber: 'RMA-00000', itemCount: 3 }, rng); break;
        case 'CREDIT_MEMO': payload = buildCreditMemoPayload(rmaPayload || { rmaNumber: 'RMA-00000', customerCode: customer.code, customerName: customer.name, estimatedValue: 50000 }, rng); break;
        case 'REFUND_CREDIT_NOTE': payload = buildRefundPayload(cmPayload || { creditMemoId: 'CM-00000', customerCode: customer.code, totalCredit: 59000 }, rng); break;
        case 'INVENTORY_RESTOCK': payload = buildRestockPayload(rmaPayload || { rmaNumber: 'RMA-00000', itemCount: 3 }, rng); break;
        case 'GL_REVERSAL_ENTRY': payload = buildGLReversalPayload(cmPayload || { creditMemoId: 'CM-00000', totalCredit: 59000 }, rng); break;
        default: payload = {};
      }
      modulePayloads[moduleType] = payload;

      let prevPayload = null;
      let prevState = null;
      const moduleRecordId = uuidv4();

      for (let stateIdx = 0; stateIdx < states.length; stateIdx++) {
        const currentState = states[stateIdx];
        const actor = getActorForModule(moduleType, rng);
        const eventTime = generateBusinessDate(rng, baseDate, dayOffset + moduleIdx * 2 + stateIdx);

        let currentPayload = { ...payload };
        if (moduleType === 'QUALITY_INSPECTION' && currentState === 'Fail') {
          currentPayload = { ...currentPayload, notes: 'Items failed quality standards - significant damage observed' };
        }
        if (moduleType === 'REFUND_CREDIT_NOTE' && currentState === 'Processed') {
          currentPayload = { ...currentPayload, processedDate: eventTime };
        }
        if (moduleType === 'INVENTORY_RESTOCK' && currentState === 'Quarantined') {
          currentPayload = { ...currentPayload, disposition: 'QUARANTINE', quarantineReason: 'Pending further inspection' };
        }

        const delta = prevPayload ? computeDelta(prevPayload, currentPayload) : null;
        const tags = [];
        if (isEscalated) tags.push('escalated');
        if (isQAFail && moduleType === 'QUALITY_INSPECTION') tags.push('qa-fail');
        if (payload.estimatedValue && payload.estimatedValue > 100000) tags.push('high-value');

        r2cBatch.push({
          recordId: stateIdx === 0 ? moduleRecordId : uuidv4(),
          moduleType,
          businessProcess: 'R2C',
          organizationId: org,
          parentId,
          rootId,
          version: stateIdx + 1,
          state: currentState,
          previousState: prevState,
          payload: currentPayload,
          previousPayload: prevPayload,
          delta,
          actor,
          timestamps: {
            eventTime,
            blockTime: new Date(new Date(eventTime).getTime() + 500).toISOString(),
            erpSourceTime: new Date(new Date(eventTime).getTime() - 1000).toISOString(),
          },
          blockchainMeta: {
            txId: '',
            blockNumber: 0,
            channelId: 'erp-channel',
          },
          tags,
          comments: stateIdx === 0 ? `${moduleType} created` : null,
        });

        prevPayload = currentPayload;
        prevState = currentState;
      }

      parentId = moduleRecordId;
      if (moduleType === 'RETURN_SHIPMENT' && isLost) break;
    }

    if (r2cBatch.length >= SUBMIT_WINDOW_SIZE) {
      await fabric.submitRecordsIndividually(r2cBatch, 'R2C', SUBMIT_WINDOW_SIZE);
      totalRecords += r2cBatch.length;
      r2cCount += r2cBatch.filter(r => r.version === 1).length;
      logProgress('R2C', r2cCount, R2C_TARGET);
      r2cBatch = [];
    }
  }

  // Flush remaining R2C
  if (r2cBatch.length > 0) {
    await fabric.submitRecordsIndividually(r2cBatch, 'R2C', SUBMIT_WINDOW_SIZE);
    totalRecords += r2cBatch.length;
    r2cCount += r2cBatch.filter(r => r.version === 1).length;
    console.log(`  R2C: submitted ${totalRecords} total records (final batch)`);
  }

  console.log(`Seeding complete! ${totalRecords} records committed to Fabric ledger.`);
  return totalRecords;
}

module.exports = { seed };
