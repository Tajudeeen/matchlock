import { Contract, getAddress, type BrowserProvider } from "ethers";
export const wrapper = "0xbD875FBC6048461f703691793049Da082CeF9e78";
export const mock = getAddress("0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc");
export const faucet = "https://www.bnbchain.org/en/testnet-faucet";
export const batch = 10_000_000n;
export type Setup = { balance: bigint; allowance: bigint };
export type Operation = "Mint" | "Approve" | "Wrap" | "Reset allowance";
export const nextStep = ({ balance, allowance }: Setup): Operation => {
  if (balance < batch) return "Mint";
  if (allowance === 0n) return "Approve";
  if (allowance !== batch) return "Reset allowance";
  return "Wrap";
};
export const quantity = (action: Operation, state: Setup) =>
  action === "Mint"
    ? batch - state.balance
    : action === "Reset allowance"
      ? 0n
      : batch;
export const mockAbi = [
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address) view returns(uint256)",
  "function allowance(address,address) view returns(uint256)",
  "function mint(address,uint256)",
  "function approve(address,uint256) returns(bool)",
];
export const wrapAbi = [
  "function underlying() view returns(address)",
  "function rate() view returns(uint256)",
  "function wrap(address,uint256) returns(bytes32)",
  "function confidentialBalanceOf(address) view returns(bytes32)",
];
export async function inspect(provider: BrowserProvider, account: string) {
  const underlying = new Contract(mock, mockAbi, provider);
  const asset = new Contract(wrapper, wrapAbi, provider);
  const [symbol, decimals, addr, rate, balance, allowance] = await Promise.all([
    underlying.symbol(),
    underlying.decimals(),
    asset.underlying(),
    asset.rate(),
    underlying.balanceOf(account),
    underlying.allowance(account, wrapper),
  ]);
  if (
    symbol !== "USDCMock" ||
    decimals !== 6n ||
    getAddress(addr) !== mock ||
    rate !== 1n
  )
    throw Error("Unexpected test token or conversion rate. Setup stopped.");
  return { balance, allowance } as Setup;
}

export async function prepare(
  provider: BrowserProvider,
  account: string,
  action: Operation,
  expected: Setup,
  beforeSend: () => Promise<void>,
) {
  const current = await inspect(provider, account);
  if (
    current.balance !== expected.balance ||
    current.allowance !== expected.allowance
  )
    throw Error(
      "Balance or permission changed. Refresh before reviewing again.",
    );
  if (action !== "Reset allowance" && action !== nextStep(current))
    throw Error("Refresh token setup first.");
  if (action === "Reset allowance" && !current.allowance)
    throw Error("No permission to reset.");
  const signer = await provider.getSigner(account);
  const amount = quantity(action, current);
  const underlying = new Contract(mock, mockAbi, signer);
  const asset = new Contract(wrapper, wrapAbi, signer);
  await beforeSend();
  if (action === "Mint") return underlying.mint(account, amount);
  if (action === "Wrap") return asset.wrap(account, amount);
  return underlying.approve(wrapper, amount);
}
