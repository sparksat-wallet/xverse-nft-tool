# SparkCat Transfer Tool

A simple tool to manage and transfer SparkCat NFTs from multiple Xverse wallet accounts to a single address.

## Features

- Import recovery phrase and generate multiple wallet accounts (supports Xverse derivation paths)
- Automatically check eligible NFTs in each wallet account
- Display NFT images and numbers
- One-click bulk transfer of all NFTs to a target address

## Installation and Running

### Install Dependencies

```bash
yarn install
```

### Run Development Server

```bash
yarn dev
```

The browser will open https://localhost:3005

Note: Since HTTPS is used, the browser may show a certificate warning. Please choose to proceed to the site.

## Usage Steps

### 1. Import Recovery Phrase
- Enter your 12 or 24 word recovery phrase
- Enter the number of accounts you have created in Xverse (e.g., if you created 2 accounts, enter 2)
- The tool shows an example image to help you count your Xverse accounts
- Click "Load Wallets"

### 2. View NFT Balances
- The tool will automatically load NFTs from each wallet account
- Displays image and number for each NFT
- Only eligible NFTs are shown

### 3. Transfer NFTs
- Enter the target Spark address (the address to receive the NFTs)
- If you don't have a Spark wallet yet, visit https://sparksat.app to create one
- Click "Transfer All NFTs"
- Wait for the transfer to complete

## Technical Details

### Wallet Derivation Path
Xverse uses standard BIP44 derivation paths, with each account using a different account index:
- Account 1: m/84'/0'/0'/0/0
- Account 2: m/84'/0'/1'/0/0
- Account 3: m/84'/0'/2'/0/0
- And so on...

### API Endpoints
- NFT Validation: `https://sparksat.app/api/nft/validate-tokens`

### Technology Stack
- Vite - Build tool
- @buildonspark/spark-sdk - Spark wallet SDK
- Vanilla JavaScript - Simple and straightforward, no complex frameworks

## Important Notes

1. **Security**: Please ensure you use this tool in a secure environment. Do not enter your recovery phrase on public networks or untrusted devices.

2. **Recovery Phrase Protection**: Your recovery phrase is the private key to your wallet. Keep it safe and never share it with others.

3. **Transfer Confirmation**: Transferring NFTs is irreversible. Please ensure the target address is correct.

4. **Network Status**: Ensure a stable network connection to avoid interruption during transfers.

## Troubleshooting

### Common Issues

1. **Unable to Load NFTs**
   - Check network connection
   - Verify the number of accounts entered is correct
   - Verify the recovery phrase is correct

2. **Transfer Failed**
   - Check if the target address is valid
   - Ensure the wallet has sufficient gas fees
   - Check console logs for detailed error messages

3. **Certificate Error**
   - This is normal in development environment
   - Choose "Continue to site" in your browser

## Development

### Build for Production

```bash
yarn build
```

Build files will be generated in the `dist` directory.

### Project Structure

```
xverse-nft-tool/
├── index.html          # Main page
├── src/
│   ├── main.js        # Main logic
│   └── style.css      # Styles
├── vite.config.js     # Vite configuration
└── package.json       # Project configuration
```