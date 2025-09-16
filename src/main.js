import {SparkWallet} from '@buildonspark/spark-sdk';

let wallets = [];
let nftData = new Map(); // Store NFT data for each wallet

// Initialize wallets from mnemonic
document.getElementById('loadWallets').addEventListener('click', async () => {
  const mnemonic = document.getElementById('mnemonic').value.trim();
  const accountCount = parseInt(document.getElementById('accountCount').value) || 1;

  if (!mnemonic) {
    alert('Please enter your recovery phrase');
    return;
  }

  if (accountCount < 1 || accountCount > 20) {
    alert('Number of accounts should be between 1 and 20');
    return;
  }

  try {
    // Clear previous wallets
    wallets = [];
    nftData.clear();

    // Hide Step 1 section
    document.querySelector('.section').style.display = 'none';

    // Show loading
    document.getElementById('nftSection').style.display = 'block';
    document.getElementById('loadingMessage').style.display = 'block';
    document.getElementById('loadingMessage').innerHTML = 'Initializing wallets...<div id="initProgress"></div>';
    document.getElementById('walletsList').innerHTML = '';

    const initProgressDiv = document.getElementById('initProgress');

    // Initialize wallets for each account
    for (let i = 0; i < accountCount; i++) {
      initProgressDiv.innerHTML = `<p>Initializing wallet ${i + 1} of ${accountCount}...</p>`;

      const { wallet } = await SparkWallet.initialize({
        mnemonicOrSeed: mnemonic,
        accountNumber: i,
        options: {
          network: 'MAINNET'
        }
      });

      wallets.push(wallet);

      // Display the wallet address immediately
      const address = await wallet.getSparkAddress();
      const walletPreview = document.createElement('div');
      walletPreview.className = 'wallet-init-preview';
      walletPreview.innerHTML = `
        <span class="wallet-label">Wallet ${i + 1} (Account ${i + 1}):</span>
        <span class="wallet-address-preview">${address}</span>
      `;
      initProgressDiv.appendChild(walletPreview);
    }

    // Update loading message
    document.getElementById('loadingMessage').innerHTML = 'Loading NFT data...';

    // Load NFT balances
    await loadNFTBalances();

  } catch (error) {
    console.error('Error initializing wallets:', error);
    alert('Failed to initialize wallets: ' + error.message);
  }
});

// Load NFT balances for all wallets
async function loadNFTBalances() {
  const walletsContainer = document.getElementById('walletsList');
  walletsContainer.innerHTML = '';

  let hasAnyNFTs = false;

  for (let i = 0; i < wallets.length; i++) {
    const wallet = wallets[i];
    const walletDiv = document.createElement('div');
    walletDiv.className = 'wallet-card';

    try {
      // Get wallet address
      const address = await wallet.getSparkAddress();

      walletDiv.innerHTML = `
        <h3>Wallet ${i + 1} (Account ${i + 1})</h3>
        <p class="address" title="${address}">${address}</p>
        <div class="nft-grid" id="wallet-${i}-nfts">
          <p class="loading-text">Loading NFTs...</p>
        </div>
      `;

      walletsContainer.appendChild(walletDiv);

      // First, get token balances from wallet to find potential NFTs
      const balanceInfo = await wallet.getBalance();
      const tokenBalances = balanceInfo?.tokenBalances || new Map();
      const tokenIds = [];

      // Collect all token IDs that might be NFTs
      for (const [tokenId, tokenData] of tokenBalances) {
        // Check if token has balance > 0 (NFTs should have balance = 1)
        const balance = tokenData.balance || 0n;
        if (balance > 0n) {
          tokenIds.push(tokenId);
        }
      }

      const nftContainer = document.getElementById(`wallet-${i}-nfts`);

      if (tokenIds.length > 0) {
        // Validate which tokens are actually NFTs
        const response = await fetch('https://cat.sparksat.app/api/nft/validate-tokens', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tokenIds: tokenIds
          })
        });

        const data = await response.json();

        if (data.success && data.validNFTs && data.validNFTs.length > 0) {
          hasAnyNFTs = true;
          nftData.set(address, data.validNFTs);

          nftContainer.innerHTML = '';
          data.validNFTs.forEach(nft => {
            const nftElement = document.createElement('div');
            nftElement.className = 'nft-item';
            nftElement.innerHTML = `
              <img src="${nft.imageUrl}" alt="${nft.tokenName}">
              <p>${nft.tokenName}</p>
              <p class="collection-name">${nft.collectionName}</p>
              <p class="token-id" style="display: none;">${nft.tokenIdentifier}</p>
            `;
            nftContainer.appendChild(nftElement);
          });
        } else {
          nftContainer.innerHTML = '<p class="no-nfts">No NFTs found</p>';
        }
      } else {
        nftContainer.innerHTML = '<p class="no-nfts">No tokens found</p>';
      }

    } catch (error) {
      console.error(`Error loading NFTs for wallet ${i}:`, error);
      const nftContainer = document.getElementById(`wallet-${i}-nfts`);
      if (nftContainer) {
        nftContainer.innerHTML = '<p class="error">Failed to load</p>';
      }
    }
  }

  document.getElementById('loadingMessage').style.display = 'none';

  // Show transfer section if there are NFTs
  if (hasAnyNFTs) {
    document.getElementById('transferSection').style.display = 'block';
  } else {
    alert('No eligible NFTs found in any wallet');
  }
}

// Transfer all NFTs to target address
document.getElementById('transferAll').addEventListener('click', async () => {
  const targetAddress = document.getElementById('targetAddress').value.trim();

  if (!targetAddress) {
    alert('Please enter target address');
    return;
  }

  if (!confirm('Are you sure you want to transfer all NFTs to the target address? This action cannot be undone.')) {
    return;
  }

  const progressDiv = document.getElementById('transferProgress');
  const progressFill = document.getElementById('progressFill');
  const statusDiv = document.getElementById('transferStatus');
  const resultsDiv = document.getElementById('transferResults');

  progressDiv.style.display = 'block';
  document.getElementById('resultsSection').style.display = 'block';
  resultsDiv.innerHTML = '';

  let totalNFTs = 0;
  let transferredNFTs = 0;
  let results = [];

  // Count total NFTs
  nftData.forEach(tokens => {
    totalNFTs += tokens.length;
  });

  // Process each wallet
  for (let i = 0; i < wallets.length; i++) {
    const wallet = wallets[i];
    const address = await wallet.getSparkAddress();
    const nfts = nftData.get(address);

    if (!nfts || nfts.length === 0) {
      continue;
    }

    statusDiv.textContent = `Processing wallet ${i + 1}...`;

    // Transfer each NFT
    for (const nft of nfts) {
      try {
        statusDiv.textContent = `Transferring ${nft.tokenName} from wallet ${i + 1}...`;

        // Get token balance first
        const balanceInfo = await wallet.getBalance();
        const tokenBalances = balanceInfo?.tokenBalances || new Map();

        // Find the specific token
        const tokenIdentifier = nft.tokenIdentifier;
        const tokenData = tokenBalances.get(tokenIdentifier);
        const tokenBalance = tokenData?.balance || 0n;

        if (tokenBalance > 0n) {
          // Perform the transfer
          const txId = await wallet.transferTokens({
            tokenIdentifier: tokenIdentifier,
            tokenAmount: tokenBalance,
            receiverSparkAddress: targetAddress
          });

          transferredNFTs++;
          results.push({
            success: true,
            wallet: i,
            nft: nft.tokenName,
            txId: txId,
            message: `Successfully transferred ${nft.tokenName}`
          });

          // Update progress
          const progress = (transferredNFTs / totalNFTs) * 100;
          progressFill.style.width = progress + '%';

          // Add result to display
          const resultItem = document.createElement('div');
          resultItem.className = 'result-item success';
          resultItem.innerHTML = `
            <span>✅ Wallet ${i + 1} - ${nft.tokenName}</span>
            <span class="tx-id">Transaction ID: ${txId}</span>
          `;
          resultsDiv.appendChild(resultItem);
        } else {
          throw new Error('Insufficient NFT balance');
        }

      } catch (error) {
        console.error(`Error transferring ${nft.tokenName} from wallet ${i}:`, error);

        results.push({
          success: false,
          wallet: i,
          nft: nft.tokenName,
          error: error.message,
          message: `Failed to transfer ${nft.tokenName}: ${error.message}`
        });

        // Add error result to display
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item error';
        resultItem.innerHTML = `
          <span>❌ Wallet ${i + 1} - ${nft.tokenName}</span>
          <span class="error-msg">Error: ${error.message}</span>
        `;
        resultsDiv.appendChild(resultItem);
      }

      // Add delay between transfers to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  // Complete
  progressFill.style.width = '100%';
  statusDiv.textContent = `Transfer complete! Success: ${results.filter(r => r.success).length} / ${totalNFTs}`;

  // Show summary
  const summary = document.createElement('div');
  summary.className = 'summary';
  summary.innerHTML = `
    <h3>Transfer Summary</h3>
    <p>Total NFTs: ${totalNFTs}</p>
    <p>Successfully transferred: ${results.filter(r => r.success).length}</p>
    <p>Failed: ${results.filter(r => !r.success).length}</p>
  `;
  resultsDiv.insertBefore(summary, resultsDiv.firstChild);
});

// Helper function to format addresses
function formatAddress(address) {
  if (!address) return '';
  return address.slice(0, 8) + '...' + address.slice(-8);
}

// Add error handling for page load
window.addEventListener('DOMContentLoaded', () => {
  console.log('SparkCat Transfer Tool loaded');
});