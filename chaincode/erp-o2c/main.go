package main

import (
	"log"

	"github.com/hyperledger/fabric-contract-api-go/contractapi"
)

func main() {
	chaincode, err := contractapi.NewChaincode(&ERPO2CContract{})
	if err != nil {
		log.Panicf("Error creating erp-o2c chaincode: %v", err)
	}

	if err := chaincode.Start(); err != nil {
		log.Panicf("Error starting erp-o2c chaincode: %v", err)
	}
}
