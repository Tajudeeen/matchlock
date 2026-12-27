import { useState } from "react";

const viewers = ["Public", "Donor A", "Sponsor", "Beneficiary"];
const rows = [
  ["Donor A · receipt", "80", 1],
  ["Donor B · receipt", "270", -1],
  ["Funded reserve", "500", 2],
  ["Payout due", "700", 3],
  ["Refund due", "150", 2],
] as const;
export function Visibility() {
  const [viewer, select] = useState(0);
  return (
    <section className="card visibility" aria-label="Privacy comparison">
      <div className="eyebrow">Interactive example · Fictional amounts</div>
      <h2>Who can read the amounts?</h2>
      <p>
        Choose a viewer to compare a public ledger with Matchlock at close,
        before claims. This example simulates access. It never requests a wallet
        signature.
      </p>
      <div role="group" aria-label="View as" className="views">
        {viewers.map((v, i) => (
          <button
            type="button"
            key={v}
            onClick={() => select(i)}
            aria-pressed={viewer === i}
          >
            {v}
          </button>
        ))}
      </div>
      <table>
        <caption>Direct access for {viewers[viewer]}</caption>
        <thead>
          <tr>
            <th scope="col">Record</th>
            <th scope="col">Public ledger</th>
            <th scope="col">Matchlock</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, n, id]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{n}</td>
              <td>{id === viewer ? n : "Encrypted"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p aria-live="polite">
        {
          [
            "Public observers see addresses and timing. They cannot directly read the vault amounts.",
            "Donor A can open their own receipt. Donor B has the same access to their own gift.",
            "The sponsor can check the funded reserve and remaining refund. Their difference reveals the match.",
            "The beneficiary can check the remaining payout. With few donors, totals may give away a gift.",
          ][viewer]
        }
      </p>
      <details>
        <summary>How encrypted settlement works</summary>
        <p>
          The vault uses Zama to compare gifts with the reserve while both stay
          encrypted. It adds the smaller amount to gifts for the beneficiary and
          subtracts it from the reserve for the sponsor. After each claim it
          subtracts only what moved.
        </p>
        <p>
          In this example 350 in gifts earns 350 in matching funds. The payout
          is 700 and the refund is 150. A public escrow can enforce the same
          cap. A private spreadsheet can restrict access, but still needs
          someone to execute the payments.
        </p>
        <p>
          Wallet links, public wrapping, timing and small groups can reveal
          clues. This does not hide identities.
        </p>
        <a
          href="https://github.com/Tajudeeen/matchlock/blob/main/evidence/observer.log"
          target="_blank"
          rel="noreferrer"
        >
          Read the testnet denial for one unauthorised wallet ↗
        </a>
      </details>
    </section>
  );
}
