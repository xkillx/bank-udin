use ethers::prelude::abigen;

// Generate type-safe bindings for UDIN Token contract
abigen!(
    UDINTokenContract,
    "src/abi/UDINToken.json",
    event_derives(serde::Serialize, serde::Deserialize)
);
