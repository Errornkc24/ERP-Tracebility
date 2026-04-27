package erpcommon

// Actor represents the user who performed an action
type Actor struct {
	UserID    string `json:"userId"`
	Name      string `json:"name"`
	Role      string `json:"role"`
	OrgID     string `json:"orgId"`
	IPAddress string `json:"ipAddress"`
}

// Timestamps holds all relevant timestamps for an audit record
type Timestamps struct {
	EventTime     string `json:"eventTime"`
	BlockTime     string `json:"blockTime"`
	ERPSourceTime string `json:"erpSourceTime"`
}

// BlockchainMeta holds Fabric-specific metadata
type BlockchainMeta struct {
	TxID        string `json:"txId"`
	BlockNumber int64  `json:"blockNumber"`
	ChannelID   string `json:"channelId"`
}

// DeltaEntry represents a single field change
type DeltaEntry struct {
	Field string      `json:"field"`
	From  interface{} `json:"from"`
	To    interface{} `json:"to"`
}

// ERPRecord is the universal record schema for every blockchain entry
type ERPRecord struct {
	RecordID        string                 `json:"recordId"`
	ModuleType      string                 `json:"moduleType"`
	BusinessProcess string                 `json:"businessProcess"`
	OrganizationID  string                 `json:"organizationId"`
	ParentID        string                 `json:"parentId,omitempty"`
	RootID          string                 `json:"rootId"`
	Version         int                    `json:"version"`
	State           string                 `json:"state"`
	PreviousState   string                 `json:"previousState,omitempty"`
	Payload         map[string]interface{} `json:"payload"`
	PreviousPayload map[string]interface{} `json:"previousPayload,omitempty"`
	Delta           []DeltaEntry           `json:"delta,omitempty"`
	Actor           Actor                  `json:"actor"`
	Timestamps      Timestamps             `json:"timestamps"`
	BlockchainMeta  BlockchainMeta         `json:"blockchainMeta"`
	Tags            []string               `json:"tags"`
	Comments        string                 `json:"comments,omitempty"`
	DocType         string                 `json:"docType"`
}

// O2C Module Types
const (
	ModuleSalesOrder          = "SALES_ORDER"
	ModuleCreditCheck         = "CREDIT_CHECK"
	ModuleInventoryReservation = "INVENTORY_RESERVATION"
	ModulePickPack            = "PICK_PACK"
	ModuleShipment            = "SHIPMENT"
	ModuleInvoice             = "INVOICE"
	ModulePaymentReceipt      = "PAYMENT_RECEIPT"
	ModuleGLEntry             = "GL_ENTRY"
)

// R2C Module Types
const (
	ModuleReturnRequest      = "RETURN_REQUEST"
	ModuleReturnAuthorization = "RETURN_AUTHORIZATION"
	ModuleReturnShipment     = "RETURN_SHIPMENT"
	ModuleQualityInspection  = "QUALITY_INSPECTION"
	ModuleCreditMemo         = "CREDIT_MEMO"
	ModuleRefundCreditNote   = "REFUND_CREDIT_NOTE"
	ModuleInventoryRestock   = "INVENTORY_RESTOCK"
	ModuleGLReversalEntry    = "GL_REVERSAL_ENTRY"
)

// Business Processes
const (
	ProcessO2C = "O2C"
	ProcessR2C = "R2C"
)

// ValidO2CModules returns valid module types for Order-to-Cash
func ValidO2CModules() []string {
	return []string{
		ModuleSalesOrder, ModuleCreditCheck, ModuleInventoryReservation,
		ModulePickPack, ModuleShipment, ModuleInvoice,
		ModulePaymentReceipt, ModuleGLEntry,
	}
}

// ValidR2CModules returns valid module types for Return-to-Cash
func ValidR2CModules() []string {
	return []string{
		ModuleReturnRequest, ModuleReturnAuthorization, ModuleReturnShipment,
		ModuleQualityInspection, ModuleCreditMemo, ModuleRefundCreditNote,
		ModuleInventoryRestock, ModuleGLReversalEntry,
	}
}
