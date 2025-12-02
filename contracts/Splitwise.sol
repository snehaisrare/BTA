    // SPDX-License-Identifier: MIT
    pragma solidity ^0.8.19;

    contract Splitwise {
        struct Expense {
            string description;
            uint256 totalAmount;
            address payer;
            address[] participants;
            uint256[] shares;
            bool settled;
            uint256 timestamp;
        }
        
        struct Balance {
            address debtor;
            address creditor;
            uint256 amount;
        }
        
        mapping(address => mapping(address => uint256)) public balances;
        mapping(address => uint256) public payerBalances;
        Expense[] public expenses;
        
        event ExpenseAdded(uint256 indexed expenseId, address indexed payer, string description, uint256 amount);
        event BalanceSettled(address indexed debtor, address indexed creditor, uint256 amount);
        event FundsWithdrawn(address indexed payer, uint256 amount);
        
        function addExpense(
            string memory _description,
            uint256 _totalAmount,
            address[] memory _participants,
            uint256[] memory _shares
        ) public payable {
            require(_participants.length == _shares.length, "Participants and shares length mismatch");
            require(_participants.length > 0, "No participants specified");
            require(msg.value == _totalAmount, "Must send exact amount of ETH");
            
            uint256 totalShares = 0;
            for (uint i = 0; i < _shares.length; i++) {
                totalShares += _shares[i];
            }
            require(totalShares == _totalAmount, "Total shares must equal total amount");
            
            // Create and store expense
            Expense storage newExpense = expenses.push();
            newExpense.description = _description;
            newExpense.totalAmount = _totalAmount;
            newExpense.payer = msg.sender;
            newExpense.participants = _participants;
            newExpense.shares = _shares;
            newExpense.settled = false;
            newExpense.timestamp = block.timestamp;
            
            uint256 expenseId = expenses.length - 1;
            
            // Update balances - participants OWE the payer
            for (uint i = 0; i < _participants.length; i++) {
                if (_participants[i] != msg.sender) {
                    balances[_participants[i]][msg.sender] += _shares[i];
                }
            }
            
            // Track total owed to payer
            payerBalances[msg.sender] += _totalAmount;
            
            emit ExpenseAdded(expenseId, msg.sender, _description, _totalAmount);
        }
        
        function getBalances() public view returns (Balance[] memory) {
            uint256 balanceCount = 0;
            
            // Count non-zero balances
            for (uint i = 0; i < expenses.length; i++) {
                Expense storage exp = expenses[i];
                for (uint j = 0; j < exp.participants.length; j++) {
                    if (exp.participants[j] != exp.payer && balances[exp.participants[j]][exp.payer] > 0) {
                        balanceCount++;
                        break;
                    }
                }
            }
            
            Balance[] memory result = new Balance[](balanceCount);
            uint256 index = 0;
            
            for (uint i = 0; i < expenses.length; i++) {
                Expense storage exp = expenses[i];
                for (uint j = 0; j < exp.participants.length; j++) {
                    if (exp.participants[j] != exp.payer && balances[exp.participants[j]][exp.payer] > 0) {
                        result[index] = Balance({
                            debtor: exp.participants[j],
                            creditor: exp.payer,
                            amount: balances[exp.participants[j]][exp.payer]
                        });
                        index++;
                        break;
                    }
                }
            }
            
            return result;
        }
        
        function getExpenses() public view returns (Expense[] memory) {
            return expenses;
        }
        
        function settleUp(address _creditor) public {
            uint256 amount = balances[msg.sender][_creditor];
            require(amount > 0, "No balance to settle");
            require(address(this).balance >= amount, "Contract has insufficient balance");
            
            balances[msg.sender][_creditor] = 0;
            payerBalances[_creditor] -= amount;
            
            (bool ok, ) = payable(_creditor).call{value: amount}("");
            require(ok, "ETH transfer failed");
            
            emit BalanceSettled(msg.sender, _creditor, amount);
        }
        
        function withdraw() public {
            uint256 amount = payerBalances[msg.sender];
            require(amount > 0, "No balance to withdraw");
            require(address(this).balance >= amount, "Contract has insufficient balance");
            
            payerBalances[msg.sender] = 0;
            
            (bool ok, ) = payable(msg.sender).call{value: amount}("");
            require(ok, "Withdrawal failed");
            
            emit FundsWithdrawn(msg.sender, amount);
        }
        
        function getTotalOwed(address _user) public view returns (uint256) {
            return payerBalances[_user];
        }
        
        function expenseCount() public view returns (uint256) {
            return expenses.length;
        }
        
        function getExpense(uint256 _expenseId) public view returns (Expense memory) {
            require(_expenseId < expenses.length, "Expense does not exist");
            return expenses[_expenseId];
        }
        
        receive() external payable {}
    }