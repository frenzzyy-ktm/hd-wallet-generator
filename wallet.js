const { ethers } = require("ethers");

function generateWallets(mnemonic, requestedCount = 1) {
  const MAX = 100;

  if (
    typeof mnemonic !== "string" ||
    !ethers.Mnemonic.isValidMnemonic(mnemonic.trim())
  ) {
    throw new TypeError("Mnemonic must be a valid seed phrase");
  }

  if (
    !Number.isInteger(requestedCount) ||
    requestedCount < 1 ||
    requestedCount > MAX
  ) {
    throw new RangeError(`Wallet count must be an integer between 1 and ${MAX}`);
  }

  const phrase = mnemonic.trim();
  const wallets = [];

  try {
    for (let i = 0; i < requestedCount; i++) {
      const path = `m/44'/60'/0'/0/${i}`;
      const wallet = ethers.HDNodeWallet.fromPhrase(phrase, undefined, path);

      wallets.push({
        index: i,
        address: wallet.address,
        privateKey: wallet.privateKey
      });
    }
  } catch (error) {
    throw new Error("Failed to derive wallets from the mnemonic", { cause: error });
  }

  return wallets;
}

module.exports = { generateWallets };
