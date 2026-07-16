
const { ethers } = require("ethers");
const { MAX_WALLETS, DERIVATION_PATH_BASE } = require("./constants");

function generateWallets(mnemonic, requestedCount = 1) {
  const count = Math.min(requestedCount, MAX_WALLETS);

  const wallets = [];

  for (let i = 0; i < count; i++) {
    const path = `${DERIVATION_PATH_BASE}/${i}`;
    const wallet = ethers.Wallet.fromMnemonic(mnemonic, path);

    wallets.push({
      index: i,
      address: wallet.address,
      privateKey: wallet.privateKey
    });
  }

  return wallets;
}

module.exports = { generateWallets };
