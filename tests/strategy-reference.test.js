const assert=require('node:assert/strict');
const E=require('../engine.js');
const dealer=['2','3','4','5','6','7','8','9','10','A'];
const card=(r)=>({r,s:'♠'});
const hardHand=total=>{
  if(total<=10){const first=total<=7?2:total<=8?3:4;return [card(String(first)),card(String(total-first))];}
  if(total===11)return [card('5'),card('6')];
  if(total<=16)return [card('10'),card(String(total-10))];
  const second=total===17?4:total===18?5:total===19?5:6;
  const third=total===17?3:total===18?3:total===19?4:4;
  return [card('10'),card(String(second)),card(String(third))];
};
const softHand=total=>[card('A'),card(String(total-11))];
const pairHand=rank=>[card(rank),card(rank)];
const actions={H:'hit',S:'stand',D:'double',P:'split'};
const checkRow=(profile,hand,expected,label)=>{
  assert.equal(expected.length,dealer.length, label+' has ten dealer columns');
  for(let i=0;i<dealer.length;i++){
    assert.equal(E.recommend(hand,dealer[i],profile),actions[expected[i]],label+' vs dealer '+dealer[i]+' ('+profile+')');
  }
};
const row=(value)=>value.split('');

// ENHC: 4–8 decks, S17, double any first two cards, DAS, no surrender,
// dealer takes original and added stakes on blackjack. Secondary published chart:
// blackjackstrategy.it.com/european-blackjack-strategy/ (UK-style ENHC, DOA).
const H='HHHHHHHHHH', S='SSSSSSSSSS';
const enhcHard={
  5:H,6:H,7:H,8:H,
  9:'HDDDDHHHHH',
  10:'DDDDDDDDHH',11:'DDDDDDDDHH',
  12:'HHSSSHHHHH',
  13:'SSSSSHHHHH',14:'SSSSSHHHHH',15:'SSSSSHHHHH',16:'SSSSSHHHHH',
  17:S,18:S,19:S,20:S
};
for(const [total,actions] of Object.entries(enhcHard))checkRow('france',hardHand(Number(total)),row(actions),'ENHC hard '+total);
const enhcSoft={
  13:'HHHDDHHHHH',14:'HHHDDHHHHH',
  15:'HHDDDHHHHH',16:'HHDDDHHHHH',
  17:'HDDDDHHHHH',
  18:'SDDDDS SHHH'.replace(/ /g,''),
  19:S,20:S
};
for(const [total,actions] of Object.entries(enhcSoft))checkRow('france',softHand(Number(total)),row(actions),'ENHC soft '+total);
const enhcPairs={
  '2':'PPPPPPHHHH','3':'PPPPPPHHHH','4':'HHHPPHHHHH',
  '5':'DDDDDDDDHH','6':'PPPPPHHHHH','7':'PPPPPPHHHH',
  '8':'PPPPPPPPHH','9':'PPPPPSPPSS',
  '10':S,'A':'PPPPPPPPPH'
};
for(const [rank,actions] of Object.entries(enhcPairs))checkRow('france',pairHand(rank),row(actions),'ENHC pair '+rank);

// US-style hole-card, peek, six-deck reference, DOA/DAS, no surrender.
// Base chart: Wizard of Odds 4–8 decks, S17/H17. Surrender cells fall back to hit.
const usHard={
  5:H,6:H,7:H,8:H,
  9:'HDDDDHHHHH',
  10:'DDDDDDDDHH',
  11:'DDDDDDDDDH',
  12:'HHSSSHHHHH',
  13:'SSSSSHHHHH',14:'SSSSSHHHHH',15:'SSSSSHHHHH',16:'SSSSSHHHHH',
  17:S,18:S,19:S,20:S
};
for(const [total,actions] of Object.entries(usHard)){
  checkRow('usS17',hardHand(Number(total)),row(actions),'US S17 hard '+total);
  const h17=total==='11'?'DDDDDDDDDD':actions;
  checkRow('usH17',hardHand(Number(total)),row(h17),'US H17 hard '+total);
}
const usSoft={
  13:'HHHDDHHHHH',14:'HHHDDHHHHH',
  15:'HHDDDHHHHH',16:'HHDDDHHHHH',
  17:'HDDDDHHHHH',
  18:'SDDDDS SHHH'.replace(/ /g,''),
  19:S,20:S
};
for(const [total,actions] of Object.entries(usSoft)){
  checkRow('usS17',softHand(Number(total)),row(actions),'US S17 soft '+total);
  let h17=actions;
  if(total==='18')h17='DDDDDS SHHH'.replace(/ /g,'');
  if(total==='19')h17='SSSSDSSSSS';
  checkRow('usH17',softHand(Number(total)),row(h17),'US H17 soft '+total);
}
const usPairs={
  '2':'PPPPPPHHHH','3':'PPPPPPHHHH','4':'HHHPPHHHHH',
  '5':'DDDDDDDDHH','6':'PPPPPHHHHH','7':'PPPPPPHHHH',
  '8':'PPPPPPPPPP','9':'PPPPP SPPSS'.replace(/ /g,''),
  '10':S,'A':'PPPPPPPPPP'
};
for(const [rank,actions] of Object.entries(usPairs)){
  checkRow('usS17',pairHand(rank),row(actions),'US S17 pair '+rank);
  checkRow('usH17',pairHand(rank),row(actions),'US H17 pair '+rank);
}
assert.equal(E.dealerShouldHit([card('A'),card('6')],'usS17'),false);
assert.equal(E.dealerShouldHit([card('A'),card('6')],'usH17'),true);
console.log('Reference strategy matrices: all ENHC, US S17 and US H17 cases passed.');
