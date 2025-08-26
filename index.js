#!/usr/bin/env node
import { HDKey, Hex, Address } from "@vechain/sdk-core";
import * as fs from "fs";

const usage = `Usage:
  vechain-mnemonic-to-keylist <mnemonic|-> <outputFile> <accounts>

Arguments:
  mnemonic | -   The mnemonic phrase to convert to a JSON keylist file.
                 Use "-" to read the mnemonic from stdin (recommended for CI).
  outputFile     Path to the JSON file to write the keylist into.
  accounts       Number of accounts to generate.

Examples:
  # Direct (not recommended: exposes mnemonic in process list)
  vechain-mnemonic-to-keylist "my mnemonic phrase" keylist.json 10

  # Secure: pipe mnemonic from a previous command
  echo "$MNEMONIC" | vechain-mnemonic-to-keylist - keylist.json 10

  # With npx on CI (auto-installs latest version, non-interactive)
  echo "$MNEMONIC" | npx --yes vechain-mnemonic-to-keylist - keylist.json 10
`;


if (process.argv[2] === "--help") {
    console.log(usage);
    process.exit(0);
}
let mnemonicArg = process.argv[2];
const outputFile = process.argv[3];
const accounts = process.argv[4];

async function readMnemonic() {
  if (mnemonicArg && mnemonicArg !== "-") {
    return mnemonicArg;
  }

  // read from stdin if "-" is passed or nothing provided
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", chunk => data += chunk);
    process.stdin.on("end", () => resolve(data.trim()));
  });
}

(async () => {
  const mnemonic = await readMnemonic();

  if (!mnemonic || !outputFile || !accounts) {
    console.error(usage);
    process.exit(1);
  }

  const amount = parseInt(accounts);
  if (isNaN(amount)) {
    console.error(usage);
    process.exit(1);
  }

  let separator = mnemonic.indexOf(" ") >= 0 ? " " : ",";
  const hdKey = HDKey.fromMnemonic(mnemonic.split(separator));
  const result = [];

  for (let i = 0; i < amount; i++) {
    const child = hdKey.deriveChild(i);
    let hexKey = Hex.of(child.privateKey).toString();
    if (hexKey.startsWith("0x")) {
      hexKey = hexKey.substring(2);
    }
    result.push({
      key: hexKey,
      address: Address.ofPrivateKey(child.privateKey).toString()
    });
  }

  fs.writeFileSync(outputFile, JSON.stringify(result, null, 2));
})();