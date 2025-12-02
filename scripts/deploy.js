// scripts/deploy.js
// Deployment using plain ethers v5 and the compiled artifact.
// Does NOT rely on Hardhat's ethers plugin.

const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting deployment...");

  // 1) Connect to your local Hardhat node
  const provider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545");

  // 2) Use Hardhat Account #0 (same one we used earlier)
  const deployerPrivateKey =
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

  const wallet = new ethers.Wallet(deployerPrivateKey, provider);
  console.log("📌 Deployer address:", wallet.address);

  // 3) Load the compiled artifact for Splitwise
  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "Splitwise.sol",
    "Splitwise.json"
  );

  const artifactJson = fs.readFileSync(artifactPath, "utf8");
  const artifact = JSON.parse(artifactJson);

  // 4) Create ContractFactory
  const factory = new ethers.ContractFactory(
    artifact.abi,
    artifact.bytecode,
    wallet
  );

  // 5) Deploy contract
  console.log("⏳ Deploying Splitwise...");
  const splitwise = await factory.deploy();
  await splitwise.deployed();

  console.log("✅ Splitwise deployed at:", splitwise.address);

  // 6) 🎯 ADD MONEY TO YOUR PERSONAL ACCOUNT
  console.log("\n💰 Adding 50 ETH to your personal account...");
  
  const personalAccount = "0x3aB623b1c37FA332acC76596934e3d2D82ef6a4b";
  
  // Check balance before
  const balanceBefore = await provider.getBalance(personalAccount);
  console.log("Balance before:", ethers.utils.formatEther(balanceBefore), "ETH");
  
  // Send 50 ETH
  const tx = await wallet.sendTransaction({
    to: personalAccount,
    value: ethers.utils.parseEther("50.0")
  });
  
  console.log("📤 Transaction sent! Hash:", tx.hash);
  
  // Wait for confirmation
  await tx.wait();
  
  // Check balance after
  const balanceAfter = await provider.getBalance(personalAccount);
  console.log("✅ Balance after:", ethers.utils.formatEther(balanceAfter), "ETH");
  console.log("🎉 50 ETH added to:", personalAccount);
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});