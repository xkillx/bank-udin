use ethers::prelude::abigen;

// Generate type-safe bindings for Bank Contract
abigen!(
    BankContractContract,
    "src/abi/BankContract.json",
    event_derives(serde::Serialize, serde::Deserialize)
);
