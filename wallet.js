
const { ethers } = require("ethers");

const MAX = 100;

function generateWallets(mnemonic, requestedCount = 1) {
  const phrase = typeof mnemonic === "string" ? mnemonic.trim() : "";
  if (!ethers.Mnemonic.isValidMnemonic(phrase)) {
    throw new Error("INVALID_MNEMONIC");
  }

  const parsed = Number(requestedCount);
  const count = Math.min(
    Number.isInteger(parsed) && parsed > 0 ? parsed : 1,
    MAX
  );

  const wallets = [];

  for (let i = 0; i < count; i++) {
    const path = `m/44'/60'/0'/0/${i}`;
    const wallet = ethers.HDNodeWallet.fromPhrase(phrase, undefined, path);

    wallets.push({
      index: i,
      address: wallet.address,
      privateKey: wallet.privateKey
    });
  }

  return wallets;
}

module.exports = { generateWallets };
