import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const code=readFileSync('public/games/blackjack/index.html','utf8').split('<script>')[1].split('</script>')[0]
const element=()=>({children:[],style:{setProperty(){}},setAttribute(){},append(child){this.children.push(child)}})
const nodes={}
const document={getElementById:id=>nodes[id]??=element(),createElement:element,addEventListener(){}}
const env={document,setTimeout:fn=>fn()}
runInNewContext(code,env)
const read=expr=>runInNewContext(expr,env)
for(const [cards,actions,expected] of [
  [[1,10,10,8],[],1037.5],
  [[1,10,10,1],[],1000],
  [[10,1,7,10],[],975],
  [[8,1,10,6],['stand'],1025],
  [[5,10,6,7,10],['double'],1050],
  [[10,9,6,9,9],['hit'],975],
  [[1,10,1,8,10,7],['split'],1025],
  [[8,10,8,7,3,10,10],['split','double','stand'],1075],
  [[10,6,8,10,2],['stand'],1000],
  [[10,6,8,10,7],['stand'],1025],
]){
  env.draw=cards.map(n=>n-1).reverse()
  read('bank=1000; reset(25);shoe=Array(80).fill(9).concat(draw);deal()')
  for(const a of actions) nodes[a].onclick()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(read('phase'),'done')
  assert.equal(read('bank'),expected,cards.join(','))
}
assert.equal(read('score([0,13,8])'),21)
assert.equal(read('score([0,13,8,9])'),21)
read('bank=25;reset(25);shoe=Array(80).fill(9);deal()')
assert.equal(nodes.double.disabled,true)
assert.equal(nodes.split.disabled,true)
console.log('Blackjack checks passed')
read('bank=1000; reset(25)')
const counts=()=>read('piles.map(p=>p.count).join(",")')
nodes.chips.children[1].onclick()
nodes.chips.children[1].onclick()
nodes.chips.children[3].onclick()
assert.equal(read('bet'),135)
assert.equal(counts(),'0,2,1,1,0')
read('shoe=Array(80).fill(9);deal();act("stand")')
nodes.clear.onclick()
assert.equal(counts(),'0,2,1,1,0')
nodes.wager.children[1].onclick()
assert.equal(read('bet'),130)
assert.equal(counts(),'0,1,1,1,0')
nodes.clear.onclick()
assert.equal(counts(),'0,0,0,0,0')
assert.equal(nodes.deal.disabled,true)
read('bank=12;reset(25)')
assert.equal(counts(),'2,2,0,0,0')
console.log('Chip placement, editing, removal and balance cap passed')
