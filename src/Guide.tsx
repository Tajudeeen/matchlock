const basic = [
  [
    "Sponsor",
    "The person or group that sets money aside to match donations. Their budget is sometimes called the reserve.",
  ],
  [
    "Donor",
    "Someone the sponsor invited to give. The full gift goes to the recipient even if the sponsor’s budget runs out.",
  ],
  ["Beneficiary", "The recipient of all gifts plus the sponsor’s match."],
  [
    "Match",
    "The sponsor adds one token for each token given, up to their budget. If donors give 8 and the budget is 5, the recipient gets 13.",
  ],
  [
    "Payout and refund",
    "The payout goes to the beneficiary. The refund returns only unused matching funds to the sponsor. Donors cannot take back a gift.",
  ],
];
const network = [
  [
    "Testnet",
    "A practice version of BNB Smart Chain (BSC). Use test tokens only. This app does not accept real donations.",
  ],
  [
    "Wallet and address",
    "A wallet lets you approve actions. Its address is the public code beginning with 0x. Never share your recovery phrase or private key.",
  ],
  [
    "Gas, tBNB and faucet",
    "Gas is the fee for sending a transaction. Pay it with test BNB (tBNB). A faucet is a site that gives out test tokens.",
  ],
  [
    "USDCMock and cUSDCMock",
    "USDCMock is a public test token. Wrapping converts it into cUSDCMock, the private test token used here. People can see how much you wrap.",
  ],
  [
    "Vault",
    "The program that holds this campaign’s tokens and applies its rules. Use the app to deposit. Sending directly to its address can leave tokens stuck.",
  ],
  [
    "Permission and signature",
    "A spending approval lets the campaign take tokens when you sign a deposit. A viewing signature lets you read your own amounts. Reading a receipt should never ask you to transfer tokens.",
  ],
  [
    "Private amounts",
    "Zama lets the program calculate payments while amounts are encrypted, meaning hidden from public view. Addresses and timing remain visible. A small group can sometimes work out a gift from the totals.",
  ],
  [
    "Transaction and block",
    "A transaction is a recorded action. A block groups actions together. BscScan shows these records. A successful transaction can still move zero tokens.",
  ],
];
export function Guide({ testnet = false }: { testnet?: boolean }) {
  return (
    <details className="plainGuide">
      <summary>
        {testnet
          ? "How it works · Wallets, tokens and payments"
          : "How it works · Who pays whom?"}
      </summary>
      <dl>
        {(testnet ? [...basic, ...network] : basic).map(
          ([name, definition]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{definition}</dd>
            </div>
          ),
        )}
      </dl>
    </details>
  );
}
