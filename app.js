(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const E = window.BJEngine;
  const SUITS = E.SUITS, RANKS = E.RANKS;
  const STORE = 'bjfr-progress-v1';
  const now = new Date();
  const today = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  let progress = {xp:0, hands:0, wins:0, losses:0, pushes:0, streak:0, bestStreak:0, lastDay:'', dailyHands:0, dailyDate:today, countOK:0, countBad:0, strategyOK:0, strategyTotal:0, academyOK:0, academyTotal:0, dailyRewardDate:''};
  try { progress = {...progress, ...JSON.parse(localStorage.getItem(STORE)||'{}')}; } catch {}
  const progressCounters=['xp','hands','wins','losses','pushes','streak','bestStreak','dailyHands','countOK','countBad','strategyOK','strategyTotal','academyOK','academyTotal'];
  for(const key of progressCounters)if(!Number.isSafeInteger(progress[key])||progress[key]<0)progress[key]=0;
  for(const key of ['lastDay','dailyDate','dailyRewardDate'])if(typeof progress[key]!=='string')progress[key]='';
  if(progress.dailyDate!==today){progress.dailyDate=today;progress.dailyHands=0;}
  const save = () => { try { localStorage.setItem(STORE,JSON.stringify(progress)); } catch {} };
  let shoe=[], cutReached=false, runningCount=0, bankroll=1000, bet=10, round=null, active=0;
  let ruleProfile='france';
  try { const saved=localStorage.getItem('bjfr-rule-profile'); if(E.PROFILES[saved])ruleProfile=saved; } catch {}
  let selectedDecks=6;
  const DECK_OPTIONS=[1,2,4,6,8];
  try { const saved=Number(localStorage.getItem('bjfr-deck-count')); if(DECK_OPTIONS.includes(saved))selectedDecks=saved; } catch {}
  let selectedBlackjackPayout=1.5;
  try { const saved=Number(localStorage.getItem('bjfr-blackjack-payout')); if([1.5,1.2].includes(saved))selectedBlackjackPayout=saved; } catch {}
  E.setBlackjackPayout(selectedBlackjackPayout);
  let selectedDoubleAfterSplit=true;
  try { const saved=localStorage.getItem('bjfr-double-after-split'); if(saved==='true'||saved==='false')selectedDoubleAfterSplit=saved==='true'; } catch {}
  E.setDoubleAfterSplit(selectedDoubleAfterSplit);
  let selectedDoubleMode='any-two';
  try { const saved=localStorage.getItem('bjfr-double-mode'); if(['any-two','hard-9-11','hard-10-11'].includes(saved))selectedDoubleMode=saved; } catch {}
  E.setDoubleMode(selectedDoubleMode);
  let selectedMaxSplitHands=4;
  try { const saved=Number(localStorage.getItem('bjfr-max-split-hands')); if([2,3,4].includes(saved))selectedMaxSplitHands=saved; } catch {}
  E.setMaxSplitHands(selectedMaxSplitHands);
  let selectedResplitAces=false;
  try { const saved=localStorage.getItem('bjfr-resplit-aces'); if(saved==='true'||saved==='false')selectedResplitAces=saved==='true'; } catch {}
  E.setResplitAces(selectedResplitAces);
  let selectedSplitAcesOneCard=true;
  try { const saved=localStorage.getItem('bjfr-split-aces-one-card'); if(saved==='true'||saved==='false')selectedSplitAcesOneCard=saved==='true'; } catch {}
  E.setSplitAcesOneCard(selectedSplitAcesOneCard);
  let selectedSurrender=false;
  try { const saved=localStorage.getItem('bjfr-late-surrender'); if(saved==='true'||saved==='false')selectedSurrender=saved==='true'; } catch {}
  E.setSurrender(selectedSurrender);
  let advancedStrategy=false;
  try { advancedStrategy=localStorage.getItem('bjfr-advanced-strategy')==='true'; } catch {}
  let savedSession=null;
  try { savedSession=JSON.parse(localStorage.getItem('bjfr-session-v1')||'null'); } catch {}
  let countCard=null, countWaiting=false, sequence=[], sequenceIndex=0, sequenceAnswer=0, sequenceActive=false;
  try { const saved=localStorage.getItem('bjfr-bankroll'); if(saved!==null&&Number.isFinite(Number(saved))&&Number(saved)>=0)bankroll=Number(saved); } catch {}
  function validSession(session){
    const validCard=(card,allowCut=false)=>{
      if(!card||typeof card!=='object'||Array.isArray(card))return false;
      if(card.cut===true)return allowCut&&Object.keys(card).length===1;
      return RANKS.includes(card.r)&&SUITS.includes(card.s)&&card.cut!==true;
    };
    if(!session||typeof session!=='object'||!Array.isArray(session.shoe)||!session.shoe.length||!session.shoe.every(card=>validCard(card,true)))return false;
    if(typeof session.cutReached!=='boolean'||!Number.isSafeInteger(session.runningCount)||!Number.isFinite(session.bet)||session.bet<=0||session.bet>500)return false;
    const cutCards=session.shoe.filter(card=>card.cut===true).length;
    if(cutCards!==(session.cutReached?0:1))return false;
    if(!Number.isInteger(session.active)||session.active<0)return false;
    if(session.profileId!==undefined&&!E.PROFILES[session.profileId])return false;
    if(session.decks!==undefined&&![1,2,4,6,8].includes(session.decks))return false;
    if(session.blackjackPayout!==undefined&&![1.5,1.2].includes(Number(session.blackjackPayout)))return false;
    if(session.doubleAfterSplit!==undefined&&typeof session.doubleAfterSplit!=='boolean')return false;
    if(session.doubleMode!==undefined&&!['any-two','hard-9-11','hard-10-11'].includes(session.doubleMode))return false;
    if(session.maxSplitHands!==undefined&&![2,3,4].includes(session.maxSplitHands))return false;
    if(session.resplitAces!==undefined&&typeof session.resplitAces!=='boolean')return false;
    if(session.splitAcesOneCard!==undefined&&typeof session.splitAcesOneCard!=='boolean')return false;
    if(session.surrender!==undefined&&typeof session.surrender!=='boolean')return false;
    const round=session.round;
    if(round===undefined||round===null){
      if(session.active!==0)return false;
    }else{
      if(!round||typeof round!=='object'||!Array.isArray(round.dealer)||!round.dealer.length||!round.dealer.every(card=>validCard(card))||!Array.isArray(round.hands)||!round.hands.length)return false;
      if(session.active>=round.hands.length||round.hands.length>(session.maxSplitHands??4))return false;
      if(!round.hands.every(hand=>hand&&Array.isArray(hand.cards)&&hand.cards.length>0&&hand.cards.every(card=>validCard(card))&&Number.isFinite(hand.bet)&&hand.bet>0&&typeof hand.done==='boolean'&&(hand.surrendered===undefined||typeof hand.surrendered==='boolean')&&(hand.locked===undefined||typeof hand.locked==='boolean')&&(hand.fromSplit===undefined||typeof hand.fromSplit==='boolean')&&(hand.fromAces===undefined||typeof hand.fromAces==='boolean')))return false;
      if(round.hands.some(hand=>(hand.fromAces&&!hand.fromSplit)||(hand.locked&&(!hand.fromSplit||!hand.fromAces||session.splitAcesOneCard===false||hand.cards.length!==2))||(hand.locked&&!hand.done&&!(session.resplitAces===true&&hand.cards.every(card=>card.r==='A')))))return false;
      if(round.dealerHole!==null&&round.dealerHole!==undefined&&!validCard(round.dealerHole))return false;
      const profile=E.PROFILES[session.profileId||ruleProfile]||E.PROFILES.france;
      if(profile.holeCard&&!round.done&&!round.dealerHole)return false;
      if(round.dealerHole&&(profile.noHoleCard||round.dealer.length!==1||round.done===true))return false;
      if(round.done!==undefined&&typeof round.done!=='boolean')return false;
      if(round.done&&!round.hands.every(hand=>hand.done))return false;
      if(round.done!==true&&round.hands[session.active].done)return false;
      if(round.hands.some(hand=>hand.surrendered)&&(!round.done||round.hands.length!==1||round.hands[0].surrendered!==true||!round.hands[0].done||round.hands[0].fromSplit||round.hands[0].cards.length!==2||session.surrender!==true))return false;
      for(const key of ['insuranceOffer','insuranceTaken'])if(round[key]!==undefined&&typeof round[key]!=='boolean')return false;
      if(round.insurance!==undefined&&(!Number.isFinite(round.insurance)||round.insurance<0||round.insurance>round.hands[0].bet/2))return false;
      if(round.insurance>0&&!round.insuranceTaken)return false;
      if(round.insuranceTaken&&profile.noHoleCard&&!(round.insurance>0))return false;
      if(round.insuranceTaken&&profile.holeCard&&!round.done&&(round.insurance!==0||!round.dealerHole||E.total([...round.dealer,round.dealerHole])===21))return false;
      if(round.insuranceOffer&&(round.done===true||round.dealer[0]?.r!=='A'||round.insuranceTaken||round.insurance>0))return false;
    }
    const knownCards=[
      ...session.shoe.filter(card=>!card.cut),
      ...(round?.dealer||[]),
      ...(round?.dealerHole?[round.dealerHole]:[]),
      ...(round?.hands||[]).flatMap(hand=>hand.cards)
    ];
    const decks=session.decks??6;
    const cardCopies=new Map();
    for(const card of knownCards){
      const identity=card.r+'|'+card.s;
      const copies=(cardCopies.get(identity)||0)+1;
      if(copies>decks)return false;
      cardCopies.set(identity,copies);
    }
    if(knownCards.length>decks*52-5)return false;
    return true;
  }
  const numberLocale=()=>({fr:'fr-FR',en:'en-US',es:'es-ES'}[window.BJFR_I18N?.language]||'fr-FR');
  const formatNumber=(value,options={})=>Number(value).toLocaleString(numberLocale(),options);
  const money=n=>formatNumber(Number(n.toFixed(2)),{maximumFractionDigits:2});
  const current=()=>round?.hands[active];
  const cardsLeft=()=>{
    if(cutReached)return shoe.filter(c=>!c.cut).length+(round?.dealerHole?1:0);
    const marker=shoe.findIndex(c=>c.cut);
    return (marker>=0?shoe.length-marker-1:shoe.length)+(round?.dealerHole?1:0);
  };
  const cardsAvailableForPlayer=()=>Math.max(0,cardsLeft()-(round?.dealerHole?1:0));
  function canResplitAceHand(hand,handCount=round?.hands.length||0){
    return !!hand&&E.canResplitAces(hand.cards,handCount,ruleProfile,cardsAvailableForPlayer());
  }
  function normalizeLockedAceHands(){
    if(!round)return;
    for(const hand of round.hands){
      if(hand.locked&&hand.cards.length===2&&hand.cards.every(card=>card.r==='A')&&!canResplitAceHand(hand))hand.done=true;
    }
  }
  function draw(){
    let c=shoe.pop();
    while(c&&c.cut){cutReached=true;c=shoe.pop();}
    if(!c)return null;
    runningCount+=E.hiLo(c.r);
    return c;
  }
  function drawHidden(){
    let c=shoe.pop();
    while(c&&c.cut){cutReached=true;c=shoe.pop();}
    return c||null;
  }
  function revealDealerHole(){
    if(!round?.dealerHole)return;
    round.dealer.push(round.dealerHole);runningCount+=E.hiLo(round.dealerHole.r);round.dealerHole=null;
  }
  function dealerHasNatural(){return !!(round?.dealerHole&&round.dealer.length===1&&E.total([...round.dealer,round.dealerHole])===21);}
  function cardHTML(c){return '<div class="playing-card '+(['♥','♦'].includes(c.s)?'red':'')+'"><span>'+c.r+'</span><span class="suit">'+c.s+'</span></div>';}
  function showResult(message,kind=''){ $('result').textContent=message; $('result').dataset.kind=kind; }
  function persist(){try{localStorage.setItem('bjfr-bankroll',String(bankroll));localStorage.setItem('bjfr-session-v1',JSON.stringify({shoe,cutReached,runningCount,bet,round,active,profileId:ruleProfile,decks:selectedDecks,blackjackPayout:selectedBlackjackPayout,doubleAfterSplit:selectedDoubleAfterSplit,doubleMode:selectedDoubleMode,maxSplitHands:selectedMaxSplitHands,resplitAces:selectedResplitAces,splitAcesOneCard:selectedSplitAcesOneCard,surrender:selectedSurrender}));}catch{}save();}
  function updateProgress(){
    $('xp-value').textContent=progress.xp;
    const level=1+Math.floor(progress.xp/100);
    $('level-label').textContent=window.BJFR_I18N.t('Niveau')+' '+level+' · '+window.BJFR_I18N.t(level<3?'Apprenti':level<6?'Joueur attentif':level<10?'Stratège':'Maître du sabot');
    $('streak-value').textContent=progress.streak;
    $('hands-value').textContent=progress.hands;
    const dailyCompleted=Math.min(progress.dailyHands,5);
    $('daily-progress').textContent=dailyCompleted+' / 5 '+window.BJFR_I18N.t('mains');
    $('daily-bar').style.width=(dailyCompleted/5*100)+'%';
    $('daily-bar').setAttribute('aria-valuenow',String(dailyCompleted));
    $('count-correct').textContent=progress.countOK;
    $('count-errors').textContent=progress.countBad;
    const attempts=progress.countOK+progress.countBad;
    $('count-accuracy').textContent=attempts?Math.round(progress.countOK/attempts*100)+'%':'—';
    $('strategy-table-accuracy').textContent=progress.strategyTotal?Math.round(progress.strategyOK/progress.strategyTotal*100)+'%':'—';
    $('academy-accuracy').textContent=progress.academyTotal?Math.round(progress.academyOK/progress.academyTotal*100)+'%':'—';
    $('academy-correct').textContent=progress.academyOK;$('academy-total').textContent=progress.academyTotal;
    $('wins-value').textContent=progress.wins;
    $('losses-value').textContent=progress.losses;
  }
  let renderedLanguage=window.BJFR_I18N?.language||'fr';
  window.BJFR_I18N?.subscribe?.(language=>{if(language!==renderedLanguage){renderedLanguage=language;render();}});
  function updateStats(){
    $('running-count').textContent=runningCount>0?'+'+runningCount:runningCount;
    const unseenCards=cardsLeft();
    $('shoe-left').textContent=(cutReached?'Réserve : ':'Avant coupe : ')+unseenCards+' cartes';
    $('decks-left').textContent=formatNumber(unseenCards/52,{minimumFractionDigits:1,maximumFractionDigits:1});
    const tc=unseenCards>0?runningCount/(unseenCards/52):null;
    $('true-count').textContent=tc===null?'—':(tc>0?'+':'')+formatNumber(tc,{minimumFractionDigits:1,maximumFractionDigits:1});
    $('bankroll').textContent=money(bankroll);
    persist(); updateProgress();
  }
  function newShoe(){
    if(round&&!round.done){showResult('Termine cette manche avant de mélanger un nouveau sabot.');return;}
    shoe=E.createShoe(Math.random,selectedDecks);runningCount=0;cutReached=false;round=null;active=0;
    showResult('Sabot mélangé. Prêt pour une nouvelle manche.');render();
  }
  function activeAdvice(hand){
    if(!hand||!round?.dealer[0])return null;
    if(hand.fromAces&&hand.cards.length===2&&hand.cards.every(card=>card.r==='A')){
      if(selectedResplitAces){
        if(!canResplitAceHand(hand))return {action:null,source:round.hands.length>=selectedMaxSplitHands?'split-limit':'resplit-aces-unavailable'};
        if(advancedStrategy){
          const tableState=round.hands.map(item=>({cards:item.cards,bet:item.bet,done:item.done,locked:item.locked,fromSplit:item.fromSplit,fromAces:item.fromAces}));
          const tableAdvice=E.getProfile(ruleProfile).holeCard?E.recommendHoleCardTableComposition(tableState,active,round.dealer[0].r,shoe.filter(c=>!c.cut),round.dealerHole,ruleProfile):E.recommendTableComposition(tableState,active,round.dealer[0].r,shoe.filter(c=>!c.cut),ruleProfile);
          if(tableAdvice?.source==='table-split-composition')return {...tableAdvice,baseAction:'split'};
          if(tableAdvice?.source==='table-split-cap')return {action:'split',source:'table-split-cap',baseAction:'split'};
        }
        return {action:'split',source:'resplit-aces-rule'};
      }
      if(selectedSplitAcesOneCard)return {action:null,source:'resplit-aces-disabled'};
      if(!advancedStrategy)return {action:'hit',source:'split-aces-playable'};
    }
    const baseAction=E.recommend(hand.cards,round.dealer[0].r,ruleProfile,hand.fromSplit);
    if(baseAction==='split'&&round.hands.length>=selectedMaxSplitHands)return {action:null,source:'split-limit',baseAction};
    if(!advancedStrategy)return {action:baseAction,source:'basic',baseAction};
    const allowSurrender=selectedSurrender&&!round.insuranceOffer&&(!E.getProfile(ruleProfile).noHoleCard||round.dealer[0]?.r!=='A')&&round.hands.length===1&&!hand.fromSplit&&hand.cards.length===2&&!E.canSplit(hand.cards,ruleProfile);
    if(hand.fromSplit&&(E.getProfile(ruleProfile).holeCard||(hand.cards.length===2&&hand.cards.every(card=>card.r!=='A')&&E.canSplit(hand.cards,ruleProfile)))){
      const tableState=round.hands.map(item=>({cards:item.cards,bet:item.bet,done:item.done,locked:item.locked,fromSplit:item.fromSplit,fromAces:item.fromAces}));
      const tableAdvice=E.getProfile(ruleProfile).holeCard?E.recommendHoleCardTableComposition(tableState,active,round.dealer[0].r,shoe.filter(c=>!c.cut),round.dealerHole,ruleProfile):E.recommendTableComposition(tableState,active,round.dealer[0].r,shoe.filter(c=>!c.cut),ruleProfile);
      if(tableAdvice?.source==='table-split-composition')return {...tableAdvice,baseAction};
      if(tableAdvice?.source==='table-split-cap')return {action:baseAction,source:'table-split-cap',baseAction};
    }
    const composition=E.recommendComposition(hand.cards,round.dealer[0].r,shoe.filter(c=>!c.cut),ruleProfile,hand.fromSplit,E.getProfile(ruleProfile).holeCard?round.dealerHole:null,allowSurrender);
    const advice=composition?{...composition,baseAction}: {action:baseAction,source:'basic',baseAction};
    if(advice.action==='split'&&round.hands.length>=selectedMaxSplitHands)return {...advice,action:null,source:'split-limit'};
    return advice;
  }
  function render(){
    const dc=$('dealer-cards'),pc=$('player-cards');dc.innerHTML='';pc.innerHTML='';
    if(round){
      round.dealer.forEach(c=>dc.innerHTML+=cardHTML(c));
      $('dealer-total').textContent=round.dealer.length?'Total : '+E.total(round.dealer):'';
      const h=current();
      if(h){h.cards.forEach(c=>pc.innerHTML+=cardHTML(c));$('player-total').textContent='Total : '+E.total(h.cards);$('hand-index').textContent=round.hands.length>1?'· '+(active+1)+'/'+round.hands.length:'';}
      else {$('player-total').textContent='';$('hand-index').textContent='';}
    }else{$('dealer-total').textContent='';$('player-total').textContent='';$('hand-index').textContent='';}
    const h=current(),playing=!!(round&&!round.done&&h&&!h.done);
    ['hit','stand','double','split','insure','decline-insurance'].forEach(id=>$(id).disabled=true);
    if(playing){
      $('hit').disabled=h.locked||E.total(h.cards)>=21;
      $('stand').disabled=h.locked;
      $('double').disabled=h.locked||!E.canDouble(h.cards,ruleProfile,h.fromSplit)||E.total(h.cards)>=21||bankroll<h.bet;
      const resplitAcePair=h.fromAces&&h.cards.length===2&&h.cards.every(card=>card.r==='A');
      $('split').disabled=(h.locked&&!(selectedResplitAces&&resplitAcePair))||!E.canSplit(h.cards,ruleProfile)||bankroll<h.bet||round.hands.length>=selectedMaxSplitHands||(resplitAcePair&&!canResplitAceHand(h));
    }
    $('insure').disabled=!(round&&!round.done&&round.insuranceOffer&&!round.insuranceTaken&&bankroll>=round.hands[0].bet/2);
    $('decline-insurance').disabled=!(round&&!round.done&&round.insuranceOffer&&!round.insuranceTaken);
    $('surrender').disabled=!(playing&&selectedSurrender&&(E.getProfile(ruleProfile).holeCard||E.getProfile(ruleProfile).noHoleCard)&&(!E.getProfile(ruleProfile).noHoleCard||round.dealer[0]?.r!=='A')&&!round.insuranceOffer&&round.hands.length===1&&!h.fromSplit&&h.cards.length===2&&!h.locked);
    $('deal').disabled=!!(round&&!round.done);
    $('new-shoe').disabled=!!(round&&!round.done);
    $('reset-bankroll').disabled=!!(round&&!round.done);
    $('bet-down').disabled=!!(round&&!round.done);$('bet-up').disabled=!!(round&&!round.done);
    const advice=playing?activeAdvice(h):null;
    const suggested=advice?.action;
    const available=suggested==='double'&&$('double').disabled?'hit':suggested==='split'&&$('split').disabled?'hit':suggested==='surrender'&&$('surrender').disabled?(advice?.baseAction||'hit'):suggested;
    const names={hit:'TIRER',stand:'RESTER',double:'DOUBLER',split:'SÉPARER',surrender:'ABANDONNER'};
    $('strategy-advice').textContent=available?'Conseil : '+names[available]:'Distribue une main pour recevoir un conseil.';
    const actionNames={hit:'tirer',stand:'rester',double:'doubler',split:'séparer',surrender:'abandonner'};
    $('strategy-detail').textContent=available?(advancedStrategy?(advice.source==='composition'?(advice.action!==advice.baseAction?'Conseil modifié : la composition du sabot favorise « '+actionNames[available]+' » plutôt que « '+actionNames[advice.baseAction]+' » en stratégie classique.':'Calcul exact selon les cartes restantes : « '+actionNames[available]+' ».'):advice.source==='split-composition'?'EV de la séparation calculée sur sabot fini : le profil sélectionné, le peek et les règles de tirage et de re-séparation des As sont pris en compte.':advice.source==='table-split-composition'?'EV de re-séparation calculée sur l’état complet de la table : toutes les mains partagent le même sabot et le règlement unique du croupier ; la carte fermée reste latente si le profil en utilise une.':advice.source==='table-split-cap'?'Calcul exact de la table arrêté à la limite de calcul ; aucune EV partielle affichée, conseil de référence conservé.':advice.source==='split-cap'?'Calcul exact des splits arrêté à la limite de calcul ; aucune EV partielle affichée, tableau de référence conservé.':advice.source==='profile-chart-only'?'La carte fermée n’est pas disponible dans cet état ; seul le conseil du tableau de référence est affiché.':advice.action==='split'?'Paire à séparer : le tableau de référence suggère cette action. L’EV exacte du split n’est disponible que lorsque le solveur du profil sélectionné termine dans son périmètre ; vérifie les valeurs EV affichées ci-dessous.':'Paire : la recommandation vient du tableau de référence six jeux. Le calcul exact des actions sur cette paire peut être indisponible pour cette configuration ou dépasser la limite de calcul ; aucune EV partielle n’est alors affichée.'):'Conseil pédagogique pour '+E.getProfile(ruleProfile).name+'. '+(selectedDecks===6?'':'Attention : le tableau classique est une référence six jeux, pas une stratégie recalculée pour ce nombre de jeux.')):'Configuration : '+selectedDecks+(selectedDecks===1?' jeu':' jeux')+' · règles de la variante sélectionnée.';
    if(selectedBlackjackPayout!==1.5&&(!advancedStrategy||advice?.source==='basic-pair'||advice?.source==='profile-chart-only'))$('strategy-detail').textContent+=' Le tableau de stratégie de base reste une référence 3:2 ; active le mode avancé pour comparer les EV avec le paiement sélectionné.';
    if(!selectedDoubleAfterSplit&&(!advancedStrategy||advice?.source==='basic-pair'))$('strategy-detail').textContent+=' Le tableau de stratégie de base est une référence avec DAS ; le mode avancé tient compte de l’absence de DAS pour les doubles après partage.';
    if(advice?.source==='split-limit')$('strategy-detail').textContent='La limite de '+selectedMaxSplitHands+' mains après partage est atteinte : aucune re-séparation supplémentaire n’est autorisée.';
     else if(advice?.source==='resplit-aces-disabled')$('strategy-detail').textContent='Re-séparation des As désactivée : cette paire ne peut pas être re-séparée.';
     else if(advice?.source==='resplit-aces-rule')$('strategy-detail').textContent='Re-séparation des As autorisée : l’EV de cette décision n’est pas calculée.';
     else if(advice?.source==='split-aces-playable')$('strategy-detail').textContent='Les As séparés peuvent être joués normalement ; la re-séparation reste désactivée.';
    else if(selectedMaxSplitHands<4&&(!advancedStrategy||advice?.source==='basic-pair'))$('strategy-detail').textContent+=' Le tableau de base ne couvre pas toutes les limites de partage ; certaines configurations conservent le conseil de référence sans EV exacte.';
    const evBox=$('strategy-ev-values');
    if(advancedStrategy&&round?.insuranceOffer&&round.dealer?.[0]?.r==='A'){
      if(E.getProfile(ruleProfile).noHoleCard){
        const insuranceAdvice=advice||E.recommendComposition(round.hands[0].cards,'A',shoe.filter(card=>!card.cut),ruleProfile,false,null,false);
        const probability=insuranceAdvice?.insuranceProbability;
        if(Number.isFinite(probability)&&(insuranceAdvice.source==='composition'||insuranceAdvice.source==='split-composition')){
          const pct=formatNumber(probability*100,{minimumFractionDigits:2,maximumFractionDigits:2});
          const ev=(3*probability-1)/2;
          const formatted=(ev>0?'+':'')+formatNumber(ev,{minimumFractionDigits:3,maximumFractionDigits:3});
          const template='Assurance — probabilité de blackjack du croupier selon la politique optimale de la main principale : {pct} %. EV nette par mise initiale : {ev} unité(s) de mise.';
          evBox.hidden=false;evBox.textContent=(window.BJFR_I18N?.t(template)||template).replace('{pct}',pct).replace('{ev}',formatted);
        }else{
          const message='Assurance — EV exacte indisponible : aucune politique ENHC complète n’a été calculée pour cette main (plafond de calcul ou stratégie de référence).';
          evBox.hidden=false;evBox.textContent=window.BJFR_I18N?.t(message)||message;
        }
      }else{
        const unseen=shoe.filter(card=>!card.cut);
        const insurance=E.insuranceEV(unseen,round.dealerHole);
        if(insurance){
          const pct=formatNumber(insurance.probability*100,{minimumFractionDigits:2,maximumFractionDigits:2}),ev=insurance.evPerInitialBet,formatted=(ev>0?'+':'')+formatNumber(ev,{minimumFractionDigits:3,maximumFractionDigits:3});
          evBox.hidden=false;
          evBox.textContent=(window.BJFR_I18N?.t('Assurance — probabilité de blackjack du croupier : ')||'Assurance — probabilité de blackjack du croupier : ')+pct+(window.BJFR_I18N?.t(' %. EV nette par mise initiale : ')||' %. EV nette par mise initiale : ')+formatted+(window.BJFR_I18N?.t(' unité(s) de mise.')||' unité(s) de mise.');
        }else {evBox.hidden=true;evBox.textContent='';}
      }
    }
    else if(advancedStrategy&&(advice?.source==='composition'||advice?.source==='split-composition'||advice?.source==='table-split-composition')&&advice.values){const fmt=n=>(n>0?'+':'')+formatNumber(n,{minimumFractionDigits:3,maximumFractionDigits:3}),surrenderEV=Number.isFinite(advice.values.surrender)?' · Abandonner '+fmt(advice.values.surrender):'',splitEV=Number.isFinite(advice.values.split)?' · Séparer '+fmt(advice.values.split):'';evBox.hidden=false;evBox.textContent=advice.values.hit===null&&Number.isFinite(advice.values.split)?'EV nette par mise initiale — Re-séparer '+fmt(advice.values.split)+'.':advice.values.hit===null?'Blackjack naturel — EV nette : '+fmt(advice.values.stand)+' unité(s) de mise initiale.':'EV nette par mise initiale — Rester '+fmt(advice.values.stand)+' · Tirer '+fmt(advice.values.hit)+' · Doubler '+(advice.values.double===null?'non autorisé':fmt(advice.values.double))+splitEV+surrenderEV+'.';}
    else if(advancedStrategy&&(advice?.source==='split-cap'||advice?.source==='table-split-cap')){evBox.hidden=false;evBox.textContent='Calcul exact des splits arrêté à la limite de calcul : aucune EV partielle affichée. Le tableau de référence est conservé.';}
    else if(advancedStrategy&&advice?.source==='resplit-aces-rule'){evBox.hidden=false;evBox.textContent='Re-séparation des As autorisée : l’EV de cette décision n’est pas calculée.';}
     else if(advancedStrategy&&advice?.source==='basic-pair'){evBox.hidden=false;evBox.textContent=advice.action==='split'?'EV exacte du partage indisponible pour cette situation ; le conseil suit le tableau de référence. Aucune EV partielle n’est affichée.':'Paire : le conseil suit le tableau de référence six jeux ; les EV exactes des actions ne sont pas disponibles pour cette situation.';}
    else {evBox.hidden=true;evBox.textContent='';}
    if(playing&&!$('surrender').disabled){if(!advancedStrategy)$('strategy-detail').textContent+=' Le tableau classique ne compare pas l’abandon tardif ; le mode avancé le compare lorsque cette main initiale y est admissible.';else if(advice?.source==='profile-chart-only')$('strategy-detail').textContent+=' La carte fermée n’est pas disponible dans cet état ; seul le conseil du tableau de référence est affiché.';}
    $('strategy-mode-toggle').textContent='Mode avancé : '+(advancedStrategy?'activé':'désactivé');
    const profile=E.getProfile(ruleProfile),payoutLabel=selectedBlackjackPayout===1.5?'3:2':'6:5';
    const translate=window.BJFR_I18N?.t||((value)=>value);
    const formatProfile=window.BJFR_I18N?.formatProfileMessage||((key,values)=>Object.entries(values).reduce((out,[name,value])=>out.replaceAll('{'+name+'}',String(value)),key));
    const profileLabel=key=>formatProfile(key,{});
    const doubleModeLabels={'any-two':'Sur les deux premières cartes','hard-9-11':'Totaux durs 9–11','hard-10-11':'Totaux durs 10–11'};
    const yesNo=value=>translate(value?'Oui':'Non');
    const profileValues={
      decks:selectedDecks,
      soft17:profile.dealerSoft17==='stand'?'S17':'H17',
      holeCard:profileLabel(profile.noHoleCard?'profile.holeCard.enhc':'profile.holeCard.peek'),
      splitMode:profileLabel(profile.splitByValue?'profile.split.sameValue':'profile.split.sameRank'),
      payout:payoutLabel,
      das:yesNo(selectedDoubleAfterSplit),
      splitLimit:selectedMaxSplitHands,
      resplitAces:yesNo(selectedResplitAces),
      splitAces:profileLabel(selectedSplitAcesOneCard?'profile.splitAces.oneCard':'profile.splitAces.playable'),
      doubleMode:translate(doubleModeLabels[selectedDoubleMode]),
      surrender:yesNo(selectedSurrender)
    };
    const profileKey='profile.description.'+ruleProfile;
    let profileText=formatProfile(profileKey,profileValues);
    if(ruleProfile==='france'&&selectedDecks!==6)profileText+=' '+profileLabel('profile.notice.customDecks');
    if(ruleProfile==='france'&&selectedBlackjackPayout!==1.5)profileText+=' '+profileLabel('profile.notice.frenchPayout');
    if(ruleProfile==='france'&&!selectedDoubleAfterSplit)profileText+=' '+profileLabel('profile.notice.frenchDAS');
    if(ruleProfile==='france'&&selectedMaxSplitHands!==4)profileText+=' '+profileLabel('profile.notice.frenchSplitLimit');
    if(ruleProfile==='france'&&selectedResplitAces)profileText+=' '+profileLabel('profile.notice.frenchResplitAces');
    if(ruleProfile==='france'&&!selectedSplitAcesOneCard)profileText+=' '+profileLabel('profile.notice.frenchSplitAces');
    if(selectedSurrender&&profile.noHoleCard)profileText+=' '+profileLabel('profile.notice.enhcSurrender');
    const profileName=profileLabel('profile.name.'+ruleProfile);
    $('profile-badge').textContent=formatProfile('profile.badge',{profile:profileName,decks:selectedDecks,deckUnit:profileLabel(selectedDecks===1?'profile.deckUnit.one':'profile.deckUnit.many'),payout:payoutLabel,das:yesNo(selectedDoubleAfterSplit),splitLimit:selectedMaxSplitHands,resplitAces:yesNo(selectedResplitAces),doubleMode:profileLabel({'any-two':'profile.doubleMode.anyTwo','hard-9-11':'profile.doubleMode.hard9to11','hard-10-11':'profile.doubleMode.hard10to11'}[selectedDoubleMode]),splitAces:profileLabel(selectedSplitAcesOneCard?'profile.splitAces.oneCard':'profile.splitAces.playable'),surrender:yesNo(selectedSurrender)});
    const academySummary=formatProfile('profile.academy.summary',{
      profile:profileName,...profileValues
    });
    $('academy-profile-description').textContent=academySummary;
    const splitText=formatProfile(profile.splitByValue?'profile.split.sameValue':'profile.split.sameRank',{});
    const countKey=profile.holeCard?'profile.count.holeCard':'profile.count.exposedOnly';
    const countText=formatProfile(countKey,{payout:payoutLabel});
    const resplitText=formatProfile(selectedResplitAces?'profile.resplit.enabled':'profile.resplit.disabled',{});
    const splitAcesText=formatProfile(selectedSplitAcesOneCard?'profile.splitAces.oneCard.sentence':'profile.splitAces.playable.sentence',{});
    const surrenderText=formatProfile(!selectedSurrender?'profile.surrender.disabled':profile.noHoleCard?'profile.surrender.enhc':'profile.surrender.peek',{});
    $('profile-rule-details').innerHTML='<article><b>'+profileName+'</b><p>'+profileText+'</p><p>'+splitText+' '+resplitText+' '+splitAcesText+' '+surrenderText+'</p><p>'+countText+'</p></article>';
    $('rules-profile').value=ruleProfile;$('deck-count').value=String(selectedDecks);$('blackjack-payout').value=String(selectedBlackjackPayout);
    $('profile-description').textContent=profileText;
    const frenchRulesActive=ruleProfile==='france'&&selectedDecks===6&&selectedBlackjackPayout===1.5&&selectedDoubleAfterSplit&&selectedMaxSplitHands===4&&!selectedResplitAces&&selectedDoubleMode==='any-two'&&selectedSplitAcesOneCard&&!selectedSurrender;$('french-rule-list').hidden=!frenchRulesActive;$('french-rule-note').hidden=!frenchRulesActive;$('french-rule-link').hidden=!frenchRulesActive;
    $('strategy-mode-toggle').setAttribute('aria-pressed',String(advancedStrategy));
    $('bet-value').textContent=bet;
    $('table-hint').textContent='Argent fictif uniquement. Sabot de '+selectedDecks+' '+(selectedDecks===1?'jeu':'jeux')+', 5 cartes brûlées et carte d’arrêt simulée laissant au moins un jeu dans le talon.';
    updateStats();
  }
  function deal(){
    if(round&&!round.done)return;
    const reserveThreshold=selectedDecks===1?5:52;
    if(cutReached||cardsLeft()<reserveThreshold)newShoe();
    bet=Math.min(bet,bankroll);if(bet<=0){showResult('Solde épuisé. Utilise « Réinitialiser » sous ton solde pour continuer à t’entraîner.');return;}
    bankroll-=bet;
    round={dealer:[],dealerHole:null,hands:[{cards:[],bet,done:false,locked:false,fromSplit:false,fromAces:false}],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false};
    const h=round.hands[0];h.cards.push(draw());round.dealer.push(draw());h.cards.push(draw());
    if(E.getProfile(ruleProfile).holeCard)round.dealerHole=drawHidden();
    active=0;round.insuranceOffer=round.dealer[0].r==='A';
    if(E.getProfile(ruleProfile).holeCard&&round.dealer[0].r!=='A'&&E.rankValue(round.dealer[0].r)===10&&dealerHasNatural()){resolveDealerNatural();return;}
    if(E.isNatural(h)){h.done=true;if(round.insuranceOffer)showResult('Blackjack naturel ! Le croupier montre un As : assurance disponible.');else playDealer();}
    else showResult(round.insuranceOffer?'Le croupier montre un As : assurance possible.':'À toi de jouer.');
    render();
  }
  function declineInsurance(){
    if(!round||round.done||!round.insuranceOffer)return;
    if(E.getProfile(ruleProfile).holeCard&&dealerHasNatural()){round.insuranceOffer=false;resolveDealerNatural();return;}
    round.insuranceOffer=false;showResult('Tu refuses l’assurance. La manche continue.');
    if(round.hands.every(x=>x.done))playDealer();else render();
  }
  function insure(){
    if(!round||round.done||!round.insuranceOffer||round.insuranceTaken)return;
    const amount=round.hands[0].bet/2;if(bankroll<amount)return;
    bankroll-=amount;round.insurance=amount;round.insuranceTaken=true;round.insuranceOffer=false;
    if(E.getProfile(ruleProfile).holeCard){if(dealerHasNatural()){resolveDealerNatural();return;}round.insurance=0;showResult('Le croupier n’a pas blackjack. L’assurance est perdue ; la manche continue.');}
    else showResult('Assurance prise. Elle gagne si la carte suivante du croupier vaut 10 points.');
    if(round.hands.every(x=>x.done))playDealer();else render();
  }
  function confirmDealerPeek(){
    if(E.getProfile(ruleProfile).holeCard&&round?.insuranceOffer){round.insuranceOffer=false;if(dealerHasNatural()){resolveDealerNatural();return false;}}
    return true;
  }
  function recordDecision(action,h){
    const suggested=activeAdvice(h)?.action;
    const usable=suggested==='double'&&bankroll<h.bet?'hit':suggested==='split'&&bankroll<h.bet?'hit':suggested;
    if(usable){progress.strategyTotal++;if(action===usable)progress.strategyOK++;save();}
  }
  function hit(){
    const h=current();if(!h||h.done||h.locked)return;
    if(!confirmDealerPeek())return;
    recordDecision('hit',h);round.insuranceOffer=false;
    const c=draw();if(c)h.cards.push(c);
    const t=E.total(h.cards);
    if(t>=21){h.done=true;showResult(t>21?'Tu dépasses 21. La main est perdante.':'21 ! Très belle main.');advance();}
    else showResult('Tu tires. Total : '+t+'.');
    render();
  }
  function stand(){
    const h=current();if(!h||h.done)return;if(!confirmDealerPeek())return;recordDecision('stand',h);round.insuranceOffer=false;h.done=true;
    showResult('Tu restes à '+E.total(h.cards)+'.');advance();render();
  }
  function surrenderHand(){
    const h=current(),profile=E.getProfile(ruleProfile);
    if(!h||h.done||!selectedSurrender||(!profile.holeCard&&!profile.noHoleCard)||(profile.noHoleCard&&round.dealer[0]?.r==='A')||round.hands.length!==1||h.fromSplit||h.cards.length!==2||h.locked||round.insuranceOffer)return;
    if(!confirmDealerPeek())return;
    if(advancedStrategy&&activeAdvice(h)?.action==='surrender')recordDecision('surrender',h);
    round.insuranceOffer=false;h.done=true;h.surrendered=true;revealDealerHole();
    bankroll+=h.bet/2;progress.hands++;progress.dailyHands++;progress.losses++;progress.xp+=5;progress.streak=0;
    if(progress.dailyHands>=5&&progress.dailyRewardDate!==today){progress.xp+=25;progress.dailyRewardDate=today;}
    round.done=true;showResult('Abandon tardif accepté : '+money(h.bet/2)+' unité(s) récupérée(s). Perte nette : 50 % de la mise.','loss');persist();render();
  }
  function doubleDown(){
    const h=current();if(!h||h.done||h.cards.length!==2||E.total(h.cards)>=21||bankroll<h.bet)return;
    if(!E.canDouble(h.cards,ruleProfile,h.fromSplit))return;
    if(!confirmDealerPeek())return;
    recordDecision('double',h);round.insuranceOffer=false;bankroll-=h.bet;h.bet*=2;
    const c=draw();if(c)h.cards.push(c);h.done=true;showResult('Mise doublée : une seule carte supplémentaire.');advance();render();
  }
  function splitPair(){
    const h=current();if(!h||h.done||round.hands.length>=selectedMaxSplitHands||!E.canSplit(h.cards,ruleProfile)||bankroll<h.bet)return;
    const resplitAcePair=h.fromAces&&h.cards.length===2&&h.cards.every(card=>card.r==='A');
    if(resplitAcePair&&!canResplitAceHand(h))return;
    if(!confirmDealerPeek())return;
    const aces=h.cards[0].r==='A';if(aces&&h.fromAces&&!selectedResplitAces)return;
    recordDecision('split',h);round.insuranceOffer=false;bankroll-=h.bet;
    const secondCard=h.cards.pop();h.fromSplit=true;h.fromAces=aces||h.fromAces;
    const a=draw();if(a)h.cards.push(a);
    const oneCardOnly=aces&&selectedSplitAcesOneCard;h.locked=oneCardOnly;
    const second={cards:[secondCard],bet:h.bet,done:false,locked:oneCardOnly,fromSplit:true,fromAces:aces||h.fromAces};
    const b=draw();if(b)second.cards.push(b);
    if(aces){
      const resultingHandsCount=round.hands.length+1;
      const canResplit=hand=>canResplitAceHand(hand,resultingHandsCount);
      if(oneCardOnly){h.done=!canResplit(h);second.done=!canResplit(second);}
      else {if(E.total(h.cards)>=21)h.done=true;if(E.total(second.cards)>=21)second.done=true;}
    } else {
      if(E.total(h.cards)>=21)h.done=true;
      if(E.total(second.cards)>=21)second.done=true;
    }
    round.hands.splice(active+1,0,second);
    normalizeLockedAceHands();
    showResult(aces?(selectedSplitAcesOneCard?(selectedResplitAces?'As séparés : une seule carte par As. Une nouvelle paire d’As peut être re-séparée.':'As séparés : une seule carte par As.'):'As séparés : tu peux continuer à jouer chaque main.'):'Paire séparée. Joue chaque main à son tour.');
    if(h.done)advance();
    render();
  }
  function advance(){
    normalizeLockedAceHands();
    if(round.hands.every(x=>x.done)){playDealer();return;}
    const next=E.nextActiveIndex(round.hands,active);
    if(next<0){playDealer();return;}
    active=next;
  }
  function resolveDealerNatural(){
    if(!round||round.done)return;revealDealerHole();let returned=0,pushes=0,losses=0;
    for(const hand of round.hands){hand.done=true;if(E.isNatural(hand)){returned+=hand.bet;pushes++;}else losses++;}
    if(round.insurance)returned+=round.insurance*3;bankroll+=returned;progress.hands++;progress.dailyHands++;progress.pushes+=pushes;progress.losses+=losses;progress.xp+=5;
    if(progress.dailyHands>=5&&progress.dailyRewardDate!==today){progress.xp+=25;progress.dailyRewardDate=today;}if(losses>0)progress.streak=0;
    round.done=true;showResult('Blackjack du croupier confirmé au contrôle. '+(pushes?'Le blackjack naturel est à égalité. ':'')+(losses?losses+' main(s) perdue(s).':'')+(round.insurance?' Assurance gagnante : paiement 2 contre 1.':''),losses?'loss':'push');persist();render();
  }
  function playDealer(){
    round.insuranceOffer=false;
    if(E.getProfile(ruleProfile).holeCard)revealDealerHole();else {const second=draw();if(second)round.dealer.push(second);}
    const dealerNatural=round.dealer.length===2&&E.total(round.dealer)===21;
    let insuranceText='';
    if(round.insurance){if(dealerNatural){bankroll+=round.insurance*3;insuranceText=' Assurance gagnante : paiement 2 contre 1.';}else insuranceText=' Assurance perdue.';}
    while(!dealerNatural&&E.dealerShouldHit(round.dealer,ruleProfile)){const c=draw();if(!c)break;round.dealer.push(c);}
    const dt=E.total(round.dealer);let returned=0,won=0,lost=0,push=0;
    for(const hand of round.hands){
      const pt=E.total(hand.cards);let outcome;
      if(pt>21)outcome='lose';
      else if(dealerNatural)outcome=E.isNatural(hand)?'push':'lose';
      else if(E.isNatural(hand))outcome='blackjack';
      else if(dt>21||pt>dt)outcome='win';
      else if(pt===dt)outcome='push';else outcome='lose';
      if(outcome==='blackjack'){returned+=hand.bet*(1+E.getProfile(ruleProfile).blackjackPayout);won++;progress.xp+=15;}
      else if(outcome==='win'){returned+=hand.bet*2;won++;progress.xp+=10;}
      else if(outcome==='push'){returned+=hand.bet;push++;}
      else lost++;
    }
    bankroll+=returned;progress.hands++;progress.dailyHands++;progress.wins+=won;
    if(progress.dailyHands>=5&&progress.dailyRewardDate!==today){progress.xp+=25;progress.dailyRewardDate=today;insuranceText+=' Défi quotidien accompli : +25 XP !';}progress.losses+=lost;progress.pushes+=push;
    if(won>lost){progress.streak++;progress.bestStreak=Math.max(progress.bestStreak,progress.streak);}else if(lost>won)progress.streak=0;
    progress.xp+=5;
    round.done=true;
    const summary=won?('+'+won+' main(s) gagnée(s)'):lost?lost+' main(s) perdue(s)':'égalité';
    showResult('Croupier : '+dt+'. '+summary+'.'+insuranceText+(cutReached?' Nouveau sabot au prochain coup.':''),won?'win':lost?'loss':'push');
    persist();render();
  }
  function changeBet(delta){if(round&&!round.done)return;bet=Math.max(1,Math.min(500,bet+delta,bankroll));$('bet-value').textContent=bet;persist();}
  function tab(name){document.querySelectorAll('.tab').forEach(b=>{const selected=b.dataset.tab===name;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===name));}
  document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
  $('rules-profile').value=ruleProfile;
  $('rules-profile').addEventListener('change',()=>{
    const next=$('rules-profile').value;if(round&&!round.done){$('rules-profile').value=ruleProfile;showResult('Termine la manche avant de changer de profil.');return;}
    ruleProfile=E.getProfile(next).id;try{localStorage.setItem('bjfr-rule-profile',ruleProfile);localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('deck-count').value=String(selectedDecks);
  $('deck-count').addEventListener('change',()=>{
    const next=Number($('deck-count').value);
    if(round&&!round.done){$('deck-count').value=String(selectedDecks);showResult('Termine la manche avant de changer le nombre de jeux.');return;}
    if(!DECK_OPTIONS.includes(next)){$('deck-count').value=String(selectedDecks);return;}
    selectedDecks=next;
    try{localStorage.setItem('bjfr-deck-count',String(selectedDecks));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('blackjack-payout').value=String(selectedBlackjackPayout);
  $('blackjack-payout').addEventListener('change',()=>{
    const next=Number($('blackjack-payout').value);
    if(round&&!round.done){$('blackjack-payout').value=String(selectedBlackjackPayout);showResult('Termine la manche avant de changer le paiement du blackjack.');return;}
    if(![1.5,1.2].includes(next)){$('blackjack-payout').value=String(selectedBlackjackPayout);return;}
    selectedBlackjackPayout=next;E.setBlackjackPayout(next);
    try{localStorage.setItem('bjfr-blackjack-payout',String(next));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('max-split-hands').value=String(selectedMaxSplitHands);
  $('max-split-hands').addEventListener('change',()=>{
    const next=Number($('max-split-hands').value);
    if(round&&!round.done){$('max-split-hands').value=String(selectedMaxSplitHands);showResult('Termine la manche avant de changer la limite de partage.');return;}
    if(![2,3,4].includes(next)){$('max-split-hands').value=String(selectedMaxSplitHands);return;}
    selectedMaxSplitHands=next;E.setMaxSplitHands(next);
    try{localStorage.setItem('bjfr-max-split-hands',String(next));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('double-mode').value=selectedDoubleMode;
  $('double-mode').addEventListener('change',()=>{
    const next=$('double-mode').value;
    if(round&&!round.done){$('double-mode').value=selectedDoubleMode;showResult('Termine la manche avant de changer les conditions du double.');return;}
    if(!['any-two','hard-9-11','hard-10-11'].includes(next)){$('double-mode').value=selectedDoubleMode;return;}
    selectedDoubleMode=next;E.setDoubleMode(next);
    try{localStorage.setItem('bjfr-double-mode',next);localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('surrender-option').value=String(selectedSurrender);
  $('surrender-option').addEventListener('change',()=>{
    const next=$('surrender-option').value==='true';
    if(round&&!round.done){$('surrender-option').value=String(selectedSurrender);showResult('Termine la manche avant de changer la règle d’abandon tardif.');return;}
    selectedSurrender=next;E.setSurrender(next);
    try{localStorage.setItem('bjfr-late-surrender',String(next));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('split-aces-one-card').value=String(selectedSplitAcesOneCard);
  $('split-aces-one-card').addEventListener('change',()=>{
    const next=$('split-aces-one-card').value==='true';
    if(round&&!round.done){$('split-aces-one-card').value=String(selectedSplitAcesOneCard);showResult('Termine la manche avant de changer le traitement des As séparés.');return;}
    selectedSplitAcesOneCard=next;E.setSplitAcesOneCard(next);
    try{localStorage.setItem('bjfr-split-aces-one-card',String(next));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('resplit-aces').value=String(selectedResplitAces);
  $('resplit-aces').addEventListener('change',()=>{
    const next=$('resplit-aces').value==='true';
    if(round&&!round.done){$('resplit-aces').value=String(selectedResplitAces);showResult('Termine la manche avant de changer la règle de re-séparation des As.');return;}
    selectedResplitAces=next;E.setResplitAces(next);
    try{localStorage.setItem('bjfr-resplit-aces',String(next));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('double-after-split').value=String(selectedDoubleAfterSplit);
  $('double-after-split').addEventListener('change',()=>{
    const next=$('double-after-split').value==='true';
    if(round&&!round.done){$('double-after-split').value=String(selectedDoubleAfterSplit);showResult('Termine la manche avant de changer la règle du double après partage.');return;}
    selectedDoubleAfterSplit=next;E.setDoubleAfterSplit(next);
    try{localStorage.setItem('bjfr-double-after-split',String(next));localStorage.removeItem('bjfr-session-v1');}catch{}
    shoe=[];round=null;active=0;runningCount=0;cutReached=false;newShoe();
  });
  $('surrender').onclick=surrenderHand;
  $('strategy-mode-toggle').onclick=()=>{advancedStrategy=!advancedStrategy;try{localStorage.setItem('bjfr-advanced-strategy',String(advancedStrategy));}catch{}render();};
  $('new-shoe').onclick=newShoe;$('deal').onclick=deal;$('decline-insurance').onclick=declineInsurance;
  $('reset-bankroll').onclick=()=>{if(round&&!round.done)return;bankroll=1000;bet=10;showResult('Solde virtuel réinitialisé à 1 000 unités.');render();};$('hit').onclick=hit;$('stand').onclick=stand;$('double').onclick=doubleDown;$('split').onclick=splitPair;$('insure').onclick=insure;
  $('bet-down').onclick=()=>changeBet(-5);$('bet-up').onclick=()=>changeBet(5);
  function nextCount(){
    countCard={r:RANKS[Math.floor(Math.random()*13)],s:SUITS[Math.floor(Math.random()*4)]};
    $('count-card').textContent=countCard.r+countCard.s;$('count-card').style.color=['♥','♦'].includes(countCard.s)?'#b43e39':'#202720';
    $('count-prompt').textContent='Quelle est la valeur Hi-Lo de cette carte ?';$('count-feedback').textContent='';$('next-count').textContent='Carte suivante';countWaiting=true;
  }
  $('next-count').onclick=nextCount;
  document.querySelectorAll('.count-options button').forEach(b=>b.onclick=()=>{
    if(!countWaiting)return;
    const answer=E.hiLo(countCard.r),given=Number(b.dataset.value);
    if(given===answer){progress.countOK++;$('count-feedback').textContent='Exact ! Bien vu.';$('count-feedback').style.color='#9dd3a9';}
    else{progress.countBad++;$('count-feedback').textContent='La bonne réponse était '+(answer>0?'+':'')+answer+'.';$('count-feedback').style.color='#e39a8f';}
    countWaiting=false;progress.xp+=given===answer?3:0;save();updateProgress();
  });
  function nextSequence(){
    if(!sequenceActive){
      sequence=E.createShoe(Math.random,selectedDecks).filter(card=>!card.cut).slice(0,10);
      sequenceAnswer=sequence.reduce((n,c)=>n+E.hiLo(c.r),0);sequenceIndex=0;sequenceActive=true;
      $('sequence-answer').hidden=true;$('sequence-feedback').textContent='Observe les dix cartes et garde le compte en tête.';$('sequence-next').textContent='Carte suivante';
    }
    const c=sequence[sequenceIndex++];$('sequence-card').textContent=c.r+c.s;$('sequence-card').style.color=['♥','♦'].includes(c.s)?'#b43e39':'#202720';
    if(sequenceIndex===sequence.length){$('sequence-next').disabled=true;$('sequence-answer').hidden=false;$('sequence-input').value='';$('sequence-feedback').textContent='Dix cartes vues. Quel est ton compte courant ?';}
    else $('sequence-next').textContent='Carte suivante ('+(sequenceIndex+1)+'/10)';
  }
  $('sequence-next').onclick=nextSequence;
  $('sequence-check').onclick=()=>{
    if(!sequenceActive||$('sequence-input').value.trim()==='')return;
    const ok=Number($('sequence-input').value)===sequenceAnswer;
    $('sequence-feedback').textContent=ok?'Bravo ! Compte exact : '+(sequenceAnswer>0?'+':'')+sequenceAnswer+'.':'Le compte exact était '+(sequenceAnswer>0?'+':'')+sequenceAnswer+'.';
    $('sequence-feedback').style.color=ok?'#9dd3a9':'#e39a8f';if(ok)progress.xp+=10;
    sequenceActive=false;$('sequence-next').disabled=false;$('sequence-next').textContent='Nouvelle séquence';$('sequence-card').textContent='✓';$('sequence-answer').hidden=true;save();updateProgress();
  };
  let academyScenario=null,academyAnswered=false,academyNumber=0;
  function nextAcademy(){
    const candidates=[];
    // Draw three distinct physical cards without replacement from the selected shoe.
    const sample=E.createShoe(Math.random,selectedDecks).filter(card=>!card.cut).slice(0,3);
    candidates.push(sample[0],sample[1]);
    const dealer=sample[2];
    // Keep only scenarios with an unambiguous legal choice.
    const action=E.recommend(candidates,dealer.r,ruleProfile);
    academyScenario={cards:candidates,dealer,action};academyAnswered=false;academyNumber++;
    $('academy-number').textContent='DÉFI '+String(academyNumber).padStart(2,'0');
    $('academy-player').innerHTML=candidates.map(cardHTML).join('');
    $('academy-dealer').innerHTML=cardHTML(dealer);
    $('academy-feedback').textContent='';$('academy-question').textContent='Quelle est la meilleure décision ?';
    document.querySelectorAll('.academy-options button').forEach(b=>{b.disabled=false;b.classList.remove('correct','incorrect');});
    $('academy-next').textContent='Passer au défi suivant';
  }
  document.querySelectorAll('.academy-options button').forEach(button=>button.addEventListener('click',()=>{
    if(!academyScenario||academyAnswered)return;
    const choice=button.dataset.action,correct=choice===academyScenario.action;
    academyAnswered=true;progress.academyTotal++;
    if(correct){progress.academyOK++;progress.xp+=8;$('academy-feedback').textContent='Exact ! '+({hit:'Tirer',stand:'Rester',double:'Doubler',split:'Séparer'}[choice])+' est le bon choix.';$('academy-feedback').style.color='#9dd3a9';button.classList.add('correct');}
    else{$('academy-feedback').textContent='Pas tout à fait. La meilleure décision était : '+({hit:'Tirer',stand:'Rester',double:'Doubler',split:'Séparer'}[academyScenario.action])+'.';$('academy-feedback').style.color='#e5a19a';button.classList.add('incorrect');}
    document.querySelectorAll('.academy-options button').forEach(b=>{b.disabled=true;if(b.dataset.action===academyScenario.action)b.classList.add('correct');});
    save();updateProgress();
  }));
  $('academy-next').onclick=nextAcademy;
  nextAcademy();
  if(validSession(savedSession)&&(!savedSession.profileId||savedSession.profileId===ruleProfile)&&(!savedSession.decks?selectedDecks===6:savedSession.decks===selectedDecks)&&(savedSession.blackjackPayout===undefined?selectedBlackjackPayout===1.5:Number(savedSession.blackjackPayout)===selectedBlackjackPayout)&&(savedSession.doubleAfterSplit===undefined?selectedDoubleAfterSplit===true:savedSession.doubleAfterSplit===selectedDoubleAfterSplit)&&(savedSession.maxSplitHands===undefined?selectedMaxSplitHands===4:Number(savedSession.maxSplitHands)===selectedMaxSplitHands)&&(savedSession.resplitAces===undefined?selectedResplitAces===false:savedSession.resplitAces===selectedResplitAces)&&(savedSession.doubleMode===undefined?selectedDoubleMode==='any-two':savedSession.doubleMode===selectedDoubleMode)&&(savedSession.splitAcesOneCard===undefined?selectedSplitAcesOneCard===true:savedSession.splitAcesOneCard===selectedSplitAcesOneCard)&&(savedSession.surrender===undefined?selectedSurrender===false:savedSession.surrender===selectedSurrender)){shoe=savedSession.shoe;cutReached=!!savedSession.cutReached;runningCount=Number(savedSession.runningCount)||0;bet=Number(savedSession.bet)||10;round=savedSession.round||null;active=Math.max(0,Number(savedSession.active)||0);normalizeLockedAceHands();if(round&&!round.done&&round.hands[active]?.done)advance();else render();}
  else newShoe();
  $('bet-value').textContent=bet;updateProgress();
  if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
