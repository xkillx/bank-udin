// ABI bindings for Bank Udin smart contracts
// Generated using ethers-rs abigen! macro

pub mod udin_token;
pub mod bank_contract;
pub mod investment_pool;

// Re-export event types for convenience
pub use udin_token::UDINTokenContractEvents;
pub use bank_contract::BankContractContractEvents;
pub use investment_pool::InvestmentPoolContractEvents;
