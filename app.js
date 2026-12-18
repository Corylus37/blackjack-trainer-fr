(() => {
  const $ = id => document.getElementById(id);
  const SUITS = ['♠','♥','♦','♣'], RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const hiLo = r => ['2','3','4','5','6'].includes(r) ? 1 : ['10','J','Q','K','A'].includes(r) ? -1 : 0;
  const points = cards => {
    let total = cards.reduce((n,c) => n + (c.r==='A'?11:['K','Q','J'].includes(c.r)?10:Number(c.r)),0);
    let aces = cards.filter(c=>c.r==='A').length;
    while(total>21 && aces){total-=10;aces--;}
    return total;
  };
  const isNatural = hand => !hand.fromSplit && hand.cards.length===2 && points(hand.cards)===21;
  const shuffle = a => { for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
  let shoe=[], cutReached=false, runningCount=0, bankroll=1000, bet=10, round=null, active=0;
  let countStats={ok:0,bad:0,waiting:false};
  try { bankroll=Number(localStorage.getItem('bjfr-bankroll'))||1000; } catch {}
  function saveBankroll(){try{localStorage.setItem('bjfr-bankroll',String(bankroll));}catch{}}
  function newShoe(){
    shoe=[]; for(let d=0;d<6;d++) for(const s of SUITS) for(const r of RANKS) shoe.push({r,s});
    shuffle(shoe); shoe.splice(0,5); runningCount=0; cutReached=false;
    const remainingAtCut=52+Math.floor(Math.random()*27);
    shoe.splice(shoe.length-remainingAtCut,0,{cut:true});
    round=null; $('result').textContent='Nouveau sabot mélangé. Place ta mise.'; render();
  }
  function draw(){
    let c=shoe.pop();
    while(c&&c.cut){cutReached=true;c=shoe.pop();}
    if(!c)return null;
    runningCount+=hiLo(c.r); return c;
  }
  function totalCards(cards){return points(cards);}
  function cardHTML(c){
    return '<div class="playing-card '+(['♥','♦'].includes(c.s)?'red':'')+'"><span>'+c.r+'</span><span class="suit">'+c.s+'</span></div>';
  }
  function updateStats(){
    $('running-count').textContent=runningCount>0?'+'+runningCount:runningCount;
    $('shoe-left').textContent='Sabot : '+shoe.filter(c=>!c.cut).length+' cartes';
    $('decks-left').textContent=(shoe.filter(c=>!c.cut).length/52).toFixed(1).replace('.',',');
    $('bankroll').textContent=bankroll.toLocaleString('fr-FR');
    saveBankroll();
  }
  function current(){return round?.hands[active];}
  function rankValue(r){return ['10','J','Q','K'].includes(r)?10:r;}
  function render(){
    const dc=$('dealer-cards'),pc=$('player-cards'); dc.innerHTML='';pc.innerHTML='';
    if(round){
      round.dealer.forEach(c=>dc.innerHTML+=cardHTML(c));
      $('dealer-total').textContent='Total : '+totalCards(round.dealer);
      const h=current();
      if(h){h.cards.forEach(c=>pc.innerHTML+=cardHTML(c));$('player-total').textContent='Total : '+totalCards(h.cards);$('hand-index').textContent=round.hands.length>1?'· '+(active+1)+'/'+round.hands.length:'';}
      else {$('player-total').textContent='';$('hand-index').textContent='';}
    } else {$('dealer-total').textContent='';$('player-total').textContent='';$('hand-index').textContent='';}
    ['hit','stand','double','split','insure'].forEach(id=>$(id).disabled=true);
    const h=current(), playing=!!(round&&!round.done&&h&&!h.done);
    if(playing){
      $('hit').disabled=h.locked||totalCards(h.cards)>=21;
      $('stand').disabled=h.locked;
      $('double').disabled=h.locked||h.cards.length!==2||bankroll<h.bet;
      $('split').disabled=h.locked||h.cards.length!==2||rankValue(h.cards[0].r)!==rankValue(h.cards[1].r)||bankroll<h.bet||(h.cards[0].r==='A'&&round.hands.some(x=>x.fromAces));
      $('insure').disabled=!(round.insuranceOffer&&!round.insuranceTaken&&round.dealer[0].r==='A');
    }
    $('deal').disabled=!!(round&&!round.done);
    $('bet-down').disabled=!!(round&&!round.done);$('bet-up').disabled=!!(round&&!round.done);
    updateStats();
  }
  function deal(){
    if(round&&!round.done)return;
    if(cutReached||shoe.filter(c=>!c.cut).length<52)newShoe();
    bet=Math.min(bet,bankroll); if(bet<=0)return;
    bankroll-=bet;
    round={dealer:[],hands:[{cards:[],bet,done:false,locked:false,fromSplit:false,fromAces:false}],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false};
    const h=round.hands[0];
    // French dealing: one card to each hand, one to the dealer, then a second card to each hand.
    h.cards.push(draw()); round.dealer.push(draw()); h.cards.push(draw());
    active=0; round.insuranceOffer=round.dealer[0].r==='A';
    if(isNatural(h)){h.done=true;$('result').textContent='Blackjack naturel : paiement en attente du résultat de la banque.';playDealer();}
    else {$('result').textContent=round.insuranceOffer?'Le croupier montre un As : assurance possible.':'À toi de jouer.';render();}
  }
  function insure(){
    const h=current();
    if(!round||round.done||!round.insuranceOffer||round.insuranceTaken||bankroll<h.bet/2)return;
    round.insuranceTaken=true;round.insurance=h.bet/2;bankroll-=round.insurance;round.insuranceOffer=false;
    $('result').textContent='Assurance prise : elle gagne si la première carte tirée par le croupier vaut 10.';render();
  }
  function hit(){
    const h=current();if(!h||h.done||h.locked)return;round.insuranceOffer=false;
    const c=draw();if(!c){h.done=true;advance();return;}
    h.cards.push(c);const t=totalCards(h.cards);
    if(t>=21){h.done=true;$('result').textContent=t>21?'Dépassement : main perdante.':'21 atteint.';advance();}
    else $('result').textContent='Carte tirée. Total '+t+'.';
    render();
  }
  function stand(){const h=current();if(!h)return;round.insuranceOffer=false;h.done=true;$('result').textContent='Tu restes.';advance();render();}
  function doubleDown(){
    const h=current();if(!h||h.done||h.cards.length!==2||bankroll<h.bet)return;
    round.insuranceOffer=false;bankroll-=h.bet;h.bet*=2;const c=draw();if(c)h.cards.push(c);h.done=true;
    $('result').textContent='Mise doublée : une seule carte supplémentaire.';advance();render();
  }
  function splitPair(){
    const h=current();if(!h||h.cards.length!==2||rankValue(h.cards[0].r)!==rankValue(h.cards[1].r)||bankroll<h.bet)return;
    round.insuranceOffer=false;
    const aces=h.cards[0].r==='A';if(aces&&round.hands.some(x=>x.fromAces))return;
    bankroll-=h.bet;
    const secondCard=h.cards.pop();
    h.fromSplit=true;h.fromAces=aces;
    const firstDraw=draw();if(firstDraw)h.cards.push(firstDraw);
    const second={cards:[secondCard],bet:h.bet,done:false,locked:aces,fromSplit:true,fromAces:aces};
    const secondDraw=draw();if(secondDraw)second.cards.push(secondDraw);
    if(aces){h.done=true;second.done=true;}
    round.hands.splice(active+1,0,second);
    $('result').textContent=aces?'As séparés : une seule carte distribuée à chaque As.':'Paire séparée : joue chaque main séparément.';
    advance();render();
  }
  function advance(){
    if(round.hands.every(h=>h.done)){playDealer();return;}
    let i=active+1;while(i<round.hands.length&&round.hands[i].done)i++;
    if(i>=round.hands.length){playDealer();return;}active=i;
  }
  function playDealer(){
    round.insuranceOffer=false;
    // The dealer's second card is drawn only after every player hand is complete.
    const firstDealerDraw=draw();
    if(firstDealerDraw)round.dealer.push(firstDealerDraw);
    const dealerNatural=round.dealer.length===2&&totalCards(round.dealer)===21;
    if(round.insurance){
      if(dealerNatural){bankroll+=round.insurance*3;$('result').textContent='Blackjack du croupier : assurance gagnante, paiement 2:1.';}
      else $('result').textContent='Pas de blackjack du croupier : assurance perdue.';
    }
    while(!dealerNatural&&totalCards(round.dealer)<17){
      const c=draw();if(!c)break;round.dealer.push(c);
    }
    const dealerTotal=totalCards(round.dealer);let returned=0;
    for(const h of round.hands){
      const playerTotal=totalCards(h.cards);
      if(playerTotal>21)continue;
      if(isNatural(h)){returned+=h.bet*(dealerNatural?1:2.5);continue;}
      if(dealerTotal>21||playerTotal>dealerTotal)returned+=h.bet*2;
      else if(playerTotal===dealerTotal)returned+=h.bet;
    }
    bankroll+=returned;round.done=true;
    $('result').textContent='Croupier : '+dealerTotal+'. Résultat des mains réglé.'+(cutReached?' Sabot terminé : nouveau sabot au prochain coup.':'');
    render();
  }
  function changeBet(delta){if(round&&!round.done)return;bet=Math.max(1,Math.min(500,bet+delta,bankroll));$('bet-value').textContent=bet;}
  function tab(name){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===name));}
  document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
  $('new-shoe').onclick=newShoe;$('deal').onclick=deal;$('hit').onclick=hit;$('stand').onclick=stand;$('double').onclick=doubleDown;$('split').onclick=splitPair;$('insure').onclick=insure;
  $('bet-down').onclick=()=>changeBet(-5);$('bet-up').onclick=()=>changeBet(5);
  function nextCount(){
    const r=RANKS[Math.floor(Math.random()*RANKS.length)],s=SUITS[Math.floor(Math.random()*4)];
    $('count-card').textContent=r+s;$('count-card').style.color=['♥','♦'].includes(s)?'#b43e39':'#202720';
    $('count-prompt').textContent='Quelle est la valeur Hi-Lo de cette carte ?';$('count-feedback').textContent='';$('next-count').textContent='Carte suivante';countStats.waiting=true;
  }
  $('next-count').onclick=nextCount;
  document.querySelectorAll('.count-options button').forEach(b=>b.onclick=()=>{
    if(!countStats.waiting)return;
    const rank=$('count-card').textContent.slice(0,-1),answer=hiLo(rank),given=Number(b.dataset.value);
    if(given===answer){countStats.ok++;$('count-feedback').textContent='Exact !';$('count-feedback').style.color='#9dd3a9';}
    else{countStats.bad++;$('count-feedback').textContent='La bonne réponse était '+(answer>0?'+':'')+answer;$('count-feedback').style.color='#e39a8f';}
    $('count-correct').textContent=countStats.ok;$('count-errors').textContent=countStats.bad;
    $('count-accuracy').textContent=Math.round(100*countStats.ok/(countStats.ok+countStats.bad))+'%';countStats.waiting=false;
  });
  newShoe();$('bet-value').textContent=bet;
  if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();