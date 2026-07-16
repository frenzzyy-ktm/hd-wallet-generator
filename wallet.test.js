const assert = require("node:assert/strict");
const test = require("node:test");
const { generateWallets } = require("./wallet");

const mnemonic = "test test test test test test test test test test test junk";

test("derives the requested wallets", () => {
  const wallets = generateWallets(mnemonic, 2);

  assert.equal(wallets.length, 2);
  assert.equal(wallets[0].address, "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266");
  assert.equal(wallets[1].index, 1);
});

test("rejects an invalid mnemonic", () => {
  assert.throws(
    () => generateWallets("invalid phrase"),
    (error) => error instanceof TypeError && error.message === "Mnemonic must be a valid seed phrase"
  );
});

test("rejects wallet counts instead of silently clamping them", () => {
  for (const count of [0, 1.5, 101, Number.NaN]) {
    assert.throws(
      () => generateWallets(mnemonic, count),
      (error) =>
        error instanceof RangeError &&
        error.message === "Wallet count must be an integer between 1 and 100"
    );
  }
});
