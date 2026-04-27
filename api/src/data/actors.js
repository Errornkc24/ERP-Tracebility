const ACTORS = [
  // Sales
  { userId: 'USR-001', name: 'Priya Sharma', role: 'SALES_REP', orgId: 'ORG_A', ipAddress: '10.0.0.5' },
  { userId: 'USR-002', name: 'Rajesh Kumar', role: 'SALES_MANAGER', orgId: 'ORG_A', ipAddress: '10.0.0.6' },
  { userId: 'USR-003', name: 'Anita Desai', role: 'SALES_REP', orgId: 'ORG_B', ipAddress: '10.0.1.5' },

  // Finance
  { userId: 'USR-004', name: 'Vikram Patel', role: 'CREDIT_ANALYST', orgId: 'ORG_A', ipAddress: '10.0.0.10' },
  { userId: 'USR-005', name: 'Meera Iyer', role: 'FINANCE_MANAGER', orgId: 'ORG_A', ipAddress: '10.0.0.11' },
  { userId: 'USR-006', name: 'Suresh Nair', role: 'AR_CLERK', orgId: 'ORG_A', ipAddress: '10.0.0.12' },
  { userId: 'USR-007', name: 'Kavita Reddy', role: 'AR_CLERK', orgId: 'ORG_B', ipAddress: '10.0.1.12' },
  { userId: 'USR-008', name: 'Arun Joshi', role: 'FINANCE_MANAGER', orgId: 'ORG_B', ipAddress: '10.0.1.11' },
  { userId: 'USR-009', name: 'Deepa Menon', role: 'TREASURY', orgId: 'ORG_A', ipAddress: '10.0.0.15' },

  // Warehouse
  { userId: 'USR-010', name: 'Ramesh Gupta', role: 'WAREHOUSE_STAFF', orgId: 'ORG_B', ipAddress: '10.0.1.20' },
  { userId: 'USR-011', name: 'Sunita Verma', role: 'WAREHOUSE_OPERATOR', orgId: 'ORG_B', ipAddress: '10.0.1.21' },
  { userId: 'USR-012', name: 'Manoj Tiwari', role: 'WAREHOUSE_STAFF', orgId: 'ORG_A', ipAddress: '10.0.0.20' },
  { userId: 'USR-013', name: 'Pooja Agarwal', role: 'WAREHOUSE_OPERATOR', orgId: 'ORG_A', ipAddress: '10.0.0.21' },

  // Logistics
  { userId: 'USR-014', name: 'Amit Singh', role: 'LOGISTICS_COORDINATOR', orgId: 'ORG_B', ipAddress: '10.0.1.30' },
  { userId: 'USR-015', name: 'Neha Kapoor', role: 'LOGISTICS_COORDINATOR', orgId: 'ORG_A', ipAddress: '10.0.0.30' },

  // Accounting
  { userId: 'USR-016', name: 'Sanjay Mishra', role: 'ACCOUNTANT', orgId: 'ORG_A', ipAddress: '10.0.0.40' },
  { userId: 'USR-017', name: 'Ritu Chopra', role: 'ACCOUNTANT', orgId: 'ORG_B', ipAddress: '10.0.1.40' },

  // Customer Service
  { userId: 'USR-018', name: 'Kiran Bhat', role: 'CS_REP', orgId: 'ORG_A', ipAddress: '10.0.0.50' },
  { userId: 'USR-019', name: 'Divya Saxena', role: 'CS_MANAGER', orgId: 'ORG_A', ipAddress: '10.0.0.51' },
  { userId: 'USR-020', name: 'Rahul Mehta', role: 'CS_REP', orgId: 'ORG_B', ipAddress: '10.0.1.50' },

  // QA
  { userId: 'USR-021', name: 'Smita Kulkarni', role: 'QA_INSPECTOR', orgId: 'ORG_B', ipAddress: '10.0.1.60' },
  { userId: 'USR-022', name: 'Harsh Trivedi', role: 'QA_INSPECTOR', orgId: 'ORG_A', ipAddress: '10.0.0.60' },

  // Additional
  { userId: 'USR-023', name: 'Nandini Rao', role: 'SALES_REP', orgId: 'ORG_B', ipAddress: '10.0.1.7' },
  { userId: 'USR-024', name: 'Vivek Pandey', role: 'CREDIT_ANALYST', orgId: 'ORG_B', ipAddress: '10.0.1.10' },
  { userId: 'USR-025', name: 'Lakshmi Pillai', role: 'TREASURY', orgId: 'ORG_B', ipAddress: '10.0.1.15' },
];

const ROLE_TO_MODULES = {
  SALES_REP: ['SALES_ORDER'],
  SALES_MANAGER: ['SALES_ORDER'],
  CREDIT_ANALYST: ['CREDIT_CHECK'],
  FINANCE_MANAGER: ['CREDIT_CHECK', 'INVOICE', 'REFUND_CREDIT_NOTE'],
  AR_CLERK: ['INVOICE', 'PAYMENT_RECEIPT', 'CREDIT_MEMO'],
  TREASURY: ['PAYMENT_RECEIPT', 'REFUND_CREDIT_NOTE'],
  WAREHOUSE_STAFF: ['INVENTORY_RESERVATION', 'INVENTORY_RESTOCK'],
  WAREHOUSE_OPERATOR: ['PICK_PACK'],
  LOGISTICS_COORDINATOR: ['SHIPMENT', 'RETURN_SHIPMENT'],
  ACCOUNTANT: ['GL_ENTRY', 'GL_REVERSAL_ENTRY'],
  CS_REP: ['RETURN_REQUEST'],
  CS_MANAGER: ['RETURN_AUTHORIZATION'],
  QA_INSPECTOR: ['QUALITY_INSPECTION'],
};

function getActorForModule(moduleType, rng) {
  const eligible = ACTORS.filter(a => {
    const modules = ROLE_TO_MODULES[a.role] || [];
    return modules.includes(moduleType);
  });
  if (eligible.length === 0) return ACTORS[Math.floor(rng() * ACTORS.length)];
  return eligible[Math.floor(rng() * eligible.length)];
}

module.exports = { ACTORS, ROLE_TO_MODULES, getActorForModule };
