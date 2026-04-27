package main

import (
	"encoding/json"
	"fmt"
	"strings"

	"github.com/hyperledger/fabric-contract-api-go/contractapi"
)

// ERPR2CContract implements the R2C audit trail chaincode
type ERPR2CContract struct {
	contractapi.Contract
}

// Actor represents the user who performed an action
type Actor struct {
	UserID    string `json:"userId"`
	Name      string `json:"name"`
	Role      string `json:"role"`
	OrgID     string `json:"orgId"`
	IPAddress string `json:"ipAddress"`
}

// Timestamps holds all relevant timestamps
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

// ERPRecord is the universal audit record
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

// Valid R2C module types
var validR2CModules = map[string]bool{
	"RETURN_REQUEST":      true,
	"RETURN_AUTHORIZATION": true,
	"RETURN_SHIPMENT":     true,
	"QUALITY_INSPECTION":  true,
	"CREDIT_MEMO":         true,
	"REFUND_CREDIT_NOTE":  true,
	"INVENTORY_RESTOCK":   true,
	"GL_REVERSAL_ENTRY":   true,
}

// InitLedger initializes the chaincode
func (c *ERPR2CContract) InitLedger(ctx contractapi.TransactionContextInterface) error {
	return nil
}

// PutRecord stores an ERP audit record on the ledger
func (c *ERPR2CContract) PutRecord(ctx contractapi.TransactionContextInterface, recordJSON string) error {
	var record ERPRecord
	if err := json.Unmarshal([]byte(recordJSON), &record); err != nil {
		return fmt.Errorf("failed to unmarshal record: %v", err)
	}

	if record.RecordID == "" {
		return fmt.Errorf("recordId is required")
	}
	if !validR2CModules[record.ModuleType] {
		return fmt.Errorf("invalid R2C module type: %s", record.ModuleType)
	}
	if record.BusinessProcess != "R2C" {
		return fmt.Errorf("business process must be R2C, got: %s", record.BusinessProcess)
	}

	record.DocType = "erpRecord"
	txID := ctx.GetStub().GetTxID()
	record.BlockchainMeta.TxID = txID
	record.BlockchainMeta.ChannelID = ctx.GetStub().GetChannelID()

	recordBytes, err := json.Marshal(record)
	if err != nil {
		return fmt.Errorf("failed to marshal record: %v", err)
	}

	key := fmt.Sprintf("%s~%d", record.RecordID, record.Version)
	if err := ctx.GetStub().PutState(key, recordBytes); err != nil {
		return err
	}
	return upsertLatestTwinR2C(ctx, &record)
}

func upsertLatestTwinR2C(ctx contractapi.TransactionContextInterface, r *ERPRecord) error {
	if r.RootID == "" || r.ModuleType == "" {
		return nil
	}
	latestKey := fmt.Sprintf("latest~%s~%s", r.RootID, r.ModuleType)
	twin := *r
	twin.DocType = "erpRecordLatest"
	b, err := json.Marshal(twin)
	if err != nil {
		return err
	}
	return ctx.GetStub().PutState(latestKey, b)
}

// PutRecordBatch stores multiple records in a single transaction
func (c *ERPR2CContract) PutRecordBatch(ctx contractapi.TransactionContextInterface, recordsJSON string) error {
	var records []ERPRecord
	if err := json.Unmarshal([]byte(recordsJSON), &records); err != nil {
		return fmt.Errorf("failed to unmarshal records: %v", err)
	}

	txID := ctx.GetStub().GetTxID()
	channelID := ctx.GetStub().GetChannelID()

	for i, record := range records {
		if record.RecordID == "" {
			return fmt.Errorf("record %d: recordId is required", i)
		}
		if !validR2CModules[record.ModuleType] {
			return fmt.Errorf("record %d: invalid R2C module type: %s", i, record.ModuleType)
		}

		record.DocType = "erpRecord"
		record.BlockchainMeta.TxID = txID
		record.BlockchainMeta.ChannelID = channelID

		recordBytes, err := json.Marshal(record)
		if err != nil {
			return fmt.Errorf("record %d: failed to marshal: %v", i, err)
		}

		key := fmt.Sprintf("%s~%d", record.RecordID, record.Version)
		if err := ctx.GetStub().PutState(key, recordBytes); err != nil {
			return fmt.Errorf("record %d: failed to put state: %v", i, err)
		}
		if err := upsertLatestTwinR2C(ctx, &record); err != nil {
			return fmt.Errorf("record %d: failed to upsert latest: %v", i, err)
		}
	}

	return nil
}

// GetRecord retrieves a specific record by recordId (latest version)
func (c *ERPR2CContract) GetRecord(ctx contractapi.TransactionContextInterface, recordID string) (string, error) {
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord","recordId":"%s"},"sort":[{"version":"desc"}],"limit":1}`, recordID)
	return c.querySingle(ctx, query)
}

// GetRecordVersion retrieves a specific version of a record
func (c *ERPR2CContract) GetRecordVersion(ctx contractapi.TransactionContextInterface, recordID string, version int) (string, error) {
	key := fmt.Sprintf("%s~%d", recordID, version)
	data, err := ctx.GetStub().GetState(key)
	if err != nil {
		return "", fmt.Errorf("failed to read state: %v", err)
	}
	if data == nil {
		return "", fmt.Errorf("record not found: %s v%d", recordID, version)
	}
	return string(data), nil
}

// GetRecordHistory retrieves all versions of a record by rootId and moduleType
func (c *ERPR2CContract) GetRecordHistory(ctx contractapi.TransactionContextInterface, rootID string, moduleType string) (string, error) {
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord","rootId":"%s","moduleType":"%s"},"sort":[{"version":"asc"}]}`, rootID, moduleType)
	return c.queryMultiple(ctx, query)
}

// GetChain retrieves the full process chain by rootId
func (c *ERPR2CContract) GetChain(ctx contractapi.TransactionContextInterface, rootID string) (string, error) {
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord","rootId":"%s"},"sort":[{"version":"desc"}]}`, rootID)
	results, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	moduleMap := make(map[string]ERPRecord)
	for _, r := range results {
		if existing, ok := moduleMap[r.ModuleType]; !ok || r.Version > existing.Version {
			moduleMap[r.ModuleType] = r
		}
	}

	var chain []ERPRecord
	for _, r := range moduleMap {
		chain = append(chain, r)
	}

	chainBytes, err := json.Marshal(chain)
	if err != nil {
		return "", fmt.Errorf("failed to marshal chain: %v", err)
	}
	return string(chainBytes), nil
}

// QueryByModule returns records for a given module type
func (c *ERPR2CContract) QueryByModule(ctx contractapi.TransactionContextInterface, queryJSON string) (string, error) {
	return c.queryMultiple(ctx, queryJSON)
}

// QueryLatestPaged — CouchDB-paginated query over erpRecordLatest twins.
func (c *ERPR2CContract) QueryLatestPaged(ctx contractapi.TransactionContextInterface, queryJSON string, pageSize int32, bookmark string) (string, error) {
	if pageSize <= 0 {
		pageSize = 30
	}
	iter, meta, err := ctx.GetStub().GetQueryResultWithPagination(queryJSON, pageSize, bookmark)
	if err != nil {
		return "", fmt.Errorf("paged query failed: %v", err)
	}
	defer iter.Close()

	items := []json.RawMessage{}
	for iter.HasNext() {
		r, err := iter.Next()
		if err != nil {
			return "", err
		}
		items = append(items, json.RawMessage(r.Value))
	}
	resp := map[string]interface{}{
		"items":    items,
		"bookmark": meta.Bookmark,
		"fetched":  meta.FetchedRecordsCount,
	}
	b, err := json.Marshal(resp)
	if err != nil {
		return "", err
	}
	return string(b), nil
}

// Search performs text search across records
func (c *ERPR2CContract) Search(ctx contractapi.TransactionContextInterface, searchTerm string) (string, error) {
	query := fmt.Sprintf(`{
		"selector": {
			"docType": "erpRecord",
			"$or": [
				{"recordId": {"$regex": "(?i)%s"}},
				{"actor.name": {"$regex": "(?i)%s"}},
				{"actor.userId": {"$regex": "(?i)%s"}},
				{"state": {"$regex": "(?i)%s"}},
				{"rootId": {"$regex": "(?i)%s"}},
				{"blockchainMeta.txId": {"$regex": "(?i)%s"}}
			]
		},
		"limit": 200
	}`, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm)
	return c.queryMultiple(ctx, query)
}

// GetDashboardStats returns aggregate statistics for R2C
func (c *ERPR2CContract) GetDashboardStats(ctx contractapi.TransactionContextInterface) (string, error) {
	allQuery := `{"selector":{"docType":"erpRecord"},"fields":["rootId","moduleType","state","actor"]}`
	records, err := c.queryAll(ctx, allQuery)
	if err != nil {
		return "", err
	}

	total := len(records)
	rootIds := make(map[string]bool)
	anomalyStates := map[string]bool{
		"Disputed": true, "Failed": true, "Escalated": true,
		"Written Off": true, "Rejected": true, "Lost": true,
	}
	anomalies := 0
	actorIds := make(map[string]bool)
	returnRoots := make(map[string]bool)

	for _, r := range records {
		rootIds[r.RootID] = true
		actorIds[r.Actor.UserID] = true
		if anomalyStates[r.State] {
			anomalies++
		}
		if r.ModuleType == "RETURN_REQUEST" {
			returnRoots[r.RootID] = true
		}
	}

	stats := map[string]interface{}{
		"totalTransactions": total,
		"activeR2C":         len(rootIds),
		"anomalies":         anomalies,
		"totalActors":       len(actorIds),
		"totalReturns":      len(returnRoots),
	}

	statsBytes, _ := json.Marshal(stats)
	return string(statsBytes), nil
}

// GetModuleCounts returns record counts grouped by module type
func (c *ERPR2CContract) GetModuleCounts(ctx contractapi.TransactionContextInterface) (string, error) {
	query := `{"selector":{"docType":"erpRecord"},"fields":["moduleType","rootId"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	moduleSets := make(map[string]map[string]bool)
	for _, r := range records {
		if moduleSets[r.ModuleType] == nil {
			moduleSets[r.ModuleType] = make(map[string]bool)
		}
		moduleSets[r.ModuleType][r.RootID] = true
	}

	var counts []map[string]interface{}
	for mt, roots := range moduleSets {
		counts = append(counts, map[string]interface{}{
			"moduleType":      mt,
			"businessProcess": "R2C",
			"count":           len(roots),
		})
	}

	countsBytes, _ := json.Marshal(counts)
	return string(countsBytes), nil
}

// GetRecentActivity returns most recent records
func (c *ERPR2CContract) GetRecentActivity(ctx contractapi.TransactionContextInterface, limitStr string) (string, error) {
	limit := 50
	if limitStr != "" {
		fmt.Sscanf(limitStr, "%d", &limit)
	}
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord"},"sort":[{"timestamps.eventTime":"desc"}],"limit":%d}`, limit)
	return c.queryMultiple(ctx, query)
}

// GetR2CFunnel returns funnel data for R2C process
func (c *ERPR2CContract) GetR2CFunnel(ctx contractapi.TransactionContextInterface) (string, error) {
	modules := []string{"RETURN_REQUEST", "RETURN_AUTHORIZATION", "RETURN_SHIPMENT", "QUALITY_INSPECTION", "CREDIT_MEMO", "REFUND_CREDIT_NOTE", "INVENTORY_RESTOCK", "GL_REVERSAL_ENTRY"}
	labels := []string{"RMA Requests", "Authorizations", "Return Ships", "QA Inspection", "Credit Memos", "Refunds", "Restock", "GL Reversals"}

	query := `{"selector":{"docType":"erpRecord"},"fields":["moduleType","rootId"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	moduleSets := make(map[string]map[string]bool)
	for _, r := range records {
		if moduleSets[r.ModuleType] == nil {
			moduleSets[r.ModuleType] = make(map[string]bool)
		}
		moduleSets[r.ModuleType][r.RootID] = true
	}

	var funnel []map[string]interface{}
	firstCount := len(moduleSets[modules[0]])
	for i, m := range modules {
		count := len(moduleSets[m])
		pct := 0
		if firstCount > 0 {
			pct = count * 100 / firstCount
		}
		funnel = append(funnel, map[string]interface{}{
			"stage":      labels[i],
			"count":      count,
			"percentage": pct,
		})
	}

	funnelBytes, _ := json.Marshal(funnel)
	return string(funnelBytes), nil
}

// GetTopActors returns actors with most actions
func (c *ERPR2CContract) GetTopActors(ctx contractapi.TransactionContextInterface, limitStr string) (string, error) {
	query := `{"selector":{"docType":"erpRecord"},"fields":["actor"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	type actorInfo struct {
		UserID string `json:"userId"`
		Name   string `json:"name"`
		Role   string `json:"role"`
		Count  int    `json:"actionCount"`
	}

	actorMap := make(map[string]*actorInfo)
	for _, r := range records {
		if a, ok := actorMap[r.Actor.UserID]; ok {
			a.Count++
		} else {
			actorMap[r.Actor.UserID] = &actorInfo{
				UserID: r.Actor.UserID, Name: r.Actor.Name,
				Role: r.Actor.Role, Count: 1,
			}
		}
	}

	var actors []*actorInfo
	for _, a := range actorMap {
		actors = append(actors, a)
	}

	for i := 0; i < len(actors); i++ {
		for j := i + 1; j < len(actors); j++ {
			if actors[j].Count > actors[i].Count {
				actors[i], actors[j] = actors[j], actors[i]
			}
		}
	}

	limit := 10
	if limitStr != "" {
		fmt.Sscanf(limitStr, "%d", &limit)
	}
	if limit > len(actors) {
		limit = len(actors)
	}

	actorsBytes, _ := json.Marshal(actors[:limit])
	return string(actorsBytes), nil
}

// GetStateDistribution returns state counts per module
func (c *ERPR2CContract) GetStateDistribution(ctx contractapi.TransactionContextInterface) (string, error) {
	query := `{"selector":{"docType":"erpRecord"},"fields":["moduleType","state"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	result := make(map[string]map[string]int)
	for _, r := range records {
		if result[r.ModuleType] == nil {
			result[r.ModuleType] = make(map[string]int)
		}
		result[r.ModuleType][r.State]++
	}

	resultBytes, _ := json.Marshal(result)
	return string(resultBytes), nil
}

// GetOrgComparison returns record counts per org per module
func (c *ERPR2CContract) GetOrgComparison(ctx contractapi.TransactionContextInterface) (string, error) {
	query := `{"selector":{"docType":"erpRecord"},"fields":["organizationId","moduleType"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	type orgModule struct {
		OrgID      string `json:"organization_id"`
		ModuleType string `json:"module_type"`
		Count      int    `json:"count"`
	}

	counts := make(map[string]int)
	for _, r := range records {
		key := r.OrganizationID + "|" + r.ModuleType
		counts[key]++
	}

	var result []orgModule
	for key, count := range counts {
		parts := strings.SplitN(key, "|", 2)
		result = append(result, orgModule{OrgID: parts[0], ModuleType: parts[1], Count: count})
	}

	resultBytes, _ := json.Marshal(result)
	return string(resultBytes), nil
}

// GetAllActors returns all distinct actors
func (c *ERPR2CContract) GetAllActors(ctx contractapi.TransactionContextInterface) (string, error) {
	query := `{"selector":{"docType":"erpRecord"},"fields":["actor"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	type actorResult struct {
		UserID      string `json:"userId"`
		Name        string `json:"name"`
		Role        string `json:"role"`
		OrgID       string `json:"orgId"`
		ActionCount int    `json:"actionCount"`
	}

	actorMap := make(map[string]*actorResult)
	for _, r := range records {
		if a, ok := actorMap[r.Actor.UserID]; ok {
			a.ActionCount++
		} else {
			actorMap[r.Actor.UserID] = &actorResult{
				UserID: r.Actor.UserID, Name: r.Actor.Name,
				Role: r.Actor.Role, OrgID: r.Actor.OrgID,
				ActionCount: 1,
			}
		}
	}

	var actors []*actorResult
	for _, a := range actorMap {
		actors = append(actors, a)
	}

	actorsBytes, _ := json.Marshal(actors)
	return string(actorsBytes), nil
}

// GetActorProfile returns all records for a specific actor
func (c *ERPR2CContract) GetActorProfile(ctx contractapi.TransactionContextInterface, userID string) (string, error) {
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord","actor.userId":"%s"},"sort":[{"timestamps.eventTime":"desc"}]}`, userID)
	return c.queryMultiple(ctx, query)
}

// GetRecordByTxID retrieves a record by transaction ID
func (c *ERPR2CContract) GetRecordByTxID(ctx contractapi.TransactionContextInterface, txID string) (string, error) {
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord","blockchainMeta.txId":"%s"},"limit":1}`, txID)
	return c.querySingle(ctx, query)
}

// GetRecordCount returns total record count
func (c *ERPR2CContract) GetRecordCount(ctx contractapi.TransactionContextInterface) (string, error) {
	query := `{"selector":{"docType":"erpRecord"},"fields":["recordId"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}
	countBytes, _ := json.Marshal(map[string]int{"count": len(records)})
	return string(countBytes), nil
}

// GetTransactionVolume returns daily transaction counts
func (c *ERPR2CContract) GetTransactionVolume(ctx contractapi.TransactionContextInterface, fromDate string) (string, error) {
	query := fmt.Sprintf(`{"selector":{"docType":"erpRecord","timestamps.eventTime":{"$gte":"%s"}},"fields":["timestamps"]}`, fromDate)
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	dayCounts := make(map[string]int)
	for _, r := range records {
		if len(r.Timestamps.EventTime) >= 10 {
			dayCounts[r.Timestamps.EventTime[:10]]++
		}
	}

	var volume []map[string]interface{}
	for day, count := range dayCounts {
		volume = append(volume, map[string]interface{}{"date": day, "count": count})
	}

	volumeBytes, _ := json.Marshal(volume)
	return string(volumeBytes), nil
}

// GetDisputeTrend returns daily dispute/anomaly counts
func (c *ERPR2CContract) GetDisputeTrend(ctx contractapi.TransactionContextInterface) (string, error) {
	query := `{"selector":{"docType":"erpRecord","state":{"$in":["Disputed","Escalated","Failed","Rejected"]}},"fields":["timestamps"]}`
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}

	dayCounts := make(map[string]int)
	for _, r := range records {
		if len(r.Timestamps.EventTime) >= 10 {
			dayCounts[r.Timestamps.EventTime[:10]]++
		}
	}

	var trend []map[string]interface{}
	for day, count := range dayCounts {
		trend = append(trend, map[string]interface{}{"date": day, "count": count})
	}

	trendBytes, _ := json.Marshal(trend)
	return string(trendBytes), nil
}

// AdvancedQuery performs a rich query with multiple filters
func (c *ERPR2CContract) AdvancedQuery(ctx contractapi.TransactionContextInterface, queryJSON string) (string, error) {
	return c.queryMultiple(ctx, queryJSON)
}

// --- Internal helpers ---

func (c *ERPR2CContract) querySingle(ctx contractapi.TransactionContextInterface, query string) (string, error) {
	iter, err := ctx.GetStub().GetQueryResult(query)
	if err != nil {
		return "", fmt.Errorf("query failed: %v", err)
	}
	defer iter.Close()

	if iter.HasNext() {
		result, err := iter.Next()
		if err != nil {
			return "", err
		}
		return string(result.Value), nil
	}
	return "", fmt.Errorf("no results found")
}

func (c *ERPR2CContract) queryMultiple(ctx contractapi.TransactionContextInterface, query string) (string, error) {
	records, err := c.queryAll(ctx, query)
	if err != nil {
		return "", err
	}
	recordsBytes, err := json.Marshal(records)
	if err != nil {
		return "", err
	}
	return string(recordsBytes), nil
}

func (c *ERPR2CContract) queryAll(ctx contractapi.TransactionContextInterface, query string) ([]ERPRecord, error) {
	iter, err := ctx.GetStub().GetQueryResult(query)
	if err != nil {
		return nil, fmt.Errorf("query failed: %v", err)
	}
	defer iter.Close()

	var records []ERPRecord
	for iter.HasNext() {
		result, err := iter.Next()
		if err != nil {
			return nil, err
		}
		var record ERPRecord
		if err := json.Unmarshal(result.Value, &record); err != nil {
			continue
		}
		records = append(records, record)
	}
	return records, nil
}
