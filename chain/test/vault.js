const assert = require("node:assert/strict");
const { ethers, fhevm, network } = require("hardhat");
const { FhevmType } = require("@fhevm/hardhat-plugin");
const send = async (tx) => (await tx).wait();
const advance = async (t) => {
  await network.provider.send("evm_setNextBlockTimestamp", [t]);
  await network.provider.send("evm_mine");
};
describe("MatchVault / Hardhat local FHE simulation", function () {
  let asset, v, s, b, d, x, t, donors;
  const read = async (handle, signer, contract = v) =>
    fhevm.userDecryptEuint(
      FhevmType.euint64,
      await handle,
      contract.target,
      signer,
    );
  const deposit = async (user, n, nonce = 0) => {
    const { handles, inputProof } = await fhevm
      .createEncryptedInput(v.target, user.address)
      .add64(n)
      .encrypt();
    return send(v.connect(user).deposit(handles[0], inputProof, nonce));
  };
  beforeEach(async () => {
    [s, b, d, x, ...donors] = await ethers.getSigners();
    donors = [d, ...donors.slice(0, 2)];
    asset = await ethers.deployContract("LocalAsset");
    await asset.waitForDeployment();
    t = (await ethers.provider.getBlock("latest")).timestamp + 80;
    v = await ethers.deployContract("MatchVault", [
      asset.target,
      b.address,
      donors.map((u) => u.address),
      t,
      t + 100,
    ]);
    await v.waitForDeployment();
    for (const u of [s, ...donors]) {
      await send(asset.mint(u.address, 1000));
      await send(asset.connect(u).setOperator(v.target, t + 100));
    }
  });
  describe("Frozen comparison v1", function () {
    for (const [index, c] of require("../benchmark.json").cases.entries()) {
      it(
        "case " +
          (index + 1) +
          " compares formula, public model, vault and receipt access",
        async () => {
          const { reserve, gifts, pay, refund } = c;
          const sum = gifts.reduce((a, n) => a + n, 0),
            match = Math.min(sum, reserve);
          assert.deepEqual([sum + match, reserve - match], [pay, refund]);
          const ledger = { entries: [], left: reserve, paid: 0, returned: 0 };
          for (const gift of gifts) {
            const extra = Math.min(ledger.left, gift);
            ledger.left -= extra;
            ledger.entries.push({ gift, extra });
          }
          let payoutClaimed = false,
            refundClaimed = false;
          if (reserve) await deposit(s, reserve);
          await advance(t);
          for (const [i, n] of gifts.entries()) {
            await deposit(donors[i], n);
            const h = await v.receipt(donors[i].address, 0);
            assert.equal(await read(h, donors[i]), BigInt(n));
            await assert.rejects(
              read(h, x),
              /not authorized|not allowed|not permitted|not ACL|not.*access|ACL.*denied/i,
            );
          }
          await advance(t + 100);
          await send(v.finalize());
          assert.equal(await read(v.due(), b), BigInt(pay));
          assert.equal(await read(v.unused(), s), BigInt(refund));
          for (const flag of [false, true, false, true]) {
            if (flag && !refundClaimed) {
              ledger.returned += ledger.left;
              refundClaimed = true;
            }
            if (!flag && !payoutClaimed) {
              ledger.paid += ledger.entries.reduce(
                (a, e) => a + e.gift + e.extra,
                0,
              );
              payoutClaimed = true;
            }
            await send(v.connect(x).claim(flag));
          }
          assert.deepEqual([ledger.paid, ledger.returned], [pay, refund]);
          assert.equal(
            await read(asset.confidentialBalanceOf(b.address), b, asset),
            BigInt(pay),
          );
          assert.equal(
            await read(asset.confidentialBalanceOf(s.address), s, asset),
            BigInt(1000 - reserve + refund),
          );
          console.log(
            "case",
            index + 1,
            "payout",
            pay,
            "refund",
            refund,
            "direct gift reads formula/public/outsider",
            gifts.length,
            ledger.entries.length,
            0,
            "donor reads",
            gifts.length,
          );
        },
      );
    }
  });
  for (const [r, g] of [
    [5, [2]],
    [2, [5]],
    [500, [80, 120, 150]],
    [500, [80, 120, 450]],
    [500, [500]],
    [500, []],
    [0, [80]],
    [1, [1]],
    [0, []],
  ]) {
    it(
      "settles " + r + " against [" + g + "] and resists retries",
      async () => {
        if (r) await deposit(s, r);
        await advance(t);
        for (const [i, n] of g.entries()) await deposit(donors[i], n);
        await advance(t + 100);
        await send(v.connect(x).finalize());
        const total = g.reduce((a, c) => a + c, 0),
          m = Math.min(total, r);
        assert.equal(await read(v.due(), b), BigInt(total + m));
        assert.equal(await read(v.unused(), s), BigInt(r - m));
        for (const refund of [true, false, false, true])
          await send(v.connect(x).claim(refund));
        assert.equal(
          await read(asset.confidentialBalanceOf(b.address), b, asset),
          BigInt(total + m),
        );
        assert.equal(
          await read(asset.confidentialBalanceOf(s.address), s, asset),
          BigInt(1000 - m),
        );
        assert.equal(await read(v.due(), b), 0n);
        assert.equal(await read(v.unused(), s), 0n);
        await assert.rejects(v.finalize(), /not closable/);
      },
    );
  }
  it("keeps individual gifts and settlement restricted when gifts exceed the cap", async () => {
    await deposit(s, 5);
    await advance(t);
    await deposit(d, 4);
    await deposit(donors[1], 3);
    const first = v.receipt(d.address, 0);
    assert.equal(await read(first, d), 4n);
    for (const outsider of [s, b, x, donors[1]])
      await assert.rejects(read(first, outsider));
    await advance(t + 100);
    await send(v.finalize());
    assert.equal(await read(v.due(), b), 12n);
    assert.equal(await read(v.unused(), s), 0n);
    for (const outsider of [s, d, x])
      await assert.rejects(read(v.due(), outsider));
    for (const outsider of [b, d, x])
      await assert.rejects(read(v.unused(), outsider));
    await send(v.claim(false));
    await send(v.claim(false));
    assert.equal(
      await read(asset.confidentialBalanceOf(b.address), b, asset),
      12n,
    );
  });
  it("retains authorised access to the original amounts after claims and retries", async () => {
    await deposit(s, 5);
    await advance(t);
    await deposit(d, 3);
    await advance(t + 100);
    const frozen = await send(v.finalize());
    await send(v.claim(false));
    await send(v.claim(true));
    await send(v.claim(false));
    const at = { blockTag: frozen.blockNumber };
    const due = await v.due(at);
    const refund = await v.unused(at);
    assert.equal(await read(due, b), 6n);
    assert.equal(await read(refund, s), 2n);
    assert.equal(await read(v.due(), b), 0n);
    assert.equal(await read(v.unused(), s), 0n);
    await assert.rejects(read(due, s));
    await assert.rejects(read(refund, b));
    await assert.rejects(read(due, x));
    await assert.rejects(read(refund, d));
  });
  it("expired operator permission preserves the nonce and prior deposits", async () => {
    await deposit(s, 5);
    await send(asset.connect(s).setOperator(v.target, 0));
    await send(asset.connect(d).setOperator(v.target, t + 5));
    await advance(t + 6);
    assert.equal(await asset.isOperator(d.address, v.target), false);
    const expectedError = asset.interface.encodeErrorResult(
      "ERC7984UnauthorizedSpender",
      [d.address, v.target],
    );
    await assert.rejects(deposit(d, 3), (error) => {
      assert.equal(error.data, expectedError);
      return true;
    });
    assert.equal(await v.next(d.address), 0n);
    assert.equal(await read(v.reserve(), s), 5n);
    await send(asset.connect(d).setOperator(v.target, t + 30));
    await deposit(d, 3);
    await advance(t + 100);
    await send(v.finalize());
    await send(v.claim(false));
    await send(v.claim(true));
    assert.equal(
      await read(asset.confidentialBalanceOf(b.address), b, asset),
      6n,
    );
    assert.equal(
      await read(asset.confidentialBalanceOf(s.address), s, asset),
      997n,
    );
  });
  it("protects receipts, rejects wrong roles, time, replay and overdraw", async () => {
    await assert.rejects(deposit(d, 1), /role or time/);
    await deposit(s, 100);
    await assert.rejects(v.finalize(), /not closable/);
    await assert.rejects(v.claim(false), /open/);
    await advance(t);
    for (const u of [s, b, x])
      await assert.rejects(deposit(u, 1), /role or time/);
    await deposit(d, 50);
    await assert.rejects(deposit(d, 50), /replayed/);
    assert.equal(await read(v.receipt(d.address, 0), d), 50n);
    await assert.rejects(read(v.receipt(d.address, 0), x));
    await deposit(d, 1001, 1);
    assert.equal(await read(v.receipt(d.address, 1), d), 0n);
    await advance(t + 100);
    await assert.rejects(deposit(d, 1, 2), /role or time/);
    await send(v.finalize());
    assert.equal(await read(v.due(), b), 100n);
    assert.equal(await read(v.unused(), s), 50n);
  });
});
describe("Round enrollment", function () {
  it("rejects a conflicted or duplicate roster and invalid window", async () => {
    const [s, b, d] = await ethers.getSigners();
    const a = await ethers.deployContract("LocalAsset");
    await a.waitForDeployment();
    const t = (await ethers.provider.getBlock("latest")).timestamp + 60;
    const deploy = (list, end = t + 100) =>
      ethers.deployContract("MatchVault", [a.target, b.address, list, t, end]);
    for (const bad of [
      [d.address, d.address],
      [b.address],
      [s.address],
      [ethers.ZeroAddress],
    ])
      await assert.rejects(deploy(bad), /roster/);
    await assert.rejects(deploy([]), /size/);
    await assert.rejects(deploy([d.address], t), /dates/);
  });
});
