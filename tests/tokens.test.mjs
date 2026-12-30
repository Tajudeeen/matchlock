import {test} from 'node:test'
import assert from 'node:assert/strict'
import {batch,nextStep,quantity,wrapper,mock,prepare,inspect} from '../src/tokenSetup.ts'
import {Interface,ZeroAddress} from 'ethers'
import {mockAbi,wrapAbi} from '../src/tokenSetup.ts'
const ready = async()=>{}
const account='0x1111111111111111111111111111111111111111'
const api=new Interface([...mockAbi,...wrapAbi])
function setup(balance,allowance,asset=mock){
 const values={balanceOf:balance,allowance,underlying:asset,symbol:'USDCMock',rate:1n,decimals:6n}
 const provider={call:async({data})=>{
  const f=api.parseTransaction({data})
  return api.encodeFunctionResult(f.name,[values[f.name]])
 }, getSigner:async()=>({sendTransaction:async tx=>tx})}
 return provider
}
test('exact calldata for partial top-up, bounded approval, reset and wrap',async()=>{
 for(const [balance,allowance,op,fn,to,recipient,n] of [
 [2_000_000n,0n,'Mint','mint',mock,account,8_000_000n],
 [batch,0n,'Approve','approve',mock,wrapper,batch],
 [batch,99n,'Reset allowance','approve',mock,wrapper,0n],
 [batch,2n**256n-1n,'Reset allowance','approve',mock,wrapper,0n],
 [batch+5n,batch,'Wrap','wrap',wrapper,account,batch]]){
 const state={balance,allowance}
 assert.equal(nextStep(state),op)
 assert.equal(quantity(op,state),n)
 const tx=await prepare(setup(balance,allowance),account,op,state,ready)
 assert.equal(tx.to,to)
 assert.equal(tx.data,api.encodeFunctionData(fn,[recipient,n]))
 }
})
test('wrong contract, stale balance or allowance, premature wrap stop before sending',async()=>{
 await assert.rejects(inspect(setup(0n,0n,ZeroAddress),account),/Unexpected test token/)
 const state={balance:batch,allowance:0n}
 await assert.rejects(prepare(setup(batch,1n),account,'Approve',state,ready),/changed/)
 await assert.rejects(prepare(setup(0n,0n),account,'Approve',state,ready),/changed/)
 await assert.rejects(prepare(setup(batch,0n),account,'Wrap',state,ready),/first/)
})

test('a new pending action during setup stops the wallet request',async()=>{
 const provider=setup(0n,0n)
 let sent=false
 provider.getSigner=async()=>({sendTransaction:async()=>{sent=true}})
 await assert.rejects(prepare(provider,account,'Mint',{balance:0n,allowance:0n},async()=>{throw Error('pending')}),/pending/)
 assert.equal(sent,false)
})
