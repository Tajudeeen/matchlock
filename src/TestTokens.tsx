import { useEffect, useState } from "react";
import {
  type BrowserProvider,
  type ContractTransactionResponse,
  ZeroHash,
  Contract,
} from "ethers";
import { LinkOut, Note, Dialog } from "./common";
import {
  wrapper,
  mock,
  inspect,
  prepare,
  quantity,
  nextStep,
  wrapAbi,
  type Setup,
  type Operation,
} from "./tokenSetup";
import { verifyWrite } from "./roundSafety";
import { fmt } from "./domain";
type Wallet = { account: string; gas: bigint; provider: BrowserProvider };
type Props = {
  balanceOnly: boolean;
  wallet: Wallet;
  disabled: boolean;
  run: (fn: () => Promise<void>) => Promise<void>;
  track: (
    tx: ContractTransactionResponse,
    deploy: boolean,
    step: string,
  ) => Promise<void>;
};
const ethereum = () => (window as any).ethereum;
export default function TestTokens({
  wallet,
  disabled,
  run,
  track,
  balanceOnly,
}: Props) {
  const [state, set] = useState<Setup>(),
    [err, error] = useState(false),
    [action, review] = useState<Operation>(),
    [balance, show] = useState<string>(),
    [wrapped, finish] = useState(false),
    [refresh, bump] = useState(0);
  const { account, provider, gas } = wallet;
  useEffect(() => {
    let active = true;
    set(undefined);
    error(false);
    show(undefined);
    inspect(provider, account)
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {
        if (active) error(true);
      });
    return () => {
      active = false;
    };
  }, [wallet, refresh, account, provider]);
  useEffect(() => {
    if (!balance) return;
    const t = setTimeout(() => show(undefined), 30000);
    const hide = () => {
      if (document.hidden) show(undefined);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [balance]);
  async function guard() {
    const e = ethereum();
    if (
      Number(await e.request({ method: "eth_chainId" })) !== 97 ||
      String((await e.request({ method: "eth_accounts" }))[0]).toLowerCase() !==
        account.toLowerCase()
    )
      throw Error("Account or network changed. Reconnect on BSC testnet.");
  }
  async function submit() {
    review(undefined);
    if (
      !state ||
      !action ||
      disabled ||
      (balanceOnly && action !== "Reset allowance")
    )
      return;
    await guard();
    if ((await provider.getBalance(account)) === 0n)
      throw Error("Add test gas first.");
    await track(
      await prepare(provider, account, action, state, () =>
        verifyWrite(ethereum(), account, localStorage),
      ),
      false,
      action,
    );
    if (action === "Wrap") finish(true);
  }
  async function decrypt() {
    await guard();
    const h = await new Contract(
      wrapper,
      wrapAbi,
      provider,
    ).confidentialBalanceOf(account);
    if (h === ZeroHash) {
      show("No confidential balance recorded");
      return;
    }
    const sdk = (await import("./privacy")).makeSDK(ethereum());
    try {
      await sdk.permits.grantPermit([wrapper]);
      const values = await sdk.decryption.decryptValues([
        { encryptedValue: h, contractAddress: wrapper },
      ]);
      await guard();
      if (typeof values[h] !== "bigint")
        throw Error("Balance unavailable. Retry after synchronization.");
      if (document.hidden)
        throw Error("Balance hidden while you were away. Reveal it again.");
      show(fmt(values[h]) + " cUSDCMock");
    } finally {
      sdk.terminate();
    }
  }
  const step = state ? nextStep(state) : null;
  const label = (op: Operation) =>
    op === "Reset allowance"
      ? op
      : op + " " + fmt(quantity(op, state!)) + " USDCMock";
  return (
    <div className="setup">
      {balanceOnly ? (
        <>
          <h3>Wallet balance</h3>
          <p>
            This balance covers your entire wallet. To check a specific payment,
            use the campaign receipts. You don’t need to create tokens to
            receive a payment.
          </p>
        </>
      ) : (
        <>
          <h3>Prepare 10 cUSDCMock</h3>
          <p>
            Sponsors and donors need private test tokens (cUSDCMock). If you
            only receive a payment, you just need tBNB to pay network fees. Get
            it from the faucet above, then refresh.
          </p>
        </>
      )}
      {err ? (
        <p role="alert">
          Could not verify the official token pair. Check your network and
          retry.
        </p>
      ) : !state ? (
        <p>Checking token contracts…</p>
      ) : (
        <>
          <div className="line">
            Public USDCMock <b>{fmt(state.balance)}</b>
          </div>
          <div className="line">
            Approved for conversion <b>{fmt(state.allowance)}</b>
          </div>
          <div className="line">
            Private balance{" "}
            {balance ? (
              <b>{balance}</b>
            ) : (
              <button
                type="button"
                disabled={disabled}
                className="link"
                onClick={() => run(decrypt)}
              >
                Reveal balance
              </button>
            )}
          </div>
          {balance && (
            <button className="link" onClick={() => show(undefined)}>
              Hide balance
            </button>
          )}
          {!balanceOnly && (
            <>
              <ol className="tokenSteps">
                <li>
                  Mint means create free USDCMock test tokens. You only need
                  enough to reach 10.
                </li>
                <li>
                  Approve lets the converter use exactly 10 tokens. This step
                  does not move them.
                </li>
                <li>
                  Wrap converts 10 public tokens into 10 private tokens in this
                  wallet.
                </li>
              </ol>
              <Note>
                Minting and wrapping amounts are public. Each action needs a
                separate wallet confirmation. If you already wrapped, reveal
                your balance before starting another batch.
              </Note>
              {wrapped ? (
                <>
                  <p role="status">
                    Conversion confirmed. Reveal your balance to check how many
                    private tokens arrived.
                  </p>
                  <button
                    className="link"
                    disabled={disabled}
                    onClick={() => finish(false)}
                  >
                    Prepare another batch
                  </button>
                </>
              ) : (
                step && (
                  <button
                    className="wide"
                    disabled={disabled || gas === 0n}
                    onClick={() => review(step)}
                  >
                    {label(step)}
                  </button>
                )
              )}
            </>
          )}
          {state.allowance !== 0n &&
            (balanceOnly || step !== "Reset allowance") && (
              <button
                className="link"
                disabled={disabled || gas === 0n}
                onClick={() => review("Reset allowance")}
              >
                Cancel conversion permission
              </button>
            )}
        </>
      )}
      <div className="row space">
        <LinkOut href={"https://testnet.bscscan.com/address/" + mock}>
          USDCMock
        </LinkOut>
        <button
          disabled={disabled}
          className="link"
          onClick={() => bump((x) => x + 1)}
        >
          Refresh tokens
        </button>
      </div>
      {action && state && (
        <Dialog title={label(action)} close={() => review(undefined)}>
          <p>BSC testnet · Chain 97</p>
          <p>
            {action === "Mint"
              ? "Mint the shortfall to your own wallet."
              : action === "Wrap"
                ? "Convert 10 public test tokens to confidential tokens in your wallet."
                : action === "Approve"
                  ? "Allow the official wrapper to spend exactly 10 USDCMock. This does not deposit a gift."
                  : "Remove the current spending permission for this wrapper."}
          </p>
          <small>
            Account · {account}
            <br />
            USDCMock · {mock}
            <br />
            Wrapper · {wrapper}
          </small>
          <button
            disabled={disabled}
            className="wide"
            onClick={() => run(submit)}
          >
            Continue to wallet
          </button>
        </Dialog>
      )}
    </div>
  );
}
