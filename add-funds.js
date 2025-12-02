module.exports = async function main() {
  console.log('Starting...');
  const { ethers } = require('hardhat');
  const signers = await ethers.getSigners();
  const sender = signers[0];
  console.log('Sender:', sender.address);
  const tx = await sender.sendTransaction({
    to: '0x72950A80dd297582c0fB52215B1615F454c251Ea',
    value: ethers.utils.parseEther('20.0')
  });
  console.log('Transaction hash:', tx.hash);
  const receipt = await tx.wait();
  console.log('Confirmed in block:', receipt.blockNumber);
  console.log('20 ETH added!');
}; if (require.main === module) { module.exports().catch(console.error); }
