import { ZamaSDK } from "@zama-fhe/sdk";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { web } from "@zama-fhe/sdk/web";
import { createConfig } from "@zama-fhe/sdk/ethers";
export function makeSDK(ethereum: any) {
  return new ZamaSDK(
    createConfig({
      ethereum,
      chains: [bscTestnet],
      relayers: { 97: web({ offloadEncrypt: false }) },
    }),
  );
}
