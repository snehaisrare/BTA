// scripts/deploy_sepolia.js
// Deployment script for Hardhat networks (Sepolia, localhost, etc.)
// Uses Hardhat Runtime Environment (hre) to automatically use the network specified via --network flag

const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting deployment...");
  console.log("📡 Network:", hre.network.name);

  // Get the deployer account from the network configuration
  const [deployer] = await hre.ethers.getSigners();
  console.log("📌 Deployer address:", deployer.address);

  // Get deployer balance
  const balance = await deployer.getBalance();
  console.log("💰 Deployer balance:", hre.ethers.utils.formatEther(balance), "ETH");

  // Get the contract factory
  const Splitwise = await hre.ethers.getContractFactory("Splitwise");

  // Deploy the contract
  console.log("⏳ Deploying Splitwise...");
  const splitwise = await Splitwise.deploy();
  await splitwise.deployed();

  console.log("✅ Splitwise deployed at:", splitwise.address);
  console.log("\n📋 Deployment Summary:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Contract Address:", splitwise.address);
  console.log("Network:", hre.network.name);
  console.log("Deployer:", deployer.address);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  if (hre.network.name === "sepolia") {
    console.log("\n🔍 View on Etherscan:");
    console.log(`https://sepolia.etherscan.io/address/${splitwise.address}`);
    console.log("\n💡 To verify the contract, run:");
    console.log(`npx hardhat verify --network sepolia ${splitwise.address}`);
  }
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
