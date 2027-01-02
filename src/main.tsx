import { Guide } from "./Guide";
import { Visibility } from "./Visibility";
import {
  Component,
  type ReactNode,
  useEffect,
  useState,
  lazy,
  Suspense,
} from "react";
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
  sampleStatus,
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
import { Dialog, Note, LinkOut, completedCampaign } from "./common";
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
class WorkspaceBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="card slim" role="alert">
        <h1>Couldn’t open the workspace</h1>
        <p>
          Check your internet connection and reload this link. If you already
          signed a transaction, check your wallet activity before trying it
          again.
        </p>
        <div className="actions">
          <button onClick={() => location.reload()}>Reload workspace</button>
          <a href="#round">Try the sample instead →</a>
        </div>
      </section>
    );
  }
}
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
const pageTitles: Record<string, string> = {
  home: "Private donation matching",
  round: "Practice campaign",
  trial: "Organiser walkthrough",
  create: "Create a practice campaign",
  verify: "Check the calculation",
  evidence: "Test network results",
  testnet: "Campaign dashboard",
  privacy: "Privacy notice",
  terms: "Terms of use",
};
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
  useEffect(() => {
    const page = route.startsWith("testnet/")
      ? "Campaign details"
      : (pageTitles[route] ?? pageTitles.home);
    document.title = page + " — Matchlock";
  }, [route]);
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
              ["round", "Try sample"],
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
                Dashboard <ArrowUpRight size={15} />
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
        {route === "privacy" || route === "terms" ? (
          <AboutUsage privacy={route === "privacy"} />
        ) : route === "trial" ? (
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
          <WorkspaceBoundary key={route}>
            <Suspense
              fallback={
                <section className="intro" role="status">
                  <h1>Opening your workspace</h1>
                  <p>
                    Loading BNB Smart Chain test tools. No wallet connection is
                    needed to preview a campaign.
                  </p>
                  <a href="#round">Try the sample instead →</a>
                </section>
              }
            >
              <Lab
                address={
                  route === "testnet"
                    ? undefined
                    : route.startsWith("testnet/")
                      ? route.slice(8) || "invalid"
                      : "invalid"
                }
              />
            </Suspense>
          </WorkspaceBoundary>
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
              <p>
                Match donations while keeping individual gift amounts private.
              </p>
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
          <div className="supportLinks">
            <a href="#privacy">Privacy notice</a>
            <a href="#terms">Terms of use</a>
            <LinkOut href="https://github.com/Tajudeeen/matchlock/issues/new">
              Report a problem on GitHub
            </LinkOut>
          </div>
          <div className="footerBase">
            <span>© {new Date().getFullYear()} Matchlock</span>
            <span>BSC testnet · Chain 97</span>
            <span>Test assets only · No real donations</span>
          </div>
        </div>
      </footer>
    </>
  );
}
function AboutUsage({ privacy }: { privacy: boolean }) {
  return (
    <div className="slim">
      <Intro
        tag="Matchlock · Test network only"
        title={privacy ? "Privacy notice" : "Terms of use"}
        body={
          privacy
            ? "What stays on your device, what others can see and how to clear your local data."
            : "Use Matchlock for practice and testing only. Never send real money."
        }
      />
      <section className="card">
        {privacy ? (
          <>
            <h2>On this device</h2>
            <p>
              Sample gifts, campaign bookmarks, local names and pending
              transaction reminders can remain in this browser. The sample hides
              numbers visually. Anyone using this browser can reveal them.
              Campaign drafts include wallet addresses and times and use this
              tab’s session storage.
            </p>
            <p>
              Use Clear draft, Reset example or Remove to manage these records.
              To remove all local records, clear this site’s browser data. Save
              campaign links and check pending transactions first. Clearing
              local data cannot undo payments or remove public records.
            </p>
            <h2>On the network</h2>
            <p>
              Opening a campaign link requests public records from PublicNode
              and, if needed, BNB Chain, even without a wallet. Each service
              contacted can see your network address and which campaign you
              request. The site host, wallet provider and Zama privacy services
              may process connection or request details when you use them.
            </p>
            <p>
              Wallet addresses, the donor list, transaction timing and public
              token conversions are visible. The campaign encrypts gift amounts.
              Donors can read their own receipts. The sponsor can read their
              deposit and refund. The recipient can read their payout. Small
              groups and visible conversions may still reveal individual
              amounts.
            </p>
            <h2>When sharing</h2>
            <p>
              Viewing results appear on screen temporarily. Keep them out of
              screenshots. Walkthrough notes stay on the page unless you copy or
              share them. GitHub issues are public.
            </p>
          </>
        ) : (
          <>
            <h2>Before connecting</h2>
            <p>
              This experimental app supports fictional examples and BNB Smart
              Chain testnet tokens only. It has not received an independent
              security audit. Use a separate test wallet and keep recovery
              phrases and private keys to yourself.
            </p>
            <h2>Before signing</h2>
            <p>
              Verify the recipient and campaign with the organiser. Addresses
              and deadlines become public and cannot be edited. Matching depends
              on what the sponsor deposits and can be zero. Gifts are final.
              Always use the campaign controls. Tokens sent directly to the
              campaign address may be lost.
            </p>
            <h2>When checking payments</h2>
            <p>
              Calculating payments does not send tokens. Confirm the remaining
              balance and receipt before retrying a payment. Network services
              can be delayed or unavailable. Matchlock cannot recover keys or
              redirect payments to another wallet.
            </p>
            <a href="#privacy">Read the privacy notice</a>
          </>
        )}
        <h2>Need help?</h2>
        <p>
          Describe the step, browser and error message. Leave out personal data,
          wallet secrets and private amounts.
        </p>
        <LinkOut href="https://github.com/Tajudeeen/matchlock/issues/new">
          Report a problem publicly on GitHub
        </LinkOut>
      </section>
    </div>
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
          Total sample gifts <strong>{total} units</strong>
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
          <span>500 limit</span>
          <span>1,000</span>
        </div>
      </div>
      <div className="totals" aria-live="polite">
        <div>
          <span>Sponsor match</span>
          <strong>{fmt(a.match)}</strong>
        </div>
        <div>
          <span>Recipient gets</span>
          <strong>{fmt(a.payout)}</strong>
        </div>
        <div>
          <span>Sponsor gets back</span>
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
            <LockKeyhole size={15} /> Invite-only donations
          </div>
          <h1>
            Give privately.
            <br />
            <em>Get matched.</em>
          </h1>
          <p>
            Match gifts one for one up to your budget. Zama calculates the
            payout and your refund while gift amounts stay encrypted.
          </p>
          <div className="actions">
            <a href="#round" className="btn">
              Try sample <ArrowRight size={18} />
            </a>
            <a
              className="btn ghost"
              href={
                import.meta.env.MODE === "offline"
                  ? "#evidence"
                  : completedCampaign
              }
            >
              {import.meta.env.MODE === "offline"
                ? "View results"
                : "View campaign"}
            </a>
          </div>
          <small>
            No wallet needed. The sample uses fictional funds. Wallet addresses
            are public on BNB Smart Chain testnet.
          </small>
        </div>
      </section>
      <MatchPreview />
      <div className="previewFoot">
        <span>
          Move the slider. The sponsor has 500 to match gifts and gets back
          anything left.
        </span>
        <a href="#trial">
          Try the organiser walkthrough <ArrowRight size={16} />
        </a>
      </div>
      <PrivacyResults />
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
                "Set a matching budget",
                "One sponsor invites 1–50 donor wallets, picks one recipient and sets the dates. The sponsor funds the match before giving starts.",
              ],
              [
                HandHeart,
                "Give privately",
                "If donors give 350 and the sponsor has set aside 500, the sponsor adds 350. Wallet addresses and timing are public.",
              ],
              [
                Scale,
                "Pay the recipient",
                "The recipient gets 700. The sponsor gets 150 back. If donors had given 600, the recipient would get 1,100 and the sponsor would get nothing back.",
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
          <h2>Why matching gets complicated</h2>
          <p>
            Funding the Commons reported that donations and matching funds got
            mixed up. Matchlock keeps them separate for one sponsor and one
            recipient. Only funds deposited through the campaign count.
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
          You play all three roles. The sponsor sets the budget, donors give and
          the recipient receives the payment. This replaces your current
          practice campaign.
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
                goal: "The sponsor matches each gift until the budget runs out.",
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
                    "Recipient",
                    "Matching budget · practice units",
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
          <Note>
            One recipient. The sponsor matches each gift up to their budget.
            Practice only.
          </Note>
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
    "Think of your last campaign. How did you check the donations and calculate the sponsor’s share?",
    "How much went to the library and how much went back to the sponsor?",
    "Where did you hesitate or need help?",
    "What would you keep using instead, and why?",
    "Who needs to see individual donations? Would you let a program hold the sponsor’s funds until the deadline?",
  ];
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  return (
    <section className="card trialFeedback">
      <div className="eyebrow">Organiser feedback</div>
      <h2>Would this work for your next campaign?</h2>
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
        Nothing is sent automatically. Copy your notes, then paste them into a
        private reply to the person who invited you. Leaving this page clears
        your notes.
      </small>
      <div className="actions">
        <button
          disabled={!note.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(note.trim());
              setStatus(
                "Copied. Paste into your private reply and send it there.",
              );
            } catch {
              setStatus("Select your notes and copy them manually.");
            }
          }}
        >
          Copy feedback
        </button>
        <button
          className="ghost"
          type="button"
          onClick={async () => {
            const url = new URL(location.href);
            url.search = "";
            url.hash = "trial";
            try {
              await navigator.clipboard.writeText(url.href);
              setStatus("Walkthrough link copied. Your notes stay private.");
            } catch {
              setStatus("Copy this walkthrough link manually · " + url.href);
            }
          }}
        >
          Copy walkthrough link
        </button>
        <LinkOut href="https://github.com/Tajudeeen/matchlock/issues/new?title=Organiser%20walkthrough">
          Open a public GitHub issue
        </LinkOut>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}

function useSampleStatus(r: Round) {
  const [, refresh] = useState(0);
  useEffect(() => {
    if (r.closed) return;
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      clearTimeout(timer);
      const remaining = r.deadline - Date.now();
      if (remaining <= 0) refresh((n) => n + 1);
      else timer = setTimeout(check, Math.min(remaining, 2147483647));
    }
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [r.deadline, r.closed]);
  return sampleStatus(r);
}
function Workspace({
  r: source,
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
  const { closed, settled, totals: a } = useSampleStatus(source);
  const r = { ...source, closed };
  const close = () => setModal("");
  useEffect(() => {
    if (closed && !source.closed) {
      setModal("");
      setError("");
      setMessage("");
    }
  }, [closed, source.closed]);
  const act = (action: Action, msg: string) => {
    try {
      save(update(r, action));
      setError("");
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
          trial
            ? "Organiser walkthrough · Practice only"
            : "Practice campaign · No wallet or real money"
        }
        title={r.name}
        body={
          trial
            ? "Two readers gave 200 units in total. The sponsor can match up to 500. Give 500, close donations, pay the library and check if the sponsor gets a refund. No wallet needed. Leaving restarts this test."
            : r.goal
        }
      />
      <Guide />
      <ol className="pathSteps" aria-label="Round progress">
        {["Give", "Close", "Pay"].map((label, i) => {
          const stage = r.closed
            ? settled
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
        {settled && <strong>Round settled</strong>}
        <span>
          {r.closed
            ? settled
              ? "Check how much the recipient received and how much the sponsor got back."
              : a.payout === 0n
                ? "No gifts came in. Return the full budget to the sponsor."
                : a.refund === 0n
                  ? "Pay the recipient. The entire matching budget was used."
                  : "Check both amounts, then complete each payment once."
            : r.gifts.some((g) => g.name === "You")
              ? "Close the sample round to calculate the match."
              : "Enter a practice gift below. You’ll play every role, from donor to organiser."}
        </span>
      </div>
      <div className="layout campaignLayout">
        <div>
          <div className="card">
            <div className="row">
              <h2>Campaign details</h2>
              <span className="pill">
                {r.closed ? (settled ? "Settled" : "Closed") : "Open"}
              </span>
            </div>
            {Object.entries({
              "Sponsor · adds funds": r.sponsor,
              "Recipient · receives funds": r.beneficiary,
              "Match rate": "1 : 1",
              "Sponsor’s budget": fmt(a.reserve) + " units",
              Deadline: new Date(r.deadline).toLocaleString(),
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
              {trial ? "Fictional balances · This visit only" : demo}. Anyone
              using this sample can reveal these amounts.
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
                  Your whole gift goes to {r.beneficiary} even if the sponsor’s
                  budget runs out.
                </p>
                <label>
                  Gift amount · practice units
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
                <h3>Finished giving?</h3>
                <p>
                  Close donations to calculate the payment and any money to
                  return.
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
                    ? "Gifts exceeded the sponsor’s budget. The sponsor pays only the agreed limit."
                    : "The sponsor gets back any money left over."}
                </p>
                {Object.entries({
                  Gifts: a.gifts,
                  "Earned match": a.match,
                  "Recipient payout": a.payout,
                  "Sponsor refund": a.refund,
                }).map(([k, v]) => (
                  <div className="line" key={k}>
                    {k}
                    <strong>{fmt(v)}</strong>
                  </div>
                ))}
                {a.payout === 0n ? (
                  <p className="note">
                    No donations were received. No payment is due to the
                    recipient.
                  </p>
                ) : (
                  <button
                    className="wide"
                    disabled={r.paid}
                    onClick={() =>
                      act(
                        { kind: "paid" },
                        "The recipient received the practice payment.",
                      )
                    }
                  >
                    {r.paid
                      ? "Payout settled ✓"
                      : "Pay recipient · " + fmt(a.payout)}
                  </button>
                )}
                {a.refund === 0n ? (
                  <p className="note">
                    No refund due. All matching funds were used.
                  </p>
                ) : (
                  <button
                    className="wide ghost"
                    disabled={r.returned}
                    onClick={() =>
                      act(
                        { kind: "returned" },
                        "You finished the practice refund.",
                      )
                    }
                  >
                    {r.returned
                      ? "Refund settled ✓"
                      : "Return unused · " + fmt(a.refund)}
                  </button>
                )}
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
      ) : settled ? (
        <div className="trialStep">
          <strong>Sample complete. No tokens moved.</strong>
          <a href="#evidence">Inspect the testnet transactions →</a>
          <a href="#trial">Test a campaign above its cap →</a>
        </div>
      ) : null}
      {modal && (!closed || modal === "reset") && (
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
                ? "This ends the practice campaign. Next, pay the recipient and return any leftover funds to the sponsor."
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
                act(
                  { kind: "close" },
                  "Donations closed. Complete only the payments shown below.",
                );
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
  const { closed, totals: a } = useSampleStatus(r);
  return (
    <>
      <Intro
        tag="Verification"
        title="Follow the money"
        body="See how your practice gift changes the numbers. These amounts come from the sample on this device."
      />
      <Guide />
      <div className="layout">
        <div className="card">
          <h2>{r.name}</h2>
          <p>{closed ? "Final" : "Projected"} sample statement</p>
          {Object.entries({
            "Actual gifts in example": fmt(a.gifts),
            "Sponsor’s budget": fmt(a.reserve),
            "Match · smaller of the two": fmt(a.match),
            "Gifts + match": fmt(a.payout),
            "Budget − match": fmt(a.refund),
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
            We tested what happens when gifts exceed the budget, someone tries
            to collect twice or the wrong wallet tries to read a receipt. These
            tests simulate encrypted payments.
          </p>
          <h3>BSC testnet</h3>
          <p>
            Three rounds completed on BSC testnet. Independent audit is still
            pending.
          </p>
          <a href="#testnet">
            Dashboard <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </>
  );
}
function PrivacyResults({ detailed = false }: { detailed?: boolean }) {
  return (
    <section className="proofStrip" aria-label="Recorded privacy checks">
      <div className="proofCount">
        <ShieldCheck aria-hidden="true" size={26} />
        9/9
      </div>
      <div>
        <div className="eyebrow">BSC testnet · 30 Dec 2026</div>
        <h2>Nine unauthorised requests blocked</h2>
        <p>
          Unrelated wallets tried to read encrypted amounts in two campaigns. No
          amounts were returned.
        </p>
        {detailed && (
          <>
            <ul>
              <li>Donor receipts · 3 denied</li>
              <li>Sponsor budgets · 2 denied</li>
              <li>Remaining recipient payments · 2 denied</li>
              <li>Remaining sponsor refunds · 2 denied</li>
            </ul>
            <p>
              These checks cover direct access. Wallet addresses, timing and
              token conversions are public. In small groups, totals can reveal a
              gift.
            </p>
          </>
        )}
        <LinkOut href="https://github.com/Tajudeeen/matchlock/blob/main/evidence/observer-matrix.log">
          Read the nine test results
        </LinkOut>
      </div>
    </section>
  );
}
function Evidence() {
  return (
    <div className="slim">
      <Intro
        tag="BNB Smart Chain · Test network"
        title="Three matching rounds"
        body="20 public transactions show which requests succeeded. They cannot prove how much moved. The tester checked amounts privately."
      />
      <PrivacyResults detailed />
      <Guide testnet />
      <article className="card">
        <div className="eyebrow">Round 1 · Money left over</div>
        <h2>A payout and a sponsor refund</h2>
        <a
          className="previewLink"
          href="#testnet/0x555e7b5be116089159004476cbd5873b01dfeabd6217242e0e78eed94fbf7195"
        >
          Preview campaign without a wallet →
        </a>
        <LinkOut href="https://testnet.bscscan.com/address/0x853cf8fd9f1415e8cb46a086c42e11cf9475b1a1">
          See the campaign on BscScan
        </LinkOut>
        <details className="history">
          <summary>View 8 transactions on BscScan</summary>
          <ol className="timeline">
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x555e7b5be116089159004476cbd5873b01dfeabd6217242e0e78eed94fbf7195">
                Campaign created
              </LinkOut>{" "}
              <small>Block 150751283</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xc8f93465e88eaef2583fa7cad1e9ca6eb353fefc103d8a2ebad8f115c09a75cd">
                Sponsor deposit attempt
              </LinkOut>{" "}
              <small>Block 150752023</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xe4cd3afca4da931da3b1d391811b318d05b77b9fd75ee613bf22d98e1a76aa8f">
                Donor deposit attempt
              </LinkOut>{" "}
              <small>Block 150756211</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xcc8eace4a60af22f7a01a23ea6aa6120fbdfcb4f5972f1f822b466a28fd4aa79">
                Payments calculated
              </LinkOut>{" "}
              <small>Block 150758008</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xa47af79d388a83c44b3739da5e188862410fb66df6c3bc6d30c0556ded3fbaed">
                Recipient payment request
              </LinkOut>{" "}
              <small>Block 150758831</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x0a6ed4d6f365679e538a42d2951de202782d0457053522ae4acd54357217eb02">
                Sponsor refund request
              </LinkOut>{" "}
              <small>Block 150759398</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x395b54e0d6a9b443877898b4b04558aba5974b17b44f6b828efd1da2461de17b">
                Recipient retry 1
              </LinkOut>{" "}
              <small>Block 150759779</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x864d39ff5cc7eda820190da858578fc0678461baaad97a8d7aa40a8676b8fee7">
                Recipient retry 2
              </LinkOut>{" "}
              <small>Block 150760266</small>
            </li>
          </ol>
        </details>
        <h3>Did repeat claims pay twice?</h3>
        <p>
          The tester confirmed the expected sponsor and recipient balances after
          two extra recipient claims. Public records show which transactions
          succeeded. They cannot show the encrypted amounts or prove how much
          each claim transferred.
        </p>
      </article>
      <article className="card">
        <div className="eyebrow">Round 2 · Full budget used</div>
        <h2>When gifts exceed the budget</h2>
        <p>
          The gift was larger than the sponsor’s budget. The tester reported
          that the full gift plus the capped match reached the recipient and no
          refund was due. The five public records show which transactions
          succeeded. Amounts were checked privately in the wallet.
        </p>
        <a
          className="previewLink"
          href="#testnet/0x297db70a45b6db2e3258ad1373f5493bcd8afdacafb1bccde1bbd547af3f85d1"
        >
          Preview campaign without a wallet →
        </a>
        <LinkOut href="https://testnet.bscscan.com/address/0x90d801c49d1d042c135a4e72d788ad4334f438ad">
          See the second campaign on BscScan
        </LinkOut>
        <details className="history">
          <summary>View 5 transactions on BscScan</summary>
          <ol className="timeline">
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x297db70a45b6db2e3258ad1373f5493bcd8afdacafb1bccde1bbd547af3f85d1">
                Campaign created
              </LinkOut>
              <small>Block 150767168</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xccfe12aa611c93b1fc17fce4373c223151e0f607d897b5d16d57a26c707a52b1">
                Sponsor deposit attempt
              </LinkOut>
              <small>Block 150767913</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x50901d717eb22a0e3d8c9aa0f1c7152b094fad47e1298f4920e6365d15c28faf">
                Donor deposit attempt
              </LinkOut>
              <small>Block 150770850</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x01d5da331f8e3c362ef90672ffdd476efef39bcda416559716472370479a1c88">
                Payments calculated
              </LinkOut>
              <small>Block 150772092</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x8e97348854dc275a025b395c168f12acb4f99b2ddf7a3dd74995f5fc2e746389">
                Recipient payment request
              </LinkOut>
              <small>Block 150772773</small>
            </li>
          </ol>
        </details>
      </article>
      <article className="card">
        <div className="eyebrow">Round 3 · Two donors</div>
        <h2>Two gifts, one payout and a refund</h2>
        <p>
          Two donor wallets each recorded one gift. The tester checked both
          private receipts, confirmed the recipient received the payout and the
          sponsor received the money left over, and reported zero remaining on
          both claims. Public records show which transactions succeeded. Amounts
          were checked privately.
        </p>
        <a className="previewLink" href={completedCampaign}>
          Preview campaign without a wallet →
        </a>
        <LinkOut href="https://testnet.bscscan.com/address/0xdbcdc58c221bf40e343690d406ee040fdb1e7787">
          See the third campaign on BscScan
        </LinkOut>
        <details className="history">
          <summary>View 7 transactions on BscScan</summary>
          <ol className="timeline">
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8">
                Campaign created
              </LinkOut>
              <small>Block 150801823</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x461c7afc6e8c89ca85d2005071148e5150be627abfda78f8eb8ecc47bd8a9618">
                Sponsor deposit attempt
              </LinkOut>
              <small>Block 150802403</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x66da5f6da55052462772ebf1677c6ff9a601d3ad54f248852a620eaafcb11ea7">
                First donor deposit attempt
              </LinkOut>
              <small>Block 150803611</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xd6a5c8dc540f7c7f447b92683b1ead8255f8c443c9cfec40e52cd594191b16af">
                Second donor deposit attempt
              </LinkOut>
              <small>Block 150804366</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x838e985cfd55f4ad84f6e994e0b5dbe1d60449dc991eed1c369ac186db012dbc">
                Payments calculated
              </LinkOut>
              <small>Block 150804957</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0x50f974d061bf786024e637b69c4c6b59329c09d327c2c709549df3f3fd78f9ee">
                Recipient payment request
              </LinkOut>
              <small>Block 150805485</small>
            </li>
            <li>
              <LinkOut href="https://testnet.bscscan.com/tx/0xbf7e5b671fcc07c1c1f530dd610e2396d48a25f7b53111c96d0b3126d17948ed">
                Sponsor refund request
              </LinkOut>
              <small>Block 150806098</small>
            </li>
          </ol>
        </details>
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
          People can see which wallets took part, when they acted and how much
          they converted into private tokens. With one donor, the payout may
          reveal the gift. One person can also control several wallets.
        </p>
        <a href="#round" className="btn">
          Explore a fictional round <ArrowRight size={16} />
        </a>
      </article>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
