import { readFileSync, writeFileSync } from "node:fs";
const { abi, bytecode } = JSON.parse(
  readFileSync("chain/artifacts/contracts/MatchVault.sol/MatchVault.json"),
);
writeFileSync("src/vault.json", JSON.stringify({ abi, bytecode }));
