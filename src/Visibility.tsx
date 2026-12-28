import { useState } from "react";

const viewers = ["Public", "Donor A", "Sponsor", "Recipient"];
const rows = [
  ["Donor A · receipt", "80", 1],
  ["Donor B · receipt", "270", -1],
  ["Sponsor’s deposit", "500", 2],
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
        Choose a role to see the amounts they could read before anyone collects
        payment. “Encrypted” means that wallet cannot read the amount directly.
        These numbers are fictional.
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
            <th scope="col">Public campaign</th>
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
            "Anyone can see wallet addresses and times. Individual gift amounts are hidden.",
            "Donor A can open their own receipt. Donor B has the same access to their own gift.",
            "The sponsor sees their deposit and refund. Subtracting the refund tells them how much they matched.",
            "The recipient receives the gifts and the match. With few donors, totals may give away a gift.",
          ][viewer]
        }
      </p>
      <details>
        <summary>How encrypted settlement works</summary>
        <p>
          The vault uses Zama to compare gifts with the matching budget while
          both stay encrypted. It adds the smaller amount to gifts for the
          recipient and subtracts it from the matching budget for the sponsor.
          After each claim it subtracts only what moved.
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
