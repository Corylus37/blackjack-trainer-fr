const engine = (() => {
  'use strict';
  const SUITS = ['♠','♥','♦','♣'];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const hiLo = rank => ['2','3','4','5','6'].includes(rank) ? 1 : ['10','J','Q','K','A'].includes(rank) ? -1 : 0;
  const value = rank => rank === 'A' ? 11 : ['K','Q','J'].includes(rank) ? 10 : Number(rank);
  function total(cards) {
    let sum = cards.reduce((n,c) => n + value(c.r), 0);
    let aces = cards.filter(c => c.r === 'A').length;
    while (sum > 21 && aces-- > 0) sum -= 10;
    return sum;
  }
  const isSoft = cards => cards.some(c => c.r === 'A') && cards.reduce((n,c) => n + (c.r === 'A' ? 1 : value(c.r)),0) + 10 <= 21;
  const isNatural = hand => !hand.fromSplit && hand.cards.length === 2 && total(hand.cards) === 21;
  const rankValue = rank => rank === 'A' ? 11 : ['10','J','Q','K'].includes(rank) ? 10 : Number(rank);
  function shuffle(cards, random=Math.random) {
    for(let i=cards.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
    return cards;
  }
  function createShoe(random=Math.random) {
    const cards=[];
    for(let d=0;d<6;d++) for(const s of SUITS) for(const r of RANKS) cards.push({r,s});
    shuffle(cards,random);
    cards.splice(0,5);
    const cutAt=52+Math.floor(random()*27);
    cards.splice(cutAt,0,{cut:true});
    return cards;
  }
  // Basic strategy: six decks, dealer stands on soft 17, double after split, no surrender.
  function recommend(cards, dealerRank) {
    if(!cards?.length || !dealerRank) return null;
    const up = dealerRank==='A'?11:rankValue(dealerRank);
    const vals=cards.map(c=>rankValue(c.r));
    const pair=cards.length===2 && vals[0]===vals[1];
    const t=total(cards), soft=isSoft(cards);
    const d=(a,b)=>up>=a&&up<=b;
    if(pair) {
      const p=vals[0];
      if(p===11 || p===8) return 'split';
      if(p===10) return 'stand';
      if(p===9) return (d(2,6)||up===8||up===9)?'split':'stand';
      if(p===7) return d(2,7)?'split':'hit';
      if(p===6) return d(2,6)?'split':'hit';
      if(p===5) return d(2,9)?'double':'hit';
      if(p===4) return d(5,6)?'split':'hit';
      if(p===2||p===3) return d(2,7)?'split':'hit';
    }
    if(soft) {
      if(t===19) return up===6?'double':'stand';
      if(t>=20) return 'stand';
      if(t===18) return d(3,6)?'double':(up===2||up===7||up===8)?'stand':'hit';
      if(t===17) return d(3,6)?'double':'hit';
      if(t===15||t===16) return d(4,6)?'double':'hit';
      if(t===13||t===14) return d(5,6)?'double':'hit';
      return 'hit';
    }
    if(t>=17) return 'stand';
    if(t>=13) return d(2,6)?'stand':'hit';
    if(t===12) return d(4,6)?'stand':'hit';
    if(t===11) return 'double';
    if(t===10) return d(2,9)?'double':'hit';
    if(t===9) return d(3,6)?'double':'hit';
    return 'hit';
  }
  function dealerShouldHit(cards) { return total(cards)<17; }
  function nextActiveIndex(hands, active) {
    for(let step=1;step<=hands.length;step++){const index=(active+step)%hands.length;if(!hands[index].done)return index;}
    return -1;
  }
  function settle(hand,dealer) {
    const pt=total(hand.cards), dt=total(dealer);
    const pn=isNatural(hand), dn=dealer.length===2&&dt===21;
    if(pt>21) return 'lose';
    if(pn) return dn?'push':'blackjack';
    if(dn) return 'lose';
    if(dt>21||pt>dt) return 'win';
    if(pt<dt) return 'lose';
    return 'push';
  }
  return {SUITS,RANKS,hiLo,value,total,isSoft,isNatural,rankValue,shuffle,createShoe,recommend,dealerShouldHit,nextActiveIndex,settle};
})(); 
if(typeof module!=='undefined'&&module.exports) module.exports=engine;
if(typeof window!=='undefined') window.BJEngine=engine;
