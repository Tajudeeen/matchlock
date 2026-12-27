import { Visibility } from "./Visibility";
import { useEffect, useState, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ShieldCheck,
  LockKeyhole,
  ArrowUpRight,
  Plus,
  Eye,
  EyeOff,
  BookOpen,
  Wallet,
  HandHeart,
  Scale,
  RotateCcw,
  Menu,
  X,
} from "lucide-react";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import {
  isSavedRound,
  amounts,
  fmt,
  parse,
  sample,
  update,
  type Round,
  type Action,
} from "./domain";
import { Landscape } from "./Landscape";
import { Dialog, Note, LinkOut } from "./common";
const Lab =
  import.meta.env.MODE === "offline"
    ? (_: { address?: string }) => (
        <section className="intro">
          <h1>Offline walkthrough</h1>
          <p>
            Wallet actions are disabled in this file. Run the full source
            package to open the experimental BSC workspace.
          </p>
          <a href="#round">Explore the sample round →</a>
        </section>
      )
    : lazy(() => import("./Lab"));
const store = "ml-example-v1";
function read() {
  let raw;
  try {
    raw = localStorage.getItem(store);
  } catch {
    return {
      round: sample(),
      warning: "Storage unavailable. Sample changes last only until reload.",
    };
  }
  if (raw === null) return { round: sample(), warning: "" };
  try {
    const round: unknown = JSON.parse(raw);
    if (isSavedRound(round)) return { round, warning: "" };
  } catch {
    /* malformed JSON */
  }
  return {
    round: sample(),
    warning:
      "Saved sample was unreadable. A fresh example is open. Your next change replaces the old sample.",
  };
}
const demo = "Fictional balances · Stored on this device only";
function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || "home"),
    [menu, setMenu] = useState(false);
  const [{ round, warning }, setSample] = useState(read);
  useEffect(() => {
    if (!menu) return;
    document.querySelector<HTMLAnchorElement>("#primary-nav a")?.focus();
    const closeMenu = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        document.getElementById("toggle-nav")?.focus();
      }
    };
    document.addEventListener("keydown", closeMenu);
    return () => document.removeEventListener("keydown", closeMenu);
  }, [menu]);
  function save(r: Round) {
    try {
      localStorage.setItem(store, JSON.stringify(r));
    } catch {
      setSample({
        round: r,
        warning: "Could not save. Sample changes last only until reload.",
      });
      return;
    }
    setSample({ round: r, warning: "" });
  }
  useEffect(() => {
    const change = () => {
      setRoute(location.hash.slice(1) || "home");
      setMenu(false);
      window.scrollTo(0, 0);
      document.querySelector("main")?.focus({ preventScroll: true });
    };
    addEventListener("hashchange", change);
    const s = document.querySelector("#splash") as HTMLElement;
    s.classList.add("dismiss");
    return () => removeEventListener("hashchange", change);
  }, []);
  return (
    <>
      <header>
        <div className="wrap row bar">
          <a className="brand" href="#home">
            <img width="39" height="39" src="./mark.svg" alt="" />
            Matchlock
          </a>
          <nav id="primary-nav" className={menu ? "shown" : ""}>
            {[
              ["home", "Overview"],
              ["round", "Try Matchlock"],
              ["evidence", "Proof"],
            ].map(([p, name]) => (
              <a
                key={p}
                aria-current={route.split("/")[0] === p ? "page" : undefined}
                className={route.split("/")[0] === p ? "active" : ""}
                onClick={() => setMenu(false)}
                href={"#" + p}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="actions">
            {!route.startsWith("testnet") && (
              <a className="btn small" href="#testnet">
                Launch app <ArrowUpRight size={15} />
              </a>
            )}
            <button
              id="toggle-nav"
              aria-controls="primary-nav"
              aria-expanded={menu}
              aria-label="Menu"
              className="icon mobile"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main tabIndex={-1} className="wrap">
        {warning && ["round", "verify", "create"].includes(route) && (
          <p role="status">{warning}</p>
        )}
        {route === "trial" ? (
          <Trial />
        ) : route === "round" ? (
          <Workspace r={round} save={save} />
        ) : route === "create" ? (
          <Create save={save} />
        ) : route === "verify" ? (
          <Verify r={round} />
        ) : route === "evidence" ? (
          <Evidence />
        ) : route.startsWith("testnet") ? (
          <Suspense fallback={<p>Loading testnet tools…</p>}>
            <Lab key={route} address={route.split("/")[1]} />
          </Suspense>
        ) : (
          <Home />
        )}
      </main>
      <footer className="siteFooter">
        <div className="wrap">
          <div className="footerLinks">
            <div>
              <a href="#home" className="brand">
                <img width="34" height="34" alt="" src="./mark.svg" />
                Matchlock
              </a>
              <p>Confidential donation matching on BNB Smart Chain.</p>
            </div>
            <div>
              <h2>Explore</h2>
              <a href="#round">Sample round</a>
              <a href="#trial">Organiser walkthrough</a>
              <a href="#evidence">Research &amp; limits</a>
            </div>
            <div>
              <h2>Resources</h2>
              <a
                href="https://github.com/Tajudeeen/matchlock"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub <ArrowUpRight size={15} />
              </a>
              <a
                href="https://github.com/Tajudeeen/matchlock/blob/main/docs/architecture.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                Architecture <ArrowUpRight size={15} />
              </a>
              <a
                href="https://github.com/Tajudeeen/matchlock/blob/main/docs/production.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                Production plan <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="footerBase">
            <span>BSC testnet · Chain 97</span>
            <span>Test assets only · No real donations</span>
          </div>
        </div>
      </footer>
    </>
  );
}
function MatchPreview() {
  const [total, change] = useState(350);
  const a = amounts({
    ...sample(),
    reserve: "500",
    gifts: total ? [{ name: "Example", value: String(total) }] : [],
  });
  return (
    <section aria-label="Matching calculator" className="matchPreview">
      <div className="control">
        <label htmlFor="giftRange">
          Sample gifts <strong>{total} units</strong>
        </label>
        <input
          type="range"
          min="0"
          max="1000"
          step="10"
          value={total}
          id="giftRange"
          onChange={(e) => change(Number(e.target.value))}
        />
        <div className="marks">
          <span>0</span>
          <span>500 cap</span>
          <span>1,000</span>
        </div>
      </div>
      <div className="totals" aria-live="polite">
        <div>
          <span>Sponsor match</span>
          <strong>{fmt(a.match)}</strong>
        </div>
        <div>
          <span>Beneficiary gets</span>
          <strong>{fmt(a.payout)}</strong>
        </div>
        <div>
          <span>Unused reserve</span>
          <strong>{fmt(a.refund)}</strong>
        </div>
      </div>
    </section>
  );
}
function Home() {
  return (
    <>
      <section className="hero">
        <Landscape />
        <div className="copy">
          <div className="eyebrow">
            <LockKeyhole size={15} /> Confidential matching
          </div>
          <h1>
            Give privately.
            <br />
            <em>Get matched.</em>
          </h1>
          <p>
            Match gifts up to a funded cap. Calculate the payout and refund
            without publishing individual gift amounts.
          </p>
          <div className="actions">
            <a href="#round" className="btn">
              Try Matchlock <ArrowRight size={18} />
            </a>
            <a className="btn ghost" href="#testnet">
              Launch app
            </a>
          </div>
          <small>
            Try the sample without a wallet. Launch app uses BSC testnet tokens.
          </small>
        </div>
      </section>
      <MatchPreview />
      <div className="previewFoot">
        <span>Move the slider to see how the 500-unit cap works.</span>
        <a href="#trial">
          Run the organiser test <ArrowRight size={16} />
        </a>
      </div>
      <details className="compare">
        <summary>Compare public and confidential gifts</summary>
        <Visibility />
      </details>
      <section className="how">
        <div className="row">
          <h2>How matching works</h2>
          <a href="#verify">
            Verify the math <ArrowUpRight size={17} />
          </a>
        </div>
        <div className="cards">
          {(
            [
              [
                Wallet,
                "Fund a reserve",
                "A sponsor sets aside funds and chooses a beneficiary, eligible wallets and a deadline.",
              ],
              [
                HandHeart,
                "Give privately",
                "Approved donors contribute confidential tokens. Each eligible unit earns up to one matching unit.",
              ],
              [
                Scale,
                "Settle once",
                "The vault calculates the payout and refund. Each can be claimed separately.",
              ],
            ] as const
          ).map(([Icon, title, body], i) => (
            <article className="card" key={title}>
              <div className="row">
                <i>
                  <Icon />
                </i>
                <span className="num">0{i + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <div className="band row">
        <div>
          <div className="eyebrow">Field notes</div>
          <h2>How much does a sponsor owe?</h2>
          <p>
            Read the reports behind Matchlock and the limits of our approach.
          </p>
        </div>
        <a className="btn ghost" href="#evidence">
          Read the evidence <BookOpen size={17} />
        </a>
      </div>
    </>
  );
}
function Intro({
  tag,
  title,
  body,
}: {
  tag: string;
  title: string;
  body: string;
}) {
  return (
    <div className="intro vista">
      <Landscape />
      <div className="eyebrow">{tag}</div>
      <h1>{title}</h1>
      <p>{body}</p>
    </div>
  );
}
function Create({ save }: { save: (r: Round) => void }) {
  const [error, set] = useState("");
  return (
    <div className="slim">
      <Intro
        tag="New campaign"
        title="Create a sample round"
        body="Rehearse a round with fictional funds, or use the experimental testnet workspace."
      />
      <div className="card">
        <div className="row">
          <h2 className="minorTitle">Local simulation</h2>
          <a href="#testnet">
            Use testnet <ArrowUpRight size={16} />
          </a>
        </div>
        <p>
          You'll play all three roles. Creating a round replaces the current
          local example.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget),
              get = (k: string) => String(data.get(k)).trim();
            try {
              const reserve = get("reserve");
              parse(reserve);
              if (!get("name") || !get("sponsor") || !get("beneficiary"))
                throw Error("Complete all fields.");
              save({
                name: get("name"),
                sponsor: get("sponsor"),
                beneficiary: get("beneficiary"),
                reserve,
                deadline: Date.now() + Number(get("days")) * 86400000,
                closed: false,
                returned: false,
                paid: false,
                gifts: [],
                goal: "Every eligible gift is matched up to the funded reserve.",
              });
              location.hash = "round";
            } catch (e) {
              set((e as Error).message);
            }
          }}
        >
          {["name", "sponsor", "beneficiary", "reserve", "days"].map(
            (name, i) => (
              <label key={name}>
                {
                  [
                    "Round name",
                    "Sponsor",
                    "Beneficiary",
                    "Matching reserve · test units",
                    "Duration · days",
                  ][i]
                }
                <input
                  required
                  name={name}
                  maxLength={60}
                  placeholder={
                    [
                      "Community library",
                      "Grove Foundation",
                      "Local reading room",
                      "500",
                      "7",
                    ][i]
                  }
                  type={i === 4 ? "number" : "text"}
                  min="1"
                  max="365"
                  defaultValue={i === 4 ? 7 : undefined}
                />
              </label>
            ),
          )}
          <Note>1:1 matching · One beneficiary · Local example only</Note>
          {error && <p role="alert">{error}</p>}
          <button className="wide">
            Create sample round <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
function Trial() {
  const [round, save] = useState(sample);
  return <Workspace r={round} save={save} trial />;
}

function Feedback() {
  const questions = [
    "What happened the last time you reconciled a matching campaign?",
    "How much went to the library and how much went back to the sponsor?",
    "Where did you hesitate or need help?",
    "What would you keep using instead, and why?",
    "Who needs to see gift amounts? Would you put the reserve in a contract?",
  ];
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  return (
    <section className="card trialFeedback">
      <div className="eyebrow">Organiser feedback</div>
      <h2>Would this fit your last campaign?</h2>
      <p>
        Answer in your own words. Leave out names, wallet addresses and private
        financial details.
      </p>
      <ol>
        {questions.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
      <label>
        Your notes
        <textarea
          rows={5}
          maxLength={3000}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setStatus("");
          }}
        />
      </label>
      <small>
        Notes stay on this page until you leave. Copy them to reply privately to
        whoever sent the test, or paste them into a public GitHub issue.
      </small>
      <div className="actions">
        <button
          disabled={!note.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(note.trim());
              setStatus("Copied. Send your reply when ready.");
            } catch {
              setStatus("Select your notes and copy them manually.");
            }
          }}
        >
          Copy feedback
        </button>
        <LinkOut href="https://github.com/Tajudeeen/matchlock/issues/new?title=Organiser%20walkthrough">
          Open public issue
        </LinkOut>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}

function Workspace({
  r,
  save,
  trial = false,
}: {
  r: Round;
  save: (r: Round) => void;
  trial?: boolean;
}) {
  const [value, setValue] = useState(trial ? "500" : "150"),
    [modal, setModal] = useState(""),
    [err, setError] = useState(""),
    [show, toggle] = useState(false),
    [message, setMessage] = useState("");
  const a = amounts(r),
    close = () => setModal("");
  const act = (action: Action, msg: string) => {
    try {
      save(update(r, action));
      setMessage(msg);
      close();
      toggle(false);
    } catch (e) {
      setError((e as Error).message);
      close();
    }
  };
  return (
    <>
      <Intro
        tag={
          trial ? "Organiser test · simulation" : "Sample round · simulation"
        }
        title={r.name}
        body={
          trial
            ? "Two readers gave 200 units in total. The sponsor can match up to 500. Add a gift of 500, close the round and check both payouts. No wallet needed. Leaving restarts this test."
            : r.goal
        }
      />
      <ol className="pathSteps" aria-label="Round progress">
        {["Give", "Close", "Settle"].map((label, i) => {
          const stage = r.closed
            ? r.paid && r.returned
              ? 3
              : 2
            : r.gifts.some((g) => g.name === "You")
              ? 1
              : 0;
          return (
            <li
              key={label}
              aria-current={stage === i ? "step" : undefined}
              className={stage > i ? "complete" : ""}
            >
              <span>{stage > i ? "✓" : i + 1}</span>
              {label}
            </li>
          );
        })}
      </ol>
      <div className="trialStep" role="status">
        {r.paid && r.returned && <strong>Round settled</strong>}
        <span>
          {r.closed
            ? r.paid && r.returned
              ? "Check the closing statement against the sponsor’s limit."
              : "Check both amounts, then complete each step once."
            : r.gifts.some((g) => g.name === "You")
              ? "Close the sample round to calculate the match."
              : "Choose an amount and review your sample gift."}
        </span>
      </div>
      <div className="layout campaignLayout">
        <div>
          <div className="card">
            <div className="row">
              <h2>Round details</h2>
              <span className="pill">
                {r.closed
                  ? r.paid && r.returned
                    ? "Settled"
                    : "Closed"
                  : "Open"}
              </span>
            </div>
            {Object.entries({
              Sponsor: r.sponsor,
              Beneficiary: r.beneficiary,
              "Match rate": "1 : 1",
              "Sample reserve": fmt(a.reserve) + " units",
              Deadline: new Date(r.deadline).toLocaleDateString(),
            }).map(([k, v]) => (
              <div key={k} className="line">
                <span>{k}</span>
                <strong>{v}</strong>
              </div>
            ))}
            <div className="row space">
              <h3>Gifts ({r.gifts.length})</h3>
              <button className="link" onClick={() => toggle(!show)}>
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
                {show ? "Hide" : "Reveal sample"}
              </button>
            </div>
            {r.gifts.map((g, i) => (
              <div className="line" key={i}>
                <span>{g.name}</span>
                {show ? (
                  fmt(parse(g.value)) + " units"
                ) : (
                  <b>
                    <LockKeyhole size={14} /> ••••••
                  </b>
                )}
              </div>
            ))}
            {!r.gifts.length && <p>No sample gifts yet.</p>}
            <small>
              {trial ? "Fictional balances · This visit only" : demo}. Masking
              here is visual only.
            </small>
          </div>
          <div className="row space">
            <button className="link" onClick={() => setModal("reset")}>
              <RotateCcw size={16} />
              Reset example
            </button>
            {!trial && (
              <a href="#create">
                <Plus size={15} /> New sample
              </a>
            )}
            {!trial && (
              <a href="#verify">
                Check the math <ArrowRight size={15} />
              </a>
            )}
          </div>
        </div>
        <aside>
          <div className="card">
            {!r.closed ? (
              <>
                <h2>Make a sample gift</h2>
                <p>
                  Act as an eligible donor. The full gift goes to{" "}
                  {r.beneficiary} even if the reserve runs out.
                </p>
                <label>
                  Gift amount · test units
                  <input
                    value={value}
                    inputMode="decimal"
                    onChange={(e) => setValue(e.target.value)}
                  />
                </label>
                <div className="actions">
                  {[50, 150, 500].map((n) => (
                    <button
                      key={n}
                      onClick={() => setValue("" + n)}
                      className="ghost small"
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  className="wide"
                  onClick={() => {
                    try {
                      parse(value);
                      setError("");
                      setModal("give");
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Review gift <ArrowRight size={18} />
                </button>
                <hr />
                <h3>Ready to settle?</h3>
                <p>
                  Skip to the deadline to see how the match and refund work.
                </p>
                <button
                  className="ghost wide"
                  onClick={() => setModal("close")}
                >
                  Close sample round
                </button>
              </>
            ) : (
              <>
                <h2>Closing statement</h2>
                <p>
                  {fmt(a.gifts)} in gifts + {fmt(a.match)} in matching funds ={" "}
                  {fmt(a.payout)} for {r.beneficiary}.{" "}
                  {a.gifts > a.reserve
                    ? "Gifts exceeded the reserve. The sponsor pays only the agreed limit."
                    : "Any unused reserve goes back to the sponsor."}
                </p>
                {Object.entries({
                  Gifts: a.gifts,
                  "Earned match": a.match,
                  "Beneficiary payout": a.payout,
                  "Sponsor refund": a.refund,
                }).map(([k, v]) => (
                  <div className="line" key={k}>
                    {k}
                    <strong>{fmt(v)}</strong>
                  </div>
                ))}
                <button
                  className="wide"
                  disabled={r.paid}
                  onClick={() =>
                    act(
                      { kind: "paid" },
                      "Beneficiary claim settled in the simulation.",
                    )
                  }
                >
                  {r.paid
                    ? "Payout settled ✓"
                    : "Pay beneficiary · " + fmt(a.payout)}
                </button>
                <button
                  className="wide ghost"
                  disabled={r.returned}
                  onClick={() =>
                    act(
                      { kind: "returned" },
                      "Refund step completed in the simulation.",
                    )
                  }
                >
                  {r.returned
                    ? "Refund settled ✓"
                    : a.refund === 0n
                      ? "Confirm no refund due"
                      : "Return unused · " + fmt(a.refund)}
                </button>
              </>
            )}
            {err && <p role="alert">{err}</p>}
            {message && (
              <div role="status" className="note">
                {message}
              </div>
            )}
          </div>
        </aside>
      </div>
      {trial ? (
        <Feedback />
      ) : r.paid && r.returned ? (
        <div className="trialStep">
          <a href="#evidence">Inspect the testnet transactions →</a>
          <a href="#trial">Test a campaign above its cap →</a>
        </div>
      ) : null}
      {modal && (
        <Dialog
          close={close}
          title={
            modal === "give"
              ? "Confirm sample gift"
              : modal === "close"
                ? "Close this round?"
                : "Replace this example?"
          }
        >
          <p>
            {modal === "give"
              ? "Give " +
                value +
                " fictional units to " +
                r.beneficiary +
                ". No wallet or real funds involved."
              : modal === "close"
                ? "Freeze the amounts and stop accepting gifts. You can still complete both payments."
                : "Restore the original Open Library Fund example and discard your local changes."}
          </p>
          <button
            className="wide"
            onClick={() => {
              if (modal === "give")
                act(
                  { kind: "gift", value },
                  "Sample receipt · " + value + " units added.",
                );
              else if (modal === "close")
                act({ kind: "close" }, "Match frozen.");
              else {
                save(sample());
                setValue(trial ? "500" : "150");
                close();
                setMessage("Example restored.");
                toggle(false);
                setError("");
              }
            }}
          >
            {modal === "give"
              ? "Confirm gift"
              : modal === "close"
                ? "Close and calculate"
                : "Reset example"}
          </button>
        </Dialog>
      )}
    </>
  );
}
function Verify({ r }: { r: Round }) {
  const a = amounts(r);
  return (
    <>
      <Intro
        tag="Verification"
        title="Follow the money"
        body="Inspect your local example. These calculations use fictional balances and do not certify a live deployment."
      />
      <div className="layout">
        <div className="card">
          <h2>{r.name}</h2>
          <p>{r.closed ? "Final" : "Projected"} sample statement</p>
          {Object.entries({
            "Actual gifts in example": fmt(a.gifts),
            Reserve: fmt(a.reserve),
            "Match · smaller of the two": fmt(a.match),
            "Gifts + match": fmt(a.payout),
            "Reserve − match": fmt(a.refund),
            "Total accounted for": fmt(a.payout + a.refund),
          }).map(([k, v]) => (
            <div className="line" key={k}>
              {k}
              <b>{v}</b>
            </div>
          ))}
          <p>
            These figures are visible only in this local simulation. Testnet
            running totals remain encrypted.
          </p>
          <a href="#round">
            Back to sample round <ArrowRight size={16} />
          </a>
        </div>
        <div className="card">
          <ShieldCheck />
          <h2>What was tested?</h2>
          <h3>Local contract simulation</h3>
          <p>
            Hardhat tests covered cap limits, excess requests, duplicate claims
            and restricted receipt access using simulated FHE.
          </p>
          <h3>BSC testnet</h3>
          <p>
            Three rounds completed on BSC testnet. Independent audit is still
            pending.
          </p>
          <a href="#testnet">
            Testnet workspace <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </>
  );
}
function Evidence() {
  return (
    <div className="slim">
      <Intro
        tag="BSC testnet · 26 December 2026"
        title="Three matching rounds"
        body="Compare partial and full matching with a two-donor round. Inspect all 20 transactions without connecting a wallet."
      />
      <article className="card">
        <div className="eyebrow">Round 1 · Unused reserve</div>
        <h2>A payout and a sponsor refund</h2>
        <LinkOut href="https://testnet.bscscan.com/address/0x853cf8fd9f1415e8cb46a086c42e11cf9475b1a1">
          View vault contract
        </LinkOut>
        <ol className="timeline">
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x555e7b5be116089159004476cbd5873b01dfeabd6217242e0e78eed94fbf7195">
              Vault deployment
            </LinkOut>{" "}
            <small>Block 150751283</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xc8f93465e88eaef2583fa7cad1e9ca6eb353fefc103d8a2ebad8f115c09a75cd">
              Sponsor deposit
            </LinkOut>{" "}
            <small>Block 150752023</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xe4cd3afca4da931da3b1d391811b318d05b77b9fd75ee613bf22d98e1a76aa8f">
              Donor deposit
            </LinkOut>{" "}
            <small>Block 150756211</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xcc8eace4a60af22f7a01a23ea6aa6120fbdfcb4f5972f1f822b466a28fd4aa79">
              Round finalization
            </LinkOut>{" "}
            <small>Block 150758008</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xa47af79d388a83c44b3739da5e188862410fb66df6c3bc6d30c0556ded3fbaed">
              Beneficiary claim
            </LinkOut>{" "}
            <small>Block 150758831</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x0a6ed4d6f365679e538a42d2951de202782d0457053522ae4acd54357217eb02">
              Sponsor refund claim
            </LinkOut>{" "}
            <small>Block 150759398</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x395b54e0d6a9b443877898b4b04558aba5974b17b44f6b828efd1da2461de17b">
              Beneficiary retry 1
            </LinkOut>{" "}
            <small>Block 150759779</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x864d39ff5cc7eda820190da858578fc0678461baaad97a8d7aa40a8676b8fee7">
              Beneficiary retry 2
            </LinkOut>{" "}
            <small>Block 150760266</small>
          </li>
        </ol>
        <h3>Did repeat claims pay twice?</h3>
        <p>
          The sponsor and beneficiary reported the expected final balances after
          two extra beneficiary claims. Public receipts confirm execution. They
          cannot show the encrypted amounts or prove how much each claim
          transferred.
        </p>
      </article>
      <article className="card">
        <div className="eyebrow">Round 2 · Full reserve used</div>
        <h2>When gifts exceed the cap</h2>
        <p>
          The gift exceeded the sponsor’s reserve. The tester reported that the
          full gift plus the capped match reached the beneficiary and no refund
          was due. The five public receipts confirm execution. Amounts were
          checked privately in the wallet.
        </p>
        <LinkOut href="https://testnet.bscscan.com/address/0x90d801c49d1d042c135a4e72d788ad4334f438ad">
          View second vault
        </LinkOut>
        <ol className="timeline">
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x297db70a45b6db2e3258ad1373f5493bcd8afdacafb1bccde1bbd547af3f85d1">
              Vault deployment
            </LinkOut>
            <small>Block 150767168</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xccfe12aa611c93b1fc17fce4373c223151e0f607d897b5d16d57a26c707a52b1">
              Sponsor deposit
            </LinkOut>
            <small>Block 150767913</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x50901d717eb22a0e3d8c9aa0f1c7152b094fad47e1298f4920e6365d15c28faf">
              Donor deposit
            </LinkOut>
            <small>Block 150770850</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x01d5da331f8e3c362ef90672ffdd476efef39bcda416559716472370479a1c88">
              Round finalization
            </LinkOut>
            <small>Block 150772092</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x8e97348854dc275a025b395c168f12acb4f99b2ddf7a3dd74995f5fc2e746389">
              Beneficiary claim
            </LinkOut>
            <small>Block 150772773</small>
          </li>
        </ol>
      </article>
      <article className="card">
        <div className="eyebrow">Round 3 · Two donors</div>
        <h2>Two gifts, one payout and a refund</h2>
        <p>
          Two donor wallets each recorded one gift. The tester checked both
          private receipts, confirmed the beneficiary received the payout and
          the sponsor received the unused reserve, and reported zero remaining
          on both claims. Public receipts confirm execution. Amounts were
          checked privately.
        </p>
        <LinkOut href="https://testnet.bscscan.com/address/0xdbcdc58c221bf40e343690d406ee040fdb1e7787">
          View third vault
        </LinkOut>
        <ol className="timeline">
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8">
              Vault deployment
            </LinkOut>
            <small>Block 150801823</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x461c7afc6e8c89ca85d2005071148e5150be627abfda78f8eb8ecc47bd8a9618">
              Sponsor deposit
            </LinkOut>
            <small>Block 150802403</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x66da5f6da55052462772ebf1677c6ff9a601d3ad54f248852a620eaafcb11ea7">
              First donor deposit
            </LinkOut>
            <small>Block 150803611</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xd6a5c8dc540f7c7f447b92683b1ead8255f8c443c9cfec40e52cd594191b16af">
              Second donor deposit
            </LinkOut>
            <small>Block 150804366</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x838e985cfd55f4ad84f6e994e0b5dbe1d60449dc991eed1c369ac186db012dbc">
              Round finalization
            </LinkOut>
            <small>Block 150804957</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0x50f974d061bf786024e637b69c4c6b59329c09d327c2c709549df3f3fd78f9ee">
              Beneficiary claim
            </LinkOut>
            <small>Block 150805485</small>
          </li>
          <li>
            <LinkOut href="https://testnet.bscscan.com/tx/0xbf7e5b671fcc07c1c1f530dd610e2396d48a25f7b53111c96d0b3126d17948ed">
              Sponsor refund
            </LinkOut>
            <small>Block 150806098</small>
          </li>
        </ol>
      </article>
      <Visibility />
      <h2>Why matching is hard</h2>
      <p>
        Two examples informed the design. Neither organization is a Matchlock
        partner.
      </p>
      <article className="card">
        <div className="eyebrow">Zcash community · Sponsor question</div>
        <h2>What does the sponsor owe?</h2>
        <p>
          A sponsor asked which donations counted toward their pledge and how to
          keep previous matches out of the total. Counting those payments again
          could trigger another match.
        </p>
        <LinkOut href="https://forum.zcashcommunity.com/t/announcing-a-crowd-funding-campaign-for-a-gitcoin-zcash-pilot/36457/12">
          Read the sponsor’s question
        </LinkOut>
      </article>
      <article className="card">
        <div className="eyebrow">2026 · Funding the Commons</div>
        <h2>Direct gifts and matches got mixed up</h2>
        <p>
          Some projects initially received wrong amounts. The organizers
          corrected all payments. This campaign used quadratic funding.
          Matchlock tests a simpler one-to-one rule.
        </p>
        <LinkOut href="https://www.fundingthecommons.io/funding-internet-freedom/">
          Read the retrospective · Section 7
        </LinkOut>
      </article>
      <article className="card">
        <h2>What stays visible?</h2>
        <p>
          Wallet addresses, participation, timing and public token wrapping can
          reveal information. A single donor’s amount may be inferred from
          settlement. Approved wallets do not prove independent identities.
        </p>
        <a href="#round" className="btn">
          Explore a fictional round <ArrowRight size={16} />
        </a>
      </article>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
