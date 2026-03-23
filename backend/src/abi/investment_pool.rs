use ethers::prelude::abigen;

// Generate type-safe bindings for Investment Pool contract
abigen!(
    InvestmentPoolContract,
    "src/abi/InvestmentPool.json",
    event_derives(serde::Serialize, serde::Deserialize)
);
