// Working script to add ETH
const hre = require("hardhat");

async function main() {
  console.log("Starting transfer...");
  
  // Get signers
  const signers = await hre.ethers.getSigners();
  const sender = signers[0];
  console.log("Sender:", sender.address);
  
  // Send 20 ETH
  const tx = await sender.sendTransaction({
    to: "0x72950A80dd297582c0fB52215B1615F454c251Ea",
    value: hre.ethers.utils.parseEther("20.0")
  });
  
  console.log("âœ… Transaction hash:", tx.hash);
  
  // Wait for confirmation
  const receipt = await tx.wait();
  console.log("í¾‰ Transaction confirmed in block:", receipt.blockNumber);
}

main().catch(error => {
  console.error("âŒ Failed:", error.message);
});
