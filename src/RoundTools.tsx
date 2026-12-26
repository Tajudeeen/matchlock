import { useEffect, useState } from "react";
import { deadline, readRounds, recentKey, remember } from "./roundSafety";
export function Countdown({
  target,
  opening,
  clock,
}: {
  target: number;
  opening: boolean;
  clock: number;
}) {
  const [tick, set] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="mlClock">
      <span>{opening ? "Donations open in" : "Donations close in"}</span>
      <strong>{deadline(target, (tick + clock) / 1000)}</strong>
    </div>
  );
}
export function RoundShelf({
  account,
  hash,
  role,
  end,
}: {
  account: string;
  hash?: string;
  role: string;
  end?: number;
}) {
  const key = recentKey(account);
  const [items, set] = useState(() => readRounds(localStorage.getItem(key)));
  const [name, rename] = useState(
    items.find((x) => x.hash === hash)?.name || "",
  );
  const [message, notify] = useState("");
  const [expanded, expand] = useState(!hash && items.length > 0);
  function update(next: typeof items, msg: string) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      notify(msg);
    } catch {
      notify("Storage unavailable. Bookmark the round link instead.");
    }
  }
  return (
    <details
      className="shelf"
      open={expanded}
      onToggle={(e) => expand(e.currentTarget.open)}
    >
      <summary>My campaigns · {items.length}</summary>
      <p>
        Save up to 20 links for this account on this browser. Names stay on this
        device and are not verified by the vault. Anyone using this browser can
        read saved links.
      </p>
      {hash && end && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim())
              update(
                remember(items, { name: name.trim(), hash, role, end }),
                "Saved on this device.",
              );
          }}
        >
          <label>
            Local campaign name
            <input
              placeholder="Library fund"
              value={name}
              maxLength={60}
              required
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <button className="small" disabled={!name.trim()}>
            Save round
          </button>
        </form>
      )}
      {items.map((x) => (
        <div className="savedRound" key={x.hash}>
          <div>
            <a href={"#testnet/" + x.hash}>{x.name}</a>
            <small>
              {x.role} · {new Date(x.end * 1000).toLocaleString()} ·{" "}
              {x.hash.slice(0, 10)}…
            </small>
          </div>
          <button
            className="link"
            aria-label={"Remove local link for " + x.name}
            onClick={() =>
              update(
                items.filter((v) => v.hash !== x.hash),
                "Removed local link. The vault is unchanged.",
              )
            }
          >
            Remove
          </button>
        </div>
      ))}
      <span role="status">{message}</span>
    </details>
  );
}
