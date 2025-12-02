// Blockchain Splitwise DApp - Self Contained
class BlockchainSplitwise {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.contract = null;
        this.contractAddress = null;
        this.userAddress = null;

        // Contract ABI
        this.contractABI = [
            "function addExpense(string description, uint256 totalAmount, address[] participants, uint256[] shares) public",
            "function getBalances() public view returns (tuple(address debtor, address creditor, uint256 amount)[])",
            "function getExpenses() public view returns (tuple(string description, uint256 totalAmount, address payer, address[] participants, uint256[] shares, bool settled, uint256 timestamp)[])",
            "function settleUp(address creditor) public payable",
            "function withdraw() public",
            "function getTotalOwed(address user) public view returns (uint256)",
            "function expenseCount() public view returns (uint256)",
            "function balances(address debtor, address creditor) public view returns (uint256)",
            "function withdrawableFunds(address payer) public view returns (uint256)",
            "event ExpenseAdded(uint256 indexed expenseId, address indexed payer, string description, uint256 amount)",
            "event BalanceSettled(address indexed debtor, address indexed creditor, uint256 amount)",
            "event FundsWithdrawn(address indexed payer, uint256 amount)"
        ];

        this.init();
    }

    async init() {
        console.log("🔍 Checking dependencies...");

        // Check if ethers is available
        if (typeof ethers === "undefined") {
            this.showFatalError(
                "Ethers.js library not loaded. Please make sure ethers.js file is in your project folder."
            );
            return;
        }

        // Check if MetaMask is available
        if (typeof window.ethereum === "undefined") {
            this.showFatalError(
                "MetaMask not detected. Please install MetaMask browser extension."
            );
            return;
        }

        console.log("✅ All dependencies loaded");
        console.log("🚀 Starting Blockchain Splitwise DApp...");

        this.bindEvents();
        this.setupDemoData();
        this.showStatus('Ready! Click "Connect MetaMask" to open MetaMask.', "info");
    }

    showFatalError(message) {
        const errorHTML = `
            <div style="
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                background: #ef4444;
                color: white;
                padding: 20px;
                text-align: center;
                font-family: Arial, sans-serif;
                font-size: 16px;
                z-index: 10000;
            ">
                ❌ ${message}
            </div>
        `;
        document.body.innerHTML += errorHTML;
        console.error("FATAL ERROR:", message);
    }

    bindEvents() {
        document
            .getElementById("connectWallet")
            .addEventListener("click", () => this.connectWallet());
        document
            .getElementById("resetConnection")
            .addEventListener("click", () => this.resetConnection());
        document
            .getElementById("proveOwnership")
            .addEventListener("click", () => this.proveOwnership());
        document
            .getElementById("loadContract")
            .addEventListener("click", () => this.loadContract());
        document
            .getElementById("expenseForm")
            .addEventListener("submit", (e) => this.addExpense(e));
        document
            .getElementById("refreshBalances")
            .addEventListener("click", () => this.loadBalances());
        document
            .getElementById("refreshExpenses")
            .addEventListener("click", () => this.loadExpenses());
        document
            .getElementById("refreshActivity")
            .addEventListener("click", () => this.loadActivityLog());
    }

    setupDemoData() {
        document.getElementById("participants").value =
            "0xdD2FD4581271e230360230F9337D5c0430Bf44C0, 0xbDA5747bFD65F08deb54cb465eB87D40e51B197E";
        document.getElementById("shares").value = "1, 1";
        document.getElementById("description").value = "Team Dinner";
        document.getElementById("amount").value = "2";
    }

    async connectWallet() {
        try {
            console.log("🔄 FORCING MetaMask popup...");

            const connectBtn = document.getElementById("connectWallet");
            connectBtn.disabled = true;
            connectBtn.textContent = "Opening MetaMask...";

            this.showStatus(
                "🔄 Opening MetaMask... Please select your account in the popup.",
                "info"
            );

            const accounts = await window.ethereum.request({
                method: "eth_requestAccounts"
            });

            console.log("✅ MetaMask responded with accounts:", accounts);

            if (accounts.length === 0) {
                throw new Error("No account selected in MetaMask");
            }

            this.userAddress = accounts[0];

            // use "any" to avoid network mismatch warnings
            this.provider = new ethers.providers.Web3Provider(
                window.ethereum,
                "any"
            );
            this.signer = this.provider.getSigner();

            const verifiedAddress = await this.signer.getAddress();
            console.log("✅ Verified connected address:", verifiedAddress);

            this.updateWalletUI(this.userAddress);
            this.showStatus(
                "✅ Successfully connected! Account: " +
                this.userAddress.substring(0, 8) +
                "...",
                "success"
            );

            console.log("🎉 MetaMask connection COMPLETE!");
        } catch (error) {
            console.error("❌ MetaMask connection failed:", error);

            const connectBtn = document.getElementById("connectWallet");
            connectBtn.disabled = false;
            connectBtn.textContent = "Connect MetaMask";

            if (error.code === 4001) {
                this.showStatus(
                    '❌ Connection rejected! You clicked "Cancel" in MetaMask.',
                    "error"
                );
            } else {
                this.showStatus("❌ Connection failed: " + error.message, "error");
            }
        }
    }

    resetConnection() {
        console.log("🔄 Resetting connection...");

        this.userAddress = null;
        this.contract = null;
        this.provider = null;
        this.signer = null;

        document.getElementById("walletInfo").classList.add("hidden");
        document.getElementById("connectWallet").classList.remove("hidden");
        document.getElementById("proveOwnership").classList.add("hidden");
        document.getElementById("connectWallet").disabled = false;
        document.getElementById("connectWallet").textContent = "Connect MetaMask";
        document.getElementById("contractStatus").innerHTML = "";

        document.getElementById("balancesContainer").innerHTML =
            '<div class="loading">Please connect wallet and load contract</div>';
        document.getElementById("expensesContainer").innerHTML =
            '<div class="loading">Please load contract first</div>';
        document.getElementById("activityContainer").innerHTML =
            '<div class="loading">Please load contract first</div>';

        this.showStatus(
            '🔃 Connection reset! Click "Connect MetaMask" to open MetaMask again.',
            "info"
        );
    }

    updateWalletUI(address) {
        document.getElementById(
            "walletAddress"
        ).textContent = `Connected: ${address.substring(0, 6)}...${address.substring(
            38
        )}`;

        if (this.provider) {
            this.provider.getNetwork().then((network) => {
                document.getElementById(
                    "networkInfo"
                ).textContent = `Network: ${network.name} (Chain ID: ${network.chainId})`;
            });
        }

        document.getElementById("walletInfo").classList.remove("hidden");
        document.getElementById("proveOwnership").classList.remove("hidden");
        document.getElementById("connectWallet").classList.add("hidden");
    }

    async proveOwnership() {
        if (!this.signer) {
            this.showStatus("Please connect wallet first", "error");
            return;
        }

        try {
            const message = `Blockchain Splitwise Proof - ${Date.now()}`;
            this.showStatus("Signing message to prove ownership...", "info");

            const signature = await this.signer.signMessage(message);

            alert(`🔐 PROOF OF METAMASK OWNERSHIP:

✅ Connected Account: ${this.userAddress}
✅ Signature: ${signature.substring(0, 20)}...
✅ Timestamp: ${new Date().toLocaleString()}

This cryptographic signature PROVES you control this MetaMask account!`);

            this.showStatus(
                "✅ Ownership proven with digital signature!",
                "success"
            );
        } catch (error) {
            this.showStatus("❌ Failed to prove ownership", "error");
        }
    }

    async loadContract() {
        const address = document.getElementById("contractAddress").value.trim();

        if (!address) {
            this.showStatus("Please enter a contract address", "error");
            return;
        }

        if (!this.signer) {
            this.showStatus("Please connect your wallet first", "error");
            return;
        }

        try {
            this.showStatus("Loading smart contract...", "info");

            this.contract = new ethers.Contract(
                address,
                this.contractABI,
                this.signer
            );
            this.contractAddress = address;

            let expenseCount = 0;
            try {
                expenseCount = await this.contract.expenseCount();
            } catch (e) {
                console.log("Contract call failed:", e.message);
            }

            document.getElementById("contractStatus").innerHTML = `
                <div class="status-box status-success">
                    ✅ Contract loaded successfully!<br>
                    📊 Expense Count: ${expenseCount.toString()}<br>
                    👤 Connected as: ${this.userAddress.substring(0, 8)}...
                </div>
            `;

            this.showStatus("✅ Smart contract loaded!", "success");

            await this.loadBalances();
            await this.loadExpenses();
            await this.loadActivityLog();
            this.setupEventListeners();
        } catch (error) {
            console.error(error);
            document.getElementById("contractStatus").innerHTML = `
                <div class="status-box status-error">
                    ❌ Error loading contract: ${error.message}
                </div>
            `;
            this.showStatus("❌ Error loading contract", "error");
        }
    }

    async addExpense(event) {
        event.preventDefault();

        if (!this.contract) {
            this.showStatus("Please load contract first", "error");
            return;
        }

        try {
            const description =
                document.getElementById("description").value.trim();
            const amount = document.getElementById("amount").value.trim();
            const participants = document
                .getElementById("participants")
                .value.split(",")
                .map((addr) => addr.trim())
                .filter((a) => a.length > 0);
            const shares = document
                .getElementById("shares")
                .value.split(",")
                .map((share) => share.trim())
                .filter((s) => s.length > 0);

            if (
                !description ||
                !amount ||
                participants.length === 0 ||
                shares.length === 0
            ) {
                this.showStatus("Please fill all fields", "error");
                return;
            }

            if (participants.length !== shares.length) {
                this.showStatus(
                    "Participants and shares count must match",
                    "error"
                );
                return;
            }

            const amountWei = ethers.utils.parseEther(amount);
            const sharesWei = shares.map((share) =>
                ethers.utils.parseEther(share)
            );

            const button = event.target.querySelector("button");
            button.disabled = true;
            button.textContent = "Adding to Blockchain...";

            this.showStatus("Adding expense to blockchain...", "info");

            const tx = await this.contract.addExpense(
                description,
                amountWei,
                participants,
                sharesWei
            );
            this.showStatus(
                "Transaction sent! Waiting for confirmation...",
                "info"
            );

            await tx.wait();
            this.showStatus("✅ Expense added successfully!", "success");

            document.getElementById("expenseForm").reset();
            this.setupDemoData();

            await this.loadBalances();
            await this.loadExpenses();
        } catch (error) {
            console.error("addExpense error:", error);
            this.showStatus("❌ Error adding expense: " + error.message, "error");
        } finally {
            const button = document.querySelector("#expenseForm button");
            button.disabled = false;
            button.textContent = "Add Expense to Blockchain";
        }
    }

    async loadBalances() {
        if (!this.contract || !this.userAddress) return;

        try {
            document.getElementById("balancesContainer").innerHTML =
                '<div class="loading">Loading balances...</div>';

            const balances = await this.contract.getBalances();
            const container = document.getElementById("balancesContainer");

            if (!balances || balances.length === 0) {
                container.innerHTML =
                    '<div class="balance-item">🎉 All settled up! No balances owed.</div>';
                return;
            }

            let html = "";
            let userBalances = [];

            for (let i = 0; i < balances.length; i++) {
                const balance = balances[i];
                const debtor = balance.debtor ?? balance[0];
                const creditor = balance.creditor ?? balance[1];
                const amountBN = balance.amount ?? balance[2];

                if (
                    debtor.toLowerCase() === this.userAddress.toLowerCase() &&
                    !amountBN.isZero()
                ) {
                    userBalances.push({
                        debtor,
                        creditor,
                        amount: amountBN
                    });
                }
            }

            if (userBalances.length === 0) {
                container.innerHTML =
                    '<div class="balance-item">🎉 All settled up! No balances owed.</div>';
                return;
            }

            userBalances.forEach((balance) => {
                const amount = ethers.utils.formatEther(balance.amount);
                html += `
                    <div class="balance-item">
                        <div class="balance-header">
                            <strong>You owe:</strong>
                            <span class="balance-amount">${amount} ETH</span>
                        </div>
                        <div class="balance-details">
                            <span>To: ${balance.creditor.substring(0, 8)}...</span>
                            <button class="btn btn-outline settle-btn" onclick="app.settleBalance('${balance.creditor}', '${balance.amount.toString()}')">
                                Settle
                            </button>
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (error) {
            console.error("loadBalances error:", error);
            document.getElementById("balancesContainer").innerHTML =
                '<div class="balance-item">Error loading balances</div>';
        }
    }

    async loadExpenses() {
        if (!this.contract) return;

        try {
            document.getElementById("expensesContainer").innerHTML =
                '<div class="loading">Loading expenses...</div>';

            const expenses = await this.contract.getExpenses();
            const container = document.getElementById("expensesContainer");

            if (!expenses || expenses.length === 0) {
                container.innerHTML =
                    '<div class="expense-item">No expenses yet. Add your first expense above!</div>';
                return;
            }

            let html = "";

            expenses.forEach((expense) => {
                // support both tuple indexes [0]..[6] and named props
                const description = expense.description ?? expense[0];
                const totalAmountBN = expense.totalAmount ?? expense[1];
                const payer = expense.payer ?? expense[2];
                const timestampRaw = expense.timestamp ?? expense[6];

                const formattedAmount =
                    ethers.utils.formatEther(totalAmountBN);

                // timestamp can be BigNumber or number
                let ts;
                try {
                    if (timestampRaw && timestampRaw.toNumber) {
                        ts = timestampRaw.toNumber();
                    } else {
                        ts = Number(timestampRaw);
                    }
                    if (!Number.isFinite(ts)) {
                        ts = Math.floor(Date.now() / 1000);
                    }
                } catch (e) {
                    console.error("Timestamp parse error:", e);
                    ts = Math.floor(Date.now() / 1000);
                }

                const date = new Date(ts * 1000).toLocaleDateString();

                html += `
                    <div class="expense-item">
                        <div class="expense-header">
                            <div class="expense-description">${description}</div>
                            <div class="expense-amount">${formattedAmount} ETH</div>
                        </div>
                        <div class="expense-details">
                            <div>Paid by: ${payer.substring(0, 8)}...</div>
                            <div>Date: ${date}</div>
                        </div>
                    </div>
                `;
            });

            container.innerHTML = html;
        } catch (error) {
            console.error("loadExpenses error:", error);
            document.getElementById("expensesContainer").innerHTML =
                '<div class="expense-item">Error loading expenses</div>';
        }
    }

    async settleBalance(creditor, amountStr) {
        if (!this.contract || !this.signer) return;

        try {
            const amountBN = ethers.BigNumber.from(amountStr);
            const debtor = this.userAddress;

            console.log("🔍 Settlement Debug Info:");
            console.log("   Debtor:", debtor);
            console.log("   Creditor:", creditor);
            console.log("   Amount (Wei):", amountBN.toString());
            console.log("   Amount (ETH):", ethers.utils.formatEther(amountBN));

            let recordedBalance;
            try {
                recordedBalance = await this.contract.balances(debtor, creditor);
                console.log("   Recorded Balance:", ethers.utils.formatEther(recordedBalance));
            } catch (e) {
                console.warn("   Could not fetch recorded balance:", e.message);
            }

            if (recordedBalance && recordedBalance.lt(amountBN)) {
                this.showStatus("❌ You are trying to settle more than your recorded balance.", "error");
                return;
            }

            try {
                console.log("   🧪 Simulating transaction...");
                await this.contract.callStatic.settleUp(creditor, { value: amountBN });
                console.log("   ✅ Simulation passed!");
            } catch (simErr) {
                console.error("   ❌ Simulation failed:", simErr.message);
                this.showStatus("❌ Simulation failed: " + simErr.message, "error");
                return;
            }

            this.showStatus("Sending settlement transaction...", "info");
            console.log("   📤 Sending transaction...");
            const tx = await this.contract.settleUp(creditor, { value: amountBN });
            console.log("   📋 Tx Hash:", tx.hash);

            this.showStatus("⏳ Waiting for confirmation...", "info");
            const receipt = await tx.wait();
            console.log("   ✅ Transaction confirmed! Block:", receipt.blockNumber);
            console.log("   💰 " + ethers.utils.formatEther(amountBN) + " ETH transferred to creditor");

            this.showStatus("✅ Balance settled! ETH transferred to creditor.", "success");
            await this.loadBalances();
        } catch (error) {
            console.error("settleBalance error:", error);
            const reason = error?.data?.message || error?.error?.message || error?.message || JSON.stringify(error);
            this.showStatus("❌ Error settling balance: " + reason, "error");
        }
    }

    showStatus(message, type) {
        const element = document.getElementById("statusMessage");
        element.textContent = message;
        element.className = `status-message status-${type}`;
        element.classList.remove("hidden");

        setTimeout(() => {
            element.classList.add("hidden");
        }, type === "error" ? 8000 : 5000);
    }

    async withdrawSettledFunds() {
        if (!this.contract || !this.signer) return;

        try {
            this.showStatus("Withdrawing settled funds...", "info");
            console.log("📤 Initiating withdrawal...");

            const tx = await this.contract.withdraw();
            console.log("📋 Tx Hash:", tx.hash);

            this.showStatus("⏳ Waiting for confirmation...", "info");
            const receipt = await tx.wait();
            console.log("✅ Withdrawal confirmed! Block:", receipt.blockNumber);

            this.showStatus("✅ Funds withdrawn successfully!", "success");
            await this.loadBalances();
            // Activity log will update via event listener
        } catch (error) {
            console.error("withdraw error:", error);
            const reason = error?.data?.message || error?.error?.message || error?.message || JSON.stringify(error);
            this.showStatus("❌ Error withdrawing funds: " + reason, "error");
        }
    }

    async loadActivityLog() {
        if (!this.contract) return;

        try {
            document.getElementById("activityContainer").innerHTML =
                '<div class="loading">Loading activity...</div>';

            const filterSettled = this.contract.filters.BalanceSettled();
            const filterWithdrawn = this.contract.filters.FundsWithdrawn();
            const filterExpense = this.contract.filters.ExpenseAdded();

            const [settledEvents, withdrawnEvents, expenseEvents] = await Promise.all([
                this.contract.queryFilter(filterSettled),
                this.contract.queryFilter(filterWithdrawn),
                this.contract.queryFilter(filterExpense)
            ]);

            const allEvents = [
                ...settledEvents.map(e => ({ ...e, type: 'settled', timestamp: null })),
                ...withdrawnEvents.map(e => ({ ...e, type: 'withdrawn', timestamp: null })),
                ...expenseEvents.map(e => ({ ...e, type: 'expense', timestamp: null }))
            ].sort((a, b) => b.blockNumber - a.blockNumber);

            const container = document.getElementById("activityContainer");

            if (allEvents.length === 0) {
                container.innerHTML = '<div class="expense-item">No recent activity.</div>';
                return;
            }

            let html = "";

            // Limit to last 10 events
            const recentEvents = allEvents.slice(0, 10);

            for (const event of recentEvents) {
                let icon = "❓";
                let title = "Unknown Event";
                let details = "";
                let amount = "0";

                if (event.type === 'settled') {
                    icon = "🤝";
                    title = "Balance Settled";
                    amount = ethers.utils.formatEther(event.args.amount);
                    details = `From: ${event.args.debtor.substring(0, 6)}... To: ${event.args.creditor.substring(0, 6)}...`;
                } else if (event.type === 'withdrawn') {
                    icon = "💸";
                    title = "Funds Withdrawn";
                    amount = ethers.utils.formatEther(event.args.amount);
                    details = `By: ${event.args.payer.substring(0, 6)}...`;
                } else if (event.type === 'expense') {
                    icon = "🧾";
                    title = "New Expense";
                    amount = ethers.utils.formatEther(event.args.amount);
                    details = `${event.args.description}`;
                }

                html += `
                    <div class="expense-item" style="border-left: 4px solid #6366f1;">
                        <div class="expense-header">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <span style="font-size: 1.2em;">${icon}</span>
                                <strong>${title}</strong>
                            </div>
                            <div class="expense-amount">${amount} ETH</div>
                        </div>
                        <div class="expense-details">
                            <div>${details}</div>
                            <div>Block: ${event.blockNumber}</div>
                        </div>
                    </div>
                `;
            }

            container.innerHTML = html;

        } catch (error) {
            console.error("loadActivityLog error:", error);
            document.getElementById("activityContainer").innerHTML =
                '<div class="expense-item">Error loading activity</div>';
        }
    }

    setupEventListeners() {
        if (!this.contract) return;

        // Remove existing listeners to avoid duplicates if called multiple times
        this.contract.removeAllListeners();

        this.contract.on("BalanceSettled", (debtor, creditor, amount, event) => {
            console.log("Event: BalanceSettled");
            this.showStatus(`🔔 New Settlement: ${ethers.utils.formatEther(amount)} ETH`, "info");
            this.loadActivityLog();
            this.loadBalances();
        });

        this.contract.on("FundsWithdrawn", (payer, amount, event) => {
            console.log("Event: FundsWithdrawn");
            this.showStatus(`🔔 Funds Withdrawn: ${ethers.utils.formatEther(amount)} ETH`, "success");
            this.loadActivityLog();
            this.loadBalances();
        });

        this.contract.on("ExpenseAdded", (id, payer, desc, amount, event) => {
            console.log("Event: ExpenseAdded");
            this.showStatus(`🔔 New Expense: ${desc}`, "info");
            this.loadActivityLog();
            this.loadBalances();
            this.loadExpenses();
        });
    }
}

// Initialize app
console.log("🎯 Starting Blockchain Splitwise DApp...");
window.app = new BlockchainSplitwise();
