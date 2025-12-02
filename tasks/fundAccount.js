task("fund", "Add ETH to an account")
  .addParam("address", "The address to fund")
  .addParam("amount", "Amount in ETH")
  .setAction(async (taskArgs, hre) => {
    const { ethers } = hre;
    const [sender] = await ethers.getSigners();
    
    console.log(`Sending ${taskArgs.amount} ETH...`);
    console.log("From:", sender.address);
    console.log("To:", taskArgs.address);
    
    const tx = await sender.sendTransaction({
      to: taskArgs.address,
      value: ethers.utils.parseEther(taskArgs.amount)
    });
    
    console.log("âœ… Transaction hash:", tx.hash);
    await tx.wait();
    console.log("í¾‰ Done!");
  });
