const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
class FakeElement{
  constructor(id='',dataset={}){this.id=id;this.dataset=dataset;this.textContent='';this.innerHTML='';this.disabled=false;this.hidden=false;this.value='';this.style={};this.listeners={};this.classes=new Set();}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  click(){if(this.disabled)return;if(typeof this.onclick==='function')this.onclick();for(const fn of this.listeners.click||[])fn();}
  change(){for(const fn of this.listeners.change||[])fn();}
  focus(){}
  setAttribute(name,value){this[name]=value;}
  classList={add:(x)=>this.classes.add(x),remove:(x)=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};
}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const elements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const tabs=['table','count','academy','learn'].map(name=>new FakeElement('',{'tab':name}));
const panels=['table','count','academy','learn'].map(name=>new FakeElement(name));
const countButtons=[-1,0,1].map(value=>new FakeElement('',{value:String(value)}));
const academyButtons=['hit','stand','double','split'].map(action=>new FakeElement('',{action}));
const document={
  documentElement:{lang:'fr'},
  title:'',
  body:new FakeElement('body'),
  createTreeWalker:()=>({nextNode:()=>null}),
  getElementById:id=>elements.get(id)||new FakeElement(id),
  querySelectorAll:selector=>selector==='.tab'?tabs:selector==='.panel'?panels:selector==='.count-options button'?countButtons:selector==='.academy-options button'?academyButtons:[],
  addEventListener(type,listener){if(type==='DOMContentLoaded')this.onReady=listener;},
  querySelector(){return null;}
};
const store=new Map([['bjfr-deck-count','3'],['bjfr-session-v1',JSON.stringify({shoe:[{cut:true},{r:'2',s:'♠'},...Array.from({length:6},()=>({r:'10',s:'♠'}))],cutReached:false,runningCount:0,bet:10,round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[{cards:[{r:'10',s:'♠'}],bet:10,done:false}],done:false},active:0,profileId:'france',decks:6})],['bjfr-progress-v1',JSON.stringify({xp:'not-a-number',hands:-4,wins:'invalid',dailyHands:NaN})]]);
const localStorage={getItem:key=>store.has(key)?store.get(key):null,setItem:(key,value)=>store.set(key,String(value))};
const window={addEventListener(){}};
const context={document,window,navigator:{language:'fr-FR',serviceWorker:{register:()=>Promise.resolve()}},localStorage,console,module:{exports:{}},Math,Date,MutationObserver:class{observe(){} disconnect(){}},Node:{TEXT_NODE:3,ELEMENT_NODE:1},NodeFilter:{SHOW_TEXT:4}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),context);
document.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),context);
const E=window.BJEngine;
const shoeDeckCalls=[];
E.createShoe=(random,decks)=>{shoeDeckCalls.push(decks);return [
  {r:'2',s:'♠'},{r:'10',s:'♣'},{r:'5',s:'♦'},{r:'3',s:'♥'},
  {r:'2',s:'♠'},{r:'8',s:'♥'},{r:'6',s:'♦'},{r:'8',s:'♠'}
];};
vm.runInNewContext(fs.readFileSync('app.js','utf8'),context);
assert.equal(elements.get('strategy-mode-toggle').textContent,'Mode avancé : désactivé');
window.BJFR_I18N.setLanguage('en');
assert.ok(elements.get('level-label').textContent.startsWith('Level '),'Dynamic level labels refresh when switching to English');
assert.ok(elements.get('daily-progress').textContent.endsWith('hands'),'Daily challenge labels refresh when switching to English');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer le paiement du blackjack.'),'Finish the hand before changing the blackjack payout.','Blackjack payout change notice must translate to English');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer la limite de partage.'),'Finish the hand before changing the split-hand limit.','Split limit change notice must translate to English');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer les conditions du double.'),'Finish the hand before changing the doubling conditions.','Double rule change notice must translate to English');
assert.equal(window.BJFR_I18N.t('Carte suivante (3/10)'),'Next card (3/10)','Dynamic sequence next-card label must translate to English');
assert.equal(window.BJFR_I18N.t('manches jouées'),'hands played','Played-hands label must translate to English');
assert.equal(window.BJFR_I18N.t('BONNES DÉCISIONS'),'GOOD DECISIONS','Academy correct-decisions label must translate to English');
assert.equal(window.BJFR_I18N.t('PROFIL DE RÈGLES'),'RULES PROFILE','Rules profile heading must translate to English');
for(const [source,translated] of [['1 jeu','1 deck'],['2 jeux','2 decks'],['4 jeux','4 decks'],['6 jeux','6 decks'],['8 jeux','8 decks'],['Oui','Yes'],['Non','No']])assert.equal(window.BJFR_I18N.t(source),translated,'Rule selector option must translate to English: '+source);
window.BJFR_I18N.setLanguage('es');
assert.ok(elements.get('level-label').textContent.startsWith('Nivel '),'Dynamic level labels refresh when switching to Spanish');
assert.ok(elements.get('daily-progress').textContent.endsWith('manos'),'Daily challenge labels refresh when switching to Spanish');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer le paiement du blackjack.'),'Termina la mano antes de cambiar el pago del blackjack.','Blackjack payout change notice must translate to Spanish');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer la limite de partage.'),'Termina la mano antes de cambiar el límite de manos divididas.','Split limit change notice must translate to Spanish');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer les conditions du double.'),'Termina la mano antes de cambiar las condiciones para doblar.','Double rule change notice must translate to Spanish');
assert.equal(window.BJFR_I18N.t('Carte suivante (3/10)'),'Carta siguiente (3/10)','Dynamic sequence next-card label must translate to Spanish');
assert.equal(window.BJFR_I18N.t('manches jouées'),'partidas jugadas','Played-hands label must translate to Spanish');
assert.equal(window.BJFR_I18N.t('BONNES DÉCISIONS'),'BUENAS DECISIONES','Academy correct-decisions label must translate to Spanish');
assert.equal(window.BJFR_I18N.t('PROFIL DE RÈGLES'),'PERFIL DE REGLAS','Rules profile heading must translate to Spanish');
for(const [source,translated] of [['1 jeu','1 mazo'],['2 jeux','2 mazos'],['4 jeux','4 mazos'],['6 jeux','6 mazos'],['8 jeux','8 mazos'],['Oui','Sí'],['Non','No']])assert.equal(window.BJFR_I18N.t(source),translated,'Rule selector option must translate to Spanish: '+source);
window.BJFR_I18N.setLanguage('fr');
assert.ok(elements.get('level-label').textContent.startsWith('Niveau '),'Dynamic level labels return to French');

// Number formatting is tested in an isolated application context so the fixture
// bankroll cannot affect later gameplay settlement assertions.
const localeElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const localeStore=new Map([['bjfr-bankroll','1234.5']]);
const localeStorage={getItem:key=>localeStore.has(key)?localeStore.get(key):null,setItem:(key,value)=>localeStore.set(key,String(value))};
const localeWindow={addEventListener(){}};
const localeDocument={...document,body:new FakeElement('body'),getElementById:id=>localeElements.get(id)||new FakeElement(id)};
const localeContext={...context,document:localeDocument,window:localeWindow,localStorage:localeStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),localeContext);
localeDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),localeContext);
localeContext.window.BJEngine.createShoe=()=>[{cut:true},...Array.from({length:10},()=>({r:'2',s:'♠'}))];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),localeContext);
localeContext.window.BJFR_I18N.setLanguage('en');
localeElements.get('deck-count').value='4';localeElements.get('deck-count').change();
assert.ok(localeElements.get('profile-description').textContent.includes('French-framework example'),'Rule profile description is rendered in the active English language after a rules change');
assert.ok(localeElements.get('bankroll').textContent.includes('1,234.5'),'Bankroll uses English thousands and decimal separators');
assert.equal(localeElements.get('decks-left').textContent,'0.2','Deck estimate uses the English decimal separator');
localeContext.window.BJFR_I18N.setLanguage('es');
assert.ok(localeElements.get('profile-description').textContent.includes('Ejemplo inspirado en el marco francés'),'Rule profile description refreshes from English to Spanish after a language change');
assert.ok(localeElements.get('bankroll').textContent.endsWith(',5'),'Bankroll uses the Spanish decimal separator');
assert.equal(localeElements.get('decks-left').textContent,'0,2','Deck estimate uses the Spanish decimal separator');
localeContext.window.BJFR_I18N.setLanguage('fr');
assert.ok(localeElements.get('profile-description').textContent.includes('Configuration inspirée du cadre français'),'Rule profile description refreshes from Spanish to French');
assert.ok(localeElements.get('bankroll').textContent.includes('234,5'),'Bankroll returns to French number formatting');
 
// A saved hand must not resume under a different split-ace rule.
const splitAceMismatchStore=new Map([
  ['bjfr-split-aces-one-card','false'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'}],
    cutReached:false,runningCount:0,bet:10,active:0,profileId:'france',decks:6,
    blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',maxSplitHands:4,
    resplitAces:false,splitAcesOneCard:true,surrender:false,
    round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[{cards:[{r:'A',s:'♠'},{r:'A',s:'♥'}],bet:10,done:false,locked:true,fromSplit:true,fromAces:true}],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false}
  })]
]);
const splitAceMismatchStorage={getItem:key=>splitAceMismatchStore.has(key)?splitAceMismatchStore.get(key):null,setItem:(key,value)=>splitAceMismatchStore.set(key,String(value)),removeItem:key=>splitAceMismatchStore.delete(key)};
const splitAceMismatchElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const splitAceMismatchDocument={...document,getElementById:id=>splitAceMismatchElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const splitAceMismatchWindow={addEventListener(){}};
const splitAceMismatchContext={...context,document:splitAceMismatchDocument,window:splitAceMismatchWindow,localStorage:splitAceMismatchStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),splitAceMismatchContext);
splitAceMismatchDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),splitAceMismatchContext);
splitAceMismatchContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),splitAceMismatchContext);
assert.equal(splitAceMismatchElements.get('player-total').textContent,'','A session saved with playable split aces must not restore when the selected rule requires one card only');
assert.equal(splitAceMismatchElements.get('deal').disabled,false,'A mismatched split-ace session must be discarded and a fresh shoe initialized');
assert.ok(JSON.parse(splitAceMismatchStore.get('bjfr-session-v1')).shoe.length>0,'The replacement session must be persisted with the selected rule configuration');
 
// An unfinished hole-card round cannot be restored without its hidden dealer card.
const missingHoleStore=new Map([
  ['bjfr-rule-profile','usS17'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,active:0,
    profileId:'usS17',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
    maxSplitHands:4,resplitAces:false,splitAcesOneCard:true,surrender:false,
    round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[{cards:[{r:'10',s:'♠'},{r:'6',s:'♣'}],bet:10,done:false,locked:false,fromSplit:false,fromAces:false}],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false}
  })]
]);
const missingHoleStorage={getItem:key=>missingHoleStore.has(key)?missingHoleStore.get(key):null,setItem:(key,value)=>missingHoleStore.set(key,String(value)),removeItem:key=>missingHoleStore.delete(key)};
const missingHoleElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const missingHoleDocument={...document,getElementById:id=>missingHoleElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const missingHoleWindow={addEventListener(){}};
const missingHoleContext={...context,document:missingHoleDocument,window:missingHoleWindow,localStorage:missingHoleStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),missingHoleContext);
missingHoleDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),missingHoleContext);
missingHoleContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),missingHoleContext);
assert.equal(missingHoleElements.get('player-total').textContent,'','An unfinished US hole-card round without a hidden card must be discarded');
assert.equal(missingHoleElements.get('deal').disabled,false,'A fresh round must be available after discarding the incomplete hole-card session');
 
// A US peek that disproves blackjack consumes insurance but keeps the round resumable.
const peekInsuranceStore=new Map([
  ['bjfr-rule-profile','usS17'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,active:0,
    profileId:'usS17',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
    maxSplitHands:4,resplitAces:false,splitAcesOneCard:true,surrender:false,
    round:{dealer:[{r:'A',s:'♥'}],dealerHole:{r:'5',s:'♦'},hands:[{cards:[{r:'10',s:'♠'},{r:'6',s:'♣'}],bet:10,done:false,locked:false,fromSplit:false,fromAces:false}],insuranceOffer:false,insuranceTaken:true,insurance:0,done:false}
  })]
]);
const peekInsuranceStorage={getItem:key=>peekInsuranceStore.has(key)?peekInsuranceStore.get(key):null,setItem:(key,value)=>peekInsuranceStore.set(key,String(value)),removeItem:key=>peekInsuranceStore.delete(key)};
const peekInsuranceElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const peekInsuranceDocument={...document,getElementById:id=>peekInsuranceElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const peekInsuranceWindow={addEventListener(){}};
const peekInsuranceContext={...context,document:peekInsuranceDocument,window:peekInsuranceWindow,localStorage:peekInsuranceStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),peekInsuranceContext);
peekInsuranceDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),peekInsuranceContext);
peekInsuranceContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),peekInsuranceContext);
assert.equal(peekInsuranceElements.get('player-total').textContent,'Total : 16','A round must resume after a failed insurance peek even though the insurance stake is now zero');
assert.equal(peekInsuranceElements.get('deal').disabled,true,'The resumed player hand must remain active after the failed peek');
 
// ENHC has no peek: a taken insurance wager cannot legitimately have a zero stake.
const enhcZeroInsuranceStore=new Map([
  ['bjfr-rule-profile','france'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,active:0,
    profileId:'france',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
    maxSplitHands:4,resplitAces:false,splitAcesOneCard:true,surrender:false,
    round:{dealer:[{r:'A',s:'♥'}],dealerHole:null,hands:[{cards:[{r:'10',s:'♠'},{r:'6',s:'♣'}],bet:10,done:false,locked:false,fromSplit:false,fromAces:false}],insuranceOffer:false,insuranceTaken:true,insurance:0,done:false}
  })]
]);
const enhcZeroInsuranceStorage={getItem:key=>enhcZeroInsuranceStore.has(key)?enhcZeroInsuranceStore.get(key):null,setItem:(key,value)=>enhcZeroInsuranceStore.set(key,String(value)),removeItem:key=>enhcZeroInsuranceStore.delete(key)};
const enhcZeroInsuranceElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const enhcZeroInsuranceDocument={...document,getElementById:id=>enhcZeroInsuranceElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const enhcZeroInsuranceWindow={addEventListener(){}};
const enhcZeroInsuranceContext={...context,document:enhcZeroInsuranceDocument,window:enhcZeroInsuranceWindow,localStorage:enhcZeroInsuranceStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),enhcZeroInsuranceContext);
enhcZeroInsuranceDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),enhcZeroInsuranceContext);
enhcZeroInsuranceContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),enhcZeroInsuranceContext);
assert.equal(enhcZeroInsuranceElements.get('player-total').textContent,'','An ENHC session cannot restore an insurance action with no recorded stake');
assert.equal(enhcZeroInsuranceElements.get('deal').disabled,false,'An invalid ENHC insurance state must be discarded and a fresh shoe initialized');
 
// A surrendered hand is only valid as a completed, single, unsplit two-card round.
const unfinishedSurrenderStore=new Map([
  ['bjfr-rule-profile','france'],
  ['bjfr-late-surrender','true'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,active:0,
    profileId:'france',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
    maxSplitHands:4,resplitAces:false,splitAcesOneCard:true,surrender:true,
    round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[{cards:[{r:'10',s:'♠'},{r:'6',s:'♣'}],bet:10,done:false,locked:false,fromSplit:false,fromAces:false,surrendered:true}],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false}
  })]
]);
const unfinishedSurrenderStorage={getItem:key=>unfinishedSurrenderStore.has(key)?unfinishedSurrenderStore.get(key):null,setItem:(key,value)=>unfinishedSurrenderStore.set(key,String(value)),removeItem:key=>unfinishedSurrenderStore.delete(key)};
const unfinishedSurrenderElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const unfinishedSurrenderDocument={...document,getElementById:id=>unfinishedSurrenderElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const unfinishedSurrenderWindow={addEventListener(){}};
const unfinishedSurrenderContext={...context,document:unfinishedSurrenderDocument,window:unfinishedSurrenderWindow,localStorage:unfinishedSurrenderStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),unfinishedSurrenderContext);
unfinishedSurrenderDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),unfinishedSurrenderContext);
unfinishedSurrenderContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),unfinishedSurrenderContext);
assert.equal(unfinishedSurrenderElements.get('player-total').textContent,'','An unfinished surrendered hand must not be restored as a playable hand');
assert.equal(unfinishedSurrenderElements.get('deal').disabled,false,'A malformed surrender state must be discarded and a fresh shoe initialized');
 
// A locked split-ace hand that did not receive another ace must already be complete.
const inconsistentAceLockStore=new Map([
  ['bjfr-rule-profile','france'],['bjfr-resplit-aces','true'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,active:0,
    profileId:'france',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
    maxSplitHands:4,resplitAces:true,splitAcesOneCard:true,surrender:false,
    round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[{cards:[{r:'A',s:'♠'},{r:'6',s:'♣'}],bet:10,done:false,locked:true,fromSplit:true,fromAces:true}],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false}
  })]
]);
const inconsistentAceLockStorage={getItem:key=>inconsistentAceLockStore.has(key)?inconsistentAceLockStore.get(key):null,setItem:(key,value)=>inconsistentAceLockStore.set(key,String(value)),removeItem:key=>inconsistentAceLockStore.delete(key)};
const inconsistentAceLockElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const inconsistentAceLockDocument={...document,getElementById:id=>inconsistentAceLockElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const inconsistentAceLockWindow={addEventListener(){}};
const inconsistentAceLockContext={...context,document:inconsistentAceLockDocument,window:inconsistentAceLockWindow,localStorage:inconsistentAceLockStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),inconsistentAceLockContext);
inconsistentAceLockDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),inconsistentAceLockContext);
inconsistentAceLockContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),inconsistentAceLockContext);
assert.equal(inconsistentAceLockElements.get('player-total').textContent,'','A locked split-ace hand without a resplittable ace pair must not be restored as active');
assert.equal(inconsistentAceLockElements.get('deal').disabled,false,'An inconsistent locked split-ace state must be discarded');

 
// The live game clamps a wager to the remaining bankroll, which may be below one unit.
const fractionalBankrollStore=new Map([
  ['bjfr-bankroll','0.5'],
  ['bjfr-deck-count','6'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'},{r:'3',s:'♥'}],cutReached:false,runningCount:0,bet:0.5,active:0,
    profileId:'france',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
    maxSplitHands:4,resplitAces:false,splitAcesOneCard:true,surrender:false,round:null
  })]
]);
const fractionalBankrollStorage={getItem:key=>fractionalBankrollStore.has(key)?fractionalBankrollStore.get(key):null,setItem:(key,value)=>fractionalBankrollStore.set(key,String(value)),removeItem:key=>fractionalBankrollStore.delete(key)};
const fractionalBankrollElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const fractionalBankrollDocument={...document,getElementById:id=>fractionalBankrollElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const fractionalBankrollWindow={addEventListener(){}};
const fractionalBankrollContext={...context,document:fractionalBankrollDocument,window:fractionalBankrollWindow,localStorage:fractionalBankrollStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),fractionalBankrollContext);
fractionalBankrollDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),fractionalBankrollContext);
fractionalBankrollContext.window.BJEngine.createShoe=()=>[{r:'4',s:'♣'},{r:'5',s:'♦'},{r:'6',s:'♥'},{r:'7',s:'♠'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),fractionalBankrollContext);
const fractionalSaved=JSON.parse(fractionalBankrollStore.get('bjfr-session-v1'));
assert.equal(fractionalSaved.bet,0.5,'A positive fractional wager below one unit must remain restorable');
assert.equal(fractionalSaved.shoe.length,3,'A valid low-bankroll session must retain its saved shoe instead of replacing it');
assert.equal(fractionalBankrollElements.get('bankroll').textContent,'0,5','A fractional virtual bankroll must render correctly');
 
// Simulate a fresh page load and verify every independent rules preference is restored.
const restoredPreferencesStore=new Map([
  ['bjfr-rule-profile','usH17'],['bjfr-deck-count','8'],['bjfr-blackjack-payout','1.2'],
  ['bjfr-double-after-split','false'],['bjfr-double-mode','hard-9-11'],['bjfr-max-split-hands','3'],
  ['bjfr-resplit-aces','true'],['bjfr-split-aces-one-card','false'],['bjfr-late-surrender','true'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'},{r:'3',s:'♥'}],cutReached:false,runningCount:0,bet:10,active:0,
    profileId:'usH17',decks:8,blackjackPayout:1.2,doubleAfterSplit:false,doubleMode:'hard-9-11',
    maxSplitHands:3,resplitAces:true,splitAcesOneCard:false,surrender:true,round:null
  })]
]);
const restoredPreferencesStorage={getItem:key=>restoredPreferencesStore.has(key)?restoredPreferencesStore.get(key):null,setItem:(key,value)=>restoredPreferencesStore.set(key,String(value)),removeItem:key=>restoredPreferencesStore.delete(key)};
const restoredPreferencesElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const restoredPreferencesDocument={...document,getElementById:id=>restoredPreferencesElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const restoredPreferencesWindow={addEventListener(){}};
const restoredPreferencesContext={...context,document:restoredPreferencesDocument,window:restoredPreferencesWindow,localStorage:restoredPreferencesStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),restoredPreferencesContext);
restoredPreferencesDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),restoredPreferencesContext);
restoredPreferencesContext.window.BJEngine.createShoe=()=>[{r:'4',s:'♣'},{r:'5',s:'♦'},{r:'6',s:'♥'},{r:'7',s:'♠'}];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),restoredPreferencesContext);
const restoredProfile=restoredPreferencesContext.window.BJEngine.getProfile('usH17');
assert.equal(restoredPreferencesElements.get('rules-profile').value,'usH17','The selected rules profile must survive a full reload');
assert.equal(restoredPreferencesElements.get('deck-count').value,'8','The deck count must survive a full reload');
assert.equal(restoredPreferencesElements.get('blackjack-payout').value,'1.2','The blackjack payout must survive a full reload');
assert.equal(restoredPreferencesElements.get('double-after-split').value,'false','DAS must survive a full reload');
assert.equal(restoredPreferencesElements.get('double-mode').value,'hard-9-11','Double conditions must survive a full reload');
assert.equal(restoredPreferencesElements.get('max-split-hands').value,'3','The split-hand limit must survive a full reload');
assert.equal(restoredPreferencesElements.get('resplit-aces').value,'true','Ace resplitting must survive a full reload');
assert.equal(restoredPreferencesElements.get('split-aces-one-card').value,'false','Split-ace draw rules must survive a full reload');
assert.equal(restoredPreferencesElements.get('surrender-option').value,'true','Late surrender must survive a full reload');
assert.equal(restoredProfile.blackjackPayout,1.2);
assert.equal(restoredProfile.doubleAfterSplit,false);assert.equal(restoredProfile.doubleMode,'hard-9-11');
assert.equal(restoredProfile.maxSplitHands,3);assert.equal(restoredProfile.resplitAces,true);
assert.equal(restoredProfile.splitAcesOneCard,false);assert.equal(restoredProfile.surrender,true);
assert.equal(JSON.parse(restoredPreferencesStore.get('bjfr-session-v1')).shoe.length,3,'A compatible saved shoe must be restored with its saved preferences');







assert.equal(elements.get('deal').disabled,false,'Malformed saved sessions must be discarded instead of crashing the application');
assert.equal(elements.get('xp-value').textContent,0,'Corrupted XP values must be reset safely');
assert.equal(elements.get('hands-value').textContent,0,'Negative or non-numeric progress counters must be reset safely');
assert.equal(elements.get('wins-value').textContent,0,'Corrupted win counters must be reset safely');
assert.equal(elements.get('daily-bar')['aria-valuenow'],'0','Daily challenge progress must expose its initial accessible value');
elements.get('academy-next').click();
const academyCards=[...elements.get('academy-player').innerHTML.matchAll(/<span>([^<]+)<\/span><span class="suit">([^<]+)<\/span>/g)].map(m=>m[1]+m[2]);
const dealerCard=[...elements.get('academy-dealer').innerHTML.matchAll(/<span>([^<]+)<\/span><span class="suit">([^<]+)<\/span>/g)].map(m=>m[1]+m[2]);
assert.equal(new Set([...academyCards,...dealerCard]).size,3,'Academy scenarios must never deal the same physical card twice');
assert.equal(shoeDeckCalls.at(-1),6,'Academy scenarios must use the selected six-deck shoe');
assert.ok(JSON.parse(store.get('bjfr-session-v1')).shoe.every(card=>card.cut===true||['A','2','3','4','5','6','7','8','9','10','J','Q','K'].includes(card.r)),'Invalid saved cards must be replaced with a fresh valid shoe');
elements.get('strategy-mode-toggle').click();
assert.equal(elements.get('strategy-mode-toggle').textContent,'Mode avancé : activé');
assert.equal(store.get('bjfr-advanced-strategy'),'true');
elements.get('deal').click();
assert.equal(elements.get('player-total').textContent,'Total : 16');
assert.equal(elements.get('strategy-ev-values').hidden,false,'pair EV limitation is displayed in advanced mode');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Calcul exact des splits arrêté')||elements.get('strategy-ev-values').textContent.includes('EV nette par mise initiale'),'Split advice must either show a completed exact EV or an explicit state-cap fallback, never a partial value');
elements.get('split').click();
assert.equal(elements.get('strategy-ev-values').hidden,false,'finite-shoe EV values remain available after the split');
assert.ok(elements.get('strategy-ev-values').textContent.includes('EV nette par mise initiale'));
assert.equal(elements.get('hand-index').textContent,'· 1/2');
assert.equal(elements.get('player-total').textContent,'Total : 10','first split hand remains active');
elements.get('double').click();
assert.equal(elements.get('hand-index').textContent,'· 2/2');
assert.equal(elements.get('player-total').textContent,'Total : 11','second split hand is played after the first');
elements.get('stand').click();
assert.equal(elements.get('dealer-total').textContent,'Total : 18');
assert.equal(elements.get('deal').disabled,false,'round settles and next deal is enabled');
assert.equal(elements.get('bankroll').textContent,'970');
elements.get('reset-bankroll').click();
E.createShoe=()=>[{r:'K',s:'♣'},{r:'A',s:'♥'},{r:'A',s:'♠'},{r:'K',s:'♠'}];
elements.get('new-shoe').click();
elements.get('deal').click();
assert.equal(elements.get('insure').disabled,false,'insurance is offered when dealer shows an ace');
elements.get('insure').click();
assert.equal(elements.get('dealer-total').textContent,'Total : 21');
assert.equal(elements.get('bankroll').textContent.replace(/\s/g,''),'1010','insurance pays 2:1 and natural blackjack pushes');
console.log('Game integration: split, double, turn order, insurance and natural push passed.');

assert.equal(elements.get('rules-profile').value,'france','French ENHC is the default profile');
assert.equal(elements.get('deck-count').value,'6','Six decks remain the default shoe configuration');
assert.equal(store.get('bjfr-deck-count'),'3','Unsupported legacy deck preference is ignored safely');
assert.ok(elements.get('profile-description').textContent.includes('ENHC'));

E.createShoe=()=>[{r:'A',s:'♠'},{r:'9',s:'♥'},{r:'10',s:'♦'},{r:'8',s:'♣'}];
window.BJFR_I18N.setLanguage('en');
assert.equal(window.BJFR_I18N.t('Doubler non autorisé'),'Double not allowed','Dynamic EV restriction wording must translate to English');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer la règle du double après partage.'),'Finish the hand before changing the double-after-split rule.','The DAS change guard must translate to English');
assert.equal(window.BJFR_I18N.t(' mains après partage est atteinte : aucune re-séparation supplémentaire n’est autorisée.'),' split hands reached: no further resplitting is allowed.','The split-hand limit message must translate to English');
window.BJFR_I18N.setLanguage('es');
assert.equal(window.BJFR_I18N.t('Doubler non autorisé'),'Doblar no está permitido','Dynamic EV restriction wording must translate to Spanish');
assert.equal(window.BJFR_I18N.t('Termine la manche avant de changer la règle du double après partage.'),'Termina la mano antes de cambiar la regla de doblar después de dividir.','The DAS change guard must translate to Spanish');
assert.equal(window.BJFR_I18N.t(' mains après partage est atteinte : aucune re-séparation supplémentaire n’est autorisée.'),' manos divididas alcanzadas: no se permite volver a dividir.','The split-hand limit message must translate to Spanish');
window.BJFR_I18N.setLanguage('en');
elements.get('rules-profile').value='usS17';
elements.get('rules-profile').change();
assert.ok(elements.get('profile-badge').textContent.includes('US-style example — S17 · hole card')&&elements.get('profile-badge').textContent.includes('decks'),'The profile badge must be translated into English and show the US-style S17 rules and deck count');
window.BJFR_I18N.setLanguage('fr');
elements.get('deal').click();
assert.equal(elements.get('dealer-total').textContent,'Total : 21','US peek must reveal and settle dealer blackjack immediately');
assert.equal(elements.get('deal').disabled,false,'round ends immediately after dealer blackjack peek');
E.createShoe=()=>[{r:'K',s:'♣'},{r:'7',s:'♥'},{r:'A',s:'♠'},{r:'9',s:'♦'}];
elements.get('new-shoe').click();
elements.get('deal').click();
assert.equal(elements.get('insure').disabled,false,'US ace upcard offers insurance before peek');
elements.get('insure').click();
assert.equal(elements.get('dealer-total').textContent,'Total : 21','insurance peek reveals dealer blackjack');
assert.equal(elements.get('bankroll').textContent.replace(/[\s\u202f]/g,''),'1000','insurance pays 2:1 on dealer blackjack while the main hand loses');
console.log('US hole-card peek and insurance settlement passed.');

E.createShoe=()=>[{r:'2',s:'♣'},{r:'6',s:'♦'},{r:'7',s:'♥'},{r:'A',s:'♠'},{r:'10',s:'♣'}];
elements.get('rules-profile').value='usH17';elements.get('rules-profile').change();
assert.equal(store.get('bjfr-rule-profile'),'usH17','Selected profile persists locally');
elements.get('deal').click();
elements.get('decline-insurance').click();
elements.get('stand').click();
assert.equal(elements.get('dealer-total').textContent,'Total : 19','H17 dealer must hit soft 17 after hole-card peek');
console.log('H17 dealer soft-17 gameplay passed.');
elements.get('deck-count').value='1';elements.get('deck-count').change();
assert.ok(elements.get('profile-badge').textContent.includes('1 jeu ·'),'Profile badge uses the singular deck label');
elements.get('deck-count').value='2';elements.get('deck-count').change();
assert.equal(store.get('bjfr-deck-count'),'2','Deck count selection persists locally');
assert.ok(elements.get('profile-badge').textContent.includes('2 jeux ·'),'Profile badge uses the plural deck label independently of payout');
assert.ok(elements.get('table-hint').textContent.includes('Sabot de 2 jeux'),'Table hint must reflect the selected deck count');
const originalShoeFactory=E.createShoe;
let sequenceDeckCount=null;
E.createShoe=(random,decks)=>{sequenceDeckCount=decks;return originalShoeFactory(random,decks);};
elements.get('sequence-next').click();
assert.equal(sequenceDeckCount,2,'Hi-Lo sequence exercises must use the selected deck count');
E.createShoe=originalShoeFactory;
elements.get('deck-count').value='3';elements.get('deck-count').change();
assert.equal(elements.get('deck-count').value,'2','Unsupported deck counts cannot be selected through the interface');

// A split 10 + ace is a regular 21, not a natural blackjack in the live EV advisor.
E.createShoe=()=>[
  {r:'2',s:'♦'},{r:'10',s:'♣'},{r:'6',s:'♥'},{r:'A',s:'♠'},
  {r:'10',s:'♥'},{r:'6',s:'♦'},{r:'10',s:'♠'}
];
elements.get('rules-profile').value='france';elements.get('rules-profile').change();
elements.get('deck-count').value='2';elements.get('deck-count').change();
assert.ok(elements.get('profile-description').textContent.includes('Nombre de jeux personnalisé'),'Non-six-deck French-inspired configurations must be identified as custom');
assert.equal(elements.get('french-rule-list').hidden,true,'French regulatory reference details must be hidden when the deck count is customized');
elements.get('deck-count').value='6';elements.get('deck-count').change();
assert.equal(elements.get('french-rule-list').hidden,false,'French reference details return when the six-deck reference configuration is restored');
elements.get('reset-bankroll').click();
assert.equal(elements.get('strategy-mode-toggle').textContent,'Mode avancé : activé','Advanced EV mode remains enabled for the split-hand test');
elements.get('deal').click();
assert.equal(elements.get('player-total').textContent,'Total : 20','Deterministic pair of tens is dealt');
elements.get('split').click();
assert.equal(elements.get('hand-index').textContent,'· 2/2','A split hand reaching 21 must finish automatically and advance to the next hand');
assert.equal(elements.get('player-total').textContent,'Total : 16','The second split hand becomes active after the first reaches 21');
assert.equal(elements.get('double').disabled,false,'The active 16-point hand may still double when the bankroll permits');
elements.get('stand').click();
assert.equal(elements.get('deal').disabled,false,'Both split hands settle after the remaining hand stands');
assert.equal(elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ',''),'1000','A split 21 wins even money, never the natural 3:2 premium');
console.log('Split 21 auto-stands, advances correctly and settles at even money.');

// A restored shoe must still contain its cut card unless that card was already reached.
const elements2=new Map(ids.map(id=>[id,new FakeElement(id)]));
const tabs2=['table','count','academy','learn'].map(name=>new FakeElement('',{'tab':name}));
const panels2=['table','count','academy','learn'].map(name=>new FakeElement(name));
const countButtons2=[-1,0,1].map(value=>new FakeElement('',{value:String(value)}));
const academyButtons2=['hit','stand','double','split'].map(action=>new FakeElement('',{action}));
const document2={
  getElementById:id=>elements2.get(id)||new FakeElement(id),
  querySelectorAll:selector=>selector==='.tab'?tabs2:selector==='.panel'?panels2:selector==='.count-options button'?countButtons2:selector==='.academy-options button'?academyButtons2:[]
};
const store2=new Map([['bjfr-session-v1',JSON.stringify({shoe:[{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,round:null,active:0,profileId:'france',decks:6})]]);
const localStorage2={getItem:key=>store2.has(key)?store2.get(key):null,setItem:(key,value)=>store2.set(key,String(value))};
const window2={addEventListener(){},BJFR_I18N:{t:value=>value}};
const context2={document:document2,window:window2,navigator:{serviceWorker:{register:()=>Promise.resolve()}},localStorage:localStorage2,console,module:{exports:{}},Math,Date};
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),context2);
window2.BJEngine.createShoe=()=>[
  {cut:true},{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'4',s:'♦'},
  {r:'5',s:'♣'},{r:'6',s:'♠'},{r:'7',s:'♥'}
];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),context2);
assert.ok(elements2.get('level-label').textContent.startsWith('Niveau '),'The game integration fixture provides the language service required by dynamic progress labels');
assert.ok(JSON.parse(store2.get('bjfr-session-v1')).shoe.some(card=>card.cut===true),'A saved shoe missing its unpassed cut card must be discarded');
elements2.get('deal').click();
assert.equal(elements2.get('player-total').textContent,'Total : 12','A fresh shoe must replace a corrupted markerless shoe before dealing');
console.log('Malformed shoe restoration and cut-card integrity passed.');

// The unseen-card estimate must include a hidden dealer card after the cut card is reached.
const cutShoe=Array.from({length:23},(_,i)=>({r:['2','3','4','5','6','7','8','9','10','J','Q','K','A'][i%13],s:['♠','♥','♦','♣'][i%4]}));
cutShoe[19]={cut:true};
cutShoe[22]={r:'10',s:'♠'};
cutShoe[21]={r:'6',s:'♦'};
cutShoe[20]={r:'10',s:'♥'};
cutShoe[18]={r:'5',s:'♣'};
E.createShoe=()=>cutShoe.map(card=>({...card}));
elements.get('rules-profile').value='usS17';elements.get('rules-profile').change();
elements.get('deal').click();
assert.equal(elements.get('decks-left').textContent,'0,4','The hidden dealer card must remain in the unseen-card denominator after the cut card is reached');
assert.equal(elements.get('running-count').textContent,-1,'The hidden dealer card must not enter the running count before reveal');
assert.equal(elements.get('true-count').textContent,'-2,7','True count must use the unseen dealer hole card in its denominator');
console.log('True-count denominator includes the hidden dealer card after the cut.');
elements.get('stand').click(); // Finish the previous round before replacing its shoe.
assert.equal(elements.get('running-count').textContent,'+1','Revealing the hidden 5 and then drawing the dealer 6 must update Hi-Lo exactly once per exposed card');
assert.equal(JSON.parse(store.get('bjfr-session-v1')).runningCount,1,'The revealed hole-card and dealer draw counts must persist with the session');

// Exact true count below a quarter deck: do not clamp the denominator to 0.25.
E.createShoe=()=>[
  {cut:true},{r:'6',s:'♣'},{r:'7',s:'♠'},{r:'8',s:'♥'},
  {r:'9',s:'♦'},{r:'10',s:'♣'},{r:'J',s:'♠'},
  {r:'5',s:'♥'},{r:'2',s:'♦'},{r:'3',s:'♣'},{r:'4',s:'♠'}
];
elements.get('new-shoe').click();
elements.get('deal').click();
assert.equal(elements.get('running-count').textContent,'+3','Only the three visible initial cards enter the running count');
assert.equal(elements.get('decks-left').textContent,'0,1','The unseen-card denominator includes six shoe cards and the hidden dealer card');
assert.equal(elements.get('true-count').textContent,'+22,3','True count must use the exact seven-card unseen denominator, not a 0.25-deck floor');
console.log('Exact true count below a quarter deck passed.');

// A 6:5 natural payout is independent of the selected rule profile and settles correctly.
elements.get('stand').click();
elements.get('reset-bankroll').click();
elements.get('rules-profile').value='france';elements.get('rules-profile').change();
elements.get('blackjack-payout').value='1.2';elements.get('blackjack-payout').change();
assert.equal(store.get('bjfr-blackjack-payout'),'1.2','The blackjack payout preference persists locally');
assert.equal(E.getProfile('france').blackjackPayout,1.2,'The engine receives the independent 6:5 payout');
assert.ok(elements.get('profile-description').textContent.includes('6:5'),'The selected payout is described in the active profile');
assert.equal(elements.get('french-rule-list').hidden,true,'A non-French 6:5 payout must not be presented as the French regulatory profile');
E.createShoe=()=>[{r:'9',s:'♦'},{r:'K',s:'♣'},{r:'6',s:'♥'},{r:'A',s:'♠'}];
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ',''),'1012','A 6:5 natural returns 2.2 times the initial bet');
assert.equal(JSON.parse(store.get('bjfr-session-v1')).blackjackPayout,1.2,'Saved sessions record the payout used for settlement');
elements.get('blackjack-payout').value='1.5';elements.get('blackjack-payout').change();
assert.equal(store.get('bjfr-blackjack-payout'),'1.5','The payout can be restored to the default 3:2');
console.log('Independent 6:5 payout, EV and natural settlement passed.');

// DAS is an independent table rule and blocks doubles on split hands when disabled.
elements.get('double-after-split').value='false';elements.get('double-after-split').change();
assert.equal(store.get('bjfr-double-after-split'),'false','DAS preference persists locally');
assert.equal(E.getProfile('france').doubleAfterSplit,false,'The engine receives DAS disabled independently of the profile');
assert.ok(elements.get('profile-description').textContent.includes('DAS'),'The active rules description reports the DAS setting');
assert.equal(elements.get('french-rule-list').hidden,true,'French reference information is hidden when DAS is disabled');
E.createShoe=()=>[{r:'9',s:'♦'},{r:'2',s:'♣'},{r:'3',s:'♥'},{r:'8',s:'♦'},{r:'6',s:'♠'},{r:'8',s:'♣'}];
elements.get('reset-bankroll').click();elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('player-total').textContent,'Total : 16','The deterministic pair of eights is dealt');
elements.get('split').click();
assert.equal(elements.get('double').disabled,true,'Doubling is disabled on a split hand when DAS is off');
const splitBankroll=elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ','');
elements.get('double').click();
assert.equal(elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ',''),splitBankroll,'A disabled post-split double cannot debit the bankroll');
elements.get('stand').click();elements.get('stand').click();
assert.equal(elements.get('deal').disabled,false,'Both split hands settle without DAS');
elements.get('double-after-split').value='true';elements.get('double-after-split').change();
assert.equal(store.get('bjfr-double-after-split'),'true','DAS can be restored independently');
assert.equal(E.getProfile('france').doubleAfterSplit,true,'The engine restores DAS after the setting changes');
console.log('DAS setting and post-split double restriction passed.');

// The maximum number of split hands is independent and enforced on re-splits.
elements.get('max-split-hands').value='2';elements.get('max-split-hands').change();
assert.equal(store.get('bjfr-max-split-hands'),'2','The maximum split-hand setting persists locally');
assert.equal(E.getProfile('france').maxSplitHands,2,'The engine exposes the independent split-hand limit');
assert.ok(elements.get('profile-description').textContent.includes('2 mains'),'The rules description reports the split-hand limit');
assert.equal(elements.get('french-rule-list').hidden,true,'A non-reference split limit must not be presented as the French reference profile');
E.createShoe=()=>[{r:'9',s:'♦'},{r:'2',s:'♣'},{r:'3',s:'♥'},{r:'8',s:'♦'},{r:'6',s:'♠'},{r:'8',s:'♣'}];
elements.get('reset-bankroll').click();elements.get('new-shoe').click();elements.get('deal').click();elements.get('split').click();
assert.equal(elements.get('split').disabled,true,'A two-hand limit prevents any further re-splitting');
const maxTwoBankroll=elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ','');
elements.get('split').click();
assert.equal(elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ',''),maxTwoBankroll,'A blocked re-split cannot debit the bankroll');
elements.get('stand').click();elements.get('stand').click();
elements.get('max-split-hands').value='4';elements.get('max-split-hands').change();
assert.equal(store.get('bjfr-max-split-hands'),'4','The split-hand limit can be restored to four');
assert.equal(E.getProfile('france').maxSplitHands,4,'The engine restores the default four-hand limit');
console.log('Maximum split-hand limit and re-split restriction passed.');


// Resplitting aces is an independent table rule; split aces still receive one card each.
assert.equal(E.getProfile('france').resplitAces,false,'Resplitting aces is disabled by default');
E.createShoe=()=>[{r:'10',s:'♣'},{r:'10',s:'♦'},{r:'6',s:'♣'},{r:'7',s:'♦'},{r:'8',s:'♣'},{r:'9',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♦'},{r:'A',s:'♥'},{r:'6',s:'♠'},{r:'A',s:'♠'}];
elements.get('reset-bankroll').click();elements.get('new-shoe').click();elements.get('deal').click();elements.get('split').click();
assert.equal(elements.get('split').disabled,true,'Split aces cannot be resplit under the default rule');
elements.get('resplit-aces').value='true';elements.get('resplit-aces').change();
assert.equal(store.get('bjfr-resplit-aces'),'true','The resplit-aces setting persists locally');
assert.equal(E.getProfile('france').resplitAces,true,'The engine exposes the independent resplit-aces setting');
E.createShoe=()=>[{r:'10',s:'♣'},{r:'10',s:'♦'},{r:'6',s:'♣'},{r:'7',s:'♦'},{r:'8',s:'♣'},{r:'9',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♦'},{r:'A',s:'♥'},{r:'6',s:'♠'},{r:'A',s:'♠'}];
elements.get('new-shoe').click();elements.get('deal').click();elements.get('split').click();
assert.equal(elements.get('split').disabled,false,'A newly formed pair of aces can be resplit when the rule is enabled');
elements.get('split').click();
assert.equal(elements.get('split').disabled,false,'The other split-ace hand can also be resplit when allowed');
elements.get('split').click();
assert.ok(elements.get('hand-index').textContent.includes('/4'),'Resplitting both ace hands respects the four-hand maximum');
elements.get('resplit-aces').value='false';elements.get('resplit-aces').change();
assert.equal(store.get('bjfr-resplit-aces'),'false','The resplit-aces rule can be disabled again');
console.log('Resplitting aces, one-card restriction and maximum split-hand limit passed.');


// Double restrictions are enforced by the button, action handler and persisted setting.
elements.get('double-mode').value='hard-10-11';elements.get('double-mode').change();
assert.equal(store.get('bjfr-double-mode'),'hard-10-11','The double-total restriction persists locally');
assert.equal(E.getProfile('france').doubleMode,'hard-10-11','The engine exposes the selected double-total restriction');
E.createShoe=()=>[{r:'10',s:'♣'},{r:'10',s:'♦'},{r:'4',s:'♣'},{r:'6',s:'♠'},{r:'5',s:'♥'}];
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('double').disabled,true,'A hard 9 cannot double under the hard 10-11 rule');
const restrictedDoubleBankroll=elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ','');
elements.get('double').click();
assert.equal(elements.get('bankroll').textContent.replaceAll(' ','').replaceAll(' ',''),restrictedDoubleBankroll,'A blocked double cannot debit the bankroll');
elements.get('stand').click();
elements.get('double-mode').value='any-two';elements.get('double-mode').change();
assert.equal(store.get('bjfr-double-mode'),'any-two','The any-two double rule can be restored');
console.log('Configurable double totals and live restriction passed.');


// Split aces may be played normally when the one-card restriction is disabled.
elements.get('split-aces-one-card').value='false';elements.get('split-aces-one-card').change();
assert.equal(store.get('bjfr-split-aces-one-card'),'false','The split-ace draw rule persists locally');
assert.equal(E.getProfile('france').splitAcesOneCard,false,'The engine exposes the split-ace draw rule');
E.createShoe=()=>[{r:'10',s:'♣'},{r:'10',s:'♦'},{r:'2',s:'♣'},{r:'8',s:'♦'},{r:'9',s:'♣'},{r:'A',s:'♥'},{r:'6',s:'♠'},{r:'A',s:'♠'}];
elements.get('new-shoe').click();elements.get('deal').click();elements.get('split').click();
assert.equal(elements.get('hit').disabled,false,'A split-ace hand can hit when the one-card restriction is disabled');
assert.equal(elements.get('split').disabled,true,'A split-ace hand cannot resplit when that rule is disabled');
elements.get('hit').click();
assert.equal(elements.get('hit').disabled,false,'The next split-ace hand remains playable');
elements.get('stand').click();elements.get('stand').click();
elements.get('split-aces-one-card').value='true';elements.get('split-aces-one-card').change();
assert.equal(store.get('bjfr-split-aces-one-card'),'true','The one-card-per-ace rule can be restored');
console.log('Configurable split-ace draw restriction passed.');


// Late surrender is available on hole-card tables after peek and on ENHC when the dealer upcard is not an ace.
elements.get('rules-profile').value='usS17';elements.get('rules-profile').change();
elements.get('surrender-option').value='true';elements.get('surrender-option').change();
assert.equal(store.get('bjfr-late-surrender'),'true','Late surrender persists locally');
assert.equal(E.getProfile('usS17').surrender,true,'The engine exposes the independent late-surrender rule');
elements.get('deck-count').value='1';elements.get('deck-count').change();
E.createShoe=()=>{const deck=Array.from({length:1},()=>E.SUITS.flatMap(s=>E.RANKS.map(r=>({r,s})))).flat();const used=[{r:'6',s:'♥'},{r:'10',s:'♠'},{r:'10',s:'♣'},{r:'6',s:'♦'}];for(const card of used){const index=deck.findIndex(c=>c.r===card.r&&c.s===card.s);deck.splice(index,1);}return [...deck,...used.slice().reverse()];};
elements.get('new-shoe').click();
const bankrollBeforeSurrender=Number(store.get('bjfr-bankroll'));
const initialSurrenderBet=Number(elements.get('bet-value').textContent);

elements.get('deal').click();
assert.equal(elements.get('surrender').disabled,false,'Late surrender is available before acting on an original two-card hand');
assert.ok(elements.get('strategy-advice').textContent.includes('ABANDONNER'),'Advanced strategy compares late surrender on an eligible non-pair hand');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Abandonner -0,500'),'The interface displays the exact half-bet surrender EV');
elements.get('surrender').click();
assert.equal(Number(store.get('bjfr-bankroll')),bankrollBeforeSurrender-initialSurrenderBet/2,'Late surrender returns half the original wager');
assert.equal(JSON.parse(store.get('bjfr-session-v1')).round.hands[0].surrendered,true,'The surrendered hand is recorded in the local session');
assert.equal(elements.get('deal').disabled,false,'A surrendered hand ends the round immediately');
E.createShoe=()=>[{r:'A',s:'♠'},{r:'8',s:'♣'},{r:'10',s:'♠'},{r:'8',s:'♥'}];
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('surrender').disabled,true,'A dealer natural discovered by peek prevents surrender');
assert.equal(elements.get('deal').disabled,false,'The dealer-natural peek resolves the round before surrender');
elements.get('rules-profile').value='france';elements.get('rules-profile').change();
E.createShoe=()=>[{r:'10',s:'♣'},{r:'10',s:'♦'},{r:'6',s:'♣'},{r:'9',s:'♠'},{r:'10',s:'♥'}];
elements.get('new-shoe').click();
const enhcBankrollBeforeDeal=Number(elements.get('bankroll').textContent.replace(/[^\\d.-]/g,''));
elements.get('deal').click();
assert.equal(elements.get('surrender').disabled,false,'ENHC surrender is available when the dealer upcard is not an ace');
assert.ok(elements.get('strategy-advice').textContent.includes('ABANDONNER'),'Advanced strategy compares ENHC surrender on an eligible non-pair hand');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Abandonner -0,500'),'ENHC surrender displays the exact half-bet EV');
const enhcBankrollAfterDeal=Number(elements.get('bankroll').textContent.replace(/[^\\d.-]/g,''));
const enhcInitialBet=enhcBankrollBeforeDeal-enhcBankrollAfterDeal;
elements.get('surrender').click();
assert.equal(Number(elements.get('bankroll').textContent.replace(/[^\\d.-]/g,'')),enhcBankrollAfterDeal+enhcInitialBet/2,'ENHC surrender returns half the original wager');
E.createShoe=()=>[{r:'10',s:'♣'},{r:'A',s:'♠'},{r:'8',s:'♥'}];
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('surrender').disabled,true,'ENHC surrender is unavailable when the dealer upcard is an ace');
elements.get('decline-insurance').click();
assert.equal(elements.get('surrender').disabled,true,'Declining ENHC insurance does not enable surrender against a dealer ace');
elements.get('stand').click();
elements.get('surrender-option').value='false';elements.get('surrender-option').change();
console.log('Late surrender eligibility, settlement and ENHC upcard restriction passed.');


// Phase A: exact split EV on an ENHC S17 table with two hands maximum.
elements.get('max-split-hands').value='2';elements.get('max-split-hands').change();
E.createShoe=()=>[{r:'10',s:'♣'},{r:'10',s:'♦'},{r:'10',s:'♥'},{r:'10',s:'♠'},{r:'8',s:'♣'},{r:'6',s:'♠'},{r:'8',s:'♦'}];
elements.get('new-shoe').click();elements.get('deal').click();
assert.ok(elements.get('strategy-advice').textContent.includes('SÉPARER'),'Advanced strategy recommends splitting when the exact shared-shoe EV is best');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Séparer +2,000'),'The interface displays the exact joint EV of both split hands');
elements.get('split').click();
elements.get('stand').click();elements.get('stand').click();
assert.equal(elements.get('deal').disabled,false,'Both split hands settle after the dealer completes the shared shoe');
console.log('Phase A split EV UI and settlement integration passed.');
 
// Phase B2: live re-split advice must use every hand in the current round.
elements.get('max-split-hands').value='3';elements.get('max-split-hands').change();
elements.get('reset-bankroll').click();
if(elements.get('strategy-mode-toggle').textContent!=='Mode avancé : activé')elements.get('strategy-mode-toggle').click();
E.createShoe=()=>[
  {r:'8',s:'♠'},{r:'6',s:'♦'},{r:'8',s:'♥'},
  {r:'8',s:'♣'},{r:'10',s:'♠'},
  {r:'10',s:'♦'},{r:'2',s:'♣'},{r:'3',s:'♦'},{r:'4',s:'♥'},{r:'5',s:'♠'}
].reverse();
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('player-total').textContent,'Total : 16','The deterministic initial hand must be a pair of eights');
assert.equal(elements.get('split').disabled,false,'The bankroll and three-hand limit must allow the initial split');
elements.get('split').click();
assert.equal(elements.get('hand-index').textContent,'· 1/2','The first split hand remains active for the live re-split decision');
assert.equal(elements.get('player-total').textContent,'Total : 16','The first split hand is a pair of eights after its draw');
assert.ok(elements.get('strategy-detail').textContent.includes('état complet de la table'),'Live re-split advice identifies its complete table-state calculation');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Séparer '),'The live table EV panel includes the re-split action value');
elements.get('stand').click();elements.get('stand').click();
assert.equal(elements.get('deal').disabled,false,'The Phase B2 table round must be completed before changing ace rules');
elements.get('max-split-hands').value='2';elements.get('max-split-hands').change();
console.log('Phase B2 live table re-split advice integration passed.');
 
// Phase C: exact initial ace split EV and forced live ace re-split.
elements.get('max-split-hands').value='3';elements.get('max-split-hands').change();
elements.get('resplit-aces').value='true';elements.get('resplit-aces').change();
elements.get('split-aces-one-card').value='true';elements.get('split-aces-one-card').change();
elements.get('reset-bankroll').click();
E.createShoe=()=>[
  {r:'K',s:'♣'},{r:'Q',s:'♦'},{r:'J',s:'♣'},{r:'10',s:'♦'},
  {r:'10',s:'♠'},{r:'A',s:'♦'},{r:'A',s:'♥'},{r:'6',s:'♥'},{r:'A',s:'♠'}
];
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('player-total').textContent,'Total : 12','Initial ace pair must be dealt before the split decision');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Séparer +2,333'),'Initial split EV weights the chance of a forced future ace re-split');
elements.get('split').click();
assert.equal(elements.get('player-total').textContent,'Total : 12','The first split ace receives one card and remains locked as a pair');
assert.equal(elements.get('split').disabled,false,'A locked pair of aces may be re-split when the rule is enabled');
assert.ok(elements.get('strategy-detail').textContent.includes('état complet de la table'),'Live ace re-split advice uses the full table state');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Re-séparer +3,000'),'The interface displays the exact live ace re-split EV');
elements.get('split').click();
assert.equal(elements.get('deal').disabled,false,'The forced ace re-split and shared dealer settlement complete the round');
assert.equal(JSON.parse(store.get('bjfr-session-v1')).round.hands.length,3,'The live ace re-split creates exactly three hands');
elements.get('resplit-aces').value='false';elements.get('resplit-aces').change();
elements.get('max-split-hands').value='2';elements.get('max-split-hands').change();
console.log('Phase C ace split, one-card rule and live re-split integration passed.');
 
// Phase D1: hole-card split EV conditions on a successful peek and latent hole-card distribution.
elements.get('rules-profile').value='usS17';elements.get('rules-profile').change();
elements.get('max-split-hands').value='2';elements.get('max-split-hands').change();
elements.get('reset-bankroll').click();
E.createShoe=()=>[
  {r:'10',s:'♣'},{r:'4',s:'♥'},{r:'3',s:'♦'},{r:'2',s:'♠'},{r:'A',s:'♣'},
  {r:'5',s:'♠'},{r:'8',s:'♥'},{r:'10',s:'♦'},{r:'8',s:'♠'}
];
elements.get('new-shoe').click();elements.get('deal').click();
assert.equal(elements.get('player-total').textContent,'Total : 16','The hole-card test begins with a pair of eights');
assert.ok(elements.get('strategy-detail').textContent.includes('peek'),'Hole-card split advice must identify the peek-conditioned calculation');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Séparer '),'The US S17 table displays exact initial split EV when the hidden card is supplied');
elements.get('split').click();elements.get('stand').click();elements.get('stand').click();
assert.equal(elements.get('deal').disabled,false,'The hole-card split round settles after revealing the same latent dealer card');
elements.get('rules-profile').value='france';elements.get('rules-profile').change();
console.log('Phase D1 hole-card split EV integration passed.');
 
// Phase D2: live hole-card ace re-splitting uses all table hands and one latent dealer card.
elements.get('rules-profile').value='usS17';elements.get('rules-profile').change();
elements.get('max-split-hands').value='3';elements.get('max-split-hands').change();
elements.get('resplit-aces').value='true';elements.get('resplit-aces').change();
elements.get('split-aces-one-card').value='true';elements.get('split-aces-one-card').change();
elements.get('reset-bankroll').click();
E.createShoe=()=>[
  {r:'K',s:'♣'},{r:'Q',s:'♦'},{r:'J',s:'♥'},{r:'10',s:'♠'},
  {r:'A',s:'♣'},{r:'6',s:'♣'},{r:'A',s:'♥'},{r:'A',s:'♦'},{r:'A',s:'♠'}
];
elements.get('new-shoe').click();elements.get('deal').click();
elements.get('decline-insurance').click();
assert.equal(elements.get('player-total').textContent,'Total : 12','The US live ace test begins with a pair of aces');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Séparer '),'The US initial ace split EV is available with the latent hole card');
elements.get('split').click();
assert.equal(elements.get('player-total').textContent,'Total : 12','The first US split ace receives one card and is locked');
assert.equal(elements.get('split').disabled,false,'A locked US ace pair can be re-split when the rule is enabled');
assert.ok(elements.get('strategy-detail').textContent.includes('état complet de la table'),'US live ace re-split advice uses the full table and latent hole card');
assert.ok(elements.get('strategy-ev-values').textContent.includes('Re-séparer +3,000'),'US live ace re-split EV is calculated jointly');
elements.get('split').click();
assert.equal(elements.get('deal').disabled,false,'US live ace re-split settles against the single revealed dealer hand');
assert.equal(JSON.parse(store.get('bjfr-session-v1')).round.hands.length,3,'US live ace re-split creates three hands');
elements.get('resplit-aces').value='false';elements.get('max-split-hands').value='2';elements.get('max-split-hands').change();
elements.get('rules-profile').value='france';elements.get('rules-profile').change();
console.log('Phase D2 live hole-card ace re-split integration passed.');






// ENHC insurance probability is evaluated over the optimal main-hand policy,
// because the dealer's second card is drawn after all player decisions.
const enhcInsuranceEVStore=new Map([['bjfr-advanced-strategy','true']]);
const enhcInsuranceEVStorage={getItem:key=>enhcInsuranceEVStore.has(key)?enhcInsuranceEVStore.get(key):null,setItem:(key,value)=>enhcInsuranceEVStore.set(key,String(value))};
const enhcInsuranceEVElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const enhcInsuranceEVDocument={...document,getElementById:id=>enhcInsuranceEVElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const enhcInsuranceEVWindow={addEventListener(){}};
const enhcInsuranceEVContext={...context,document:enhcInsuranceEVDocument,window:enhcInsuranceEVWindow,localStorage:enhcInsuranceEVStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),enhcInsuranceEVContext);
enhcInsuranceEVDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),enhcInsuranceEVContext);
enhcInsuranceEVContext.window.BJEngine.createShoe=()=>[
  {r:'2',s:'♣'},{r:'3',s:'♦'},{r:'4',s:'♥'},{r:'5',s:'♠'},
  {r:'10',s:'♣'},{r:'A',s:'♥'},{r:'8',s:'♠'}
];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),enhcInsuranceEVContext);
enhcInsuranceEVElements.get('deal').click();
assert.equal(enhcInsuranceEVElements.get('insure').disabled,false,'ENHC insurance remains available when the dealer shows an ace');
const enhcInsuranceEVText=enhcInsuranceEVElements.get('strategy-ev-values').textContent;
assert.equal(enhcInsuranceEVElements.get('strategy-ev-values').hidden,false,'Advanced mode displays the exact policy-based ENHC insurance calculation');
assert.ok(enhcInsuranceEVText.includes('politique optimale de la main principale'),'ENHC insurance probability must be explicitly conditional on the optimal main-hand policy');
assert.ok(enhcInsuranceEVText.includes('0,00 %'),'The finite-shoe test must show the exact 0% dealer-natural probability');
assert.ok(enhcInsuranceEVText.includes('-0,500'),'The displayed insurance EV must be -0.5 initial bets when the probability is zero');
assert.ok(!enhcInsuranceEVText.includes('indisponible'),'A supported exact ENHC policy must not show the unavailable-result fallback');
const enhcInsuranceTemplate='Assurance — probabilité de blackjack du croupier selon la politique optimale de la main principale : {pct} %. EV nette par mise initiale : {ev} unité(s) de mise.';
enhcInsuranceEVContext.window.BJFR_I18N.setLanguage('en');
assert.equal(enhcInsuranceEVContext.window.BJFR_I18N.t(enhcInsuranceTemplate),'Insurance — dealer blackjack probability under the optimal main-hand policy: {pct}%. Net EV per initial wager: {ev} betting unit(s).','The exact ENHC policy-based insurance result must be translated into English');
enhcInsuranceEVContext.window.BJFR_I18N.setLanguage('es');
assert.equal(enhcInsuranceEVContext.window.BJFR_I18N.t(enhcInsuranceTemplate),'Seguro — probabilidad de blackjack del crupier según la política óptima de la mano principal: {pct} %. EV neto por apuesta inicial: {ev} unidad(es) de apuesta.','The exact ENHC policy-based insurance result must be translated into Spanish');
console.log('Exact ENHC policy-based insurance EV integration and translations passed.');


// A resumable round must point at an unfinished hand. Otherwise the UI restores
// a completed hand as current and leaves the remaining hand(s) inaccessible.
function restoreSessionForActiveHandCheck(session){
  const storageMap=new Map([['bjfr-session-v1',JSON.stringify(session)]]);
  const storage={getItem:key=>storageMap.has(key)?storageMap.get(key):null,setItem:(key,value)=>storageMap.set(key,String(value)),removeItem:key=>storageMap.delete(key)};
  const localElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
  const localDocument={...document,getElementById:id=>localElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
  const localWindow={addEventListener(){}};
  const localContext={...context,document:localDocument,window:localWindow,localStorage:storage,module:{exports:{}}};
  vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),localContext);
  localDocument.onReady?.();
  vm.runInNewContext(fs.readFileSync('engine.js','utf8'),localContext);
  localContext.window.BJEngine.createShoe=()=>[{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'},{r:'5',s:'♥'}];
  vm.runInNewContext(fs.readFileSync('app.js','utf8'),localContext);
  return {elements:localElements,storageMap};
}
const activeHandSessionBase={
  shoe:[{cut:true},{r:'2',s:'♠'}],cutReached:false,runningCount:0,bet:10,active:0,
  profileId:'france',decks:6,blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',
  maxSplitHands:4,resplitAces:false,splitAcesOneCard:true,surrender:false,
  round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[
    {cards:[{r:'10',s:'♠'},{r:'8',s:'♦'}],bet:10,done:true,locked:false,fromSplit:true,fromAces:false},
    {cards:[{r:'9',s:'♣'},{r:'7',s:'♦'}],bet:10,done:false,locked:false,fromSplit:true,fromAces:false}
  ],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false}
};
const staleActiveHand=restoreSessionForActiveHandCheck(activeHandSessionBase);
assert.equal(staleActiveHand.elements.get('player-total').textContent,'','A session pointing at a completed hand must be rejected instead of restoring an unusable turn');
assert.equal(staleActiveHand.elements.get('deal').disabled,false,'Rejecting a stale active-hand pointer must leave a fresh round available');
const validActiveHand=restoreSessionForActiveHandCheck({...activeHandSessionBase,active:1});
assert.equal(validActiveHand.elements.get('player-total').textContent,'Total : 16','A legitimate round with an earlier completed hand must restore its current unfinished hand');
assert.equal(validActiveHand.elements.get('deal').disabled,true,'A valid multi-hand round must remain in progress after restoration');
console.log('Active-hand session pointer integrity passed.');


// A natural player hand is already complete when the ENHC insurance offer is
// rendered, so no active-hand advice exists. The UI must still request the
// exact policy probability directly from the composition solver.
const enhcNaturalInsuranceStore=new Map([['bjfr-advanced-strategy','true']]);
const enhcNaturalInsuranceStorage={getItem:key=>enhcNaturalInsuranceStore.has(key)?enhcNaturalInsuranceStore.get(key):null,setItem:(key,value)=>enhcNaturalInsuranceStore.set(key,String(value))};
const enhcNaturalInsuranceElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const enhcNaturalInsuranceDocument={...document,getElementById:id=>enhcNaturalInsuranceElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const enhcNaturalInsuranceWindow={addEventListener(){}};
const enhcNaturalInsuranceContext={...context,document:enhcNaturalInsuranceDocument,window:enhcNaturalInsuranceWindow,localStorage:enhcNaturalInsuranceStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),enhcNaturalInsuranceContext);
enhcNaturalInsuranceDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),enhcNaturalInsuranceContext);
enhcNaturalInsuranceContext.window.BJEngine.createShoe=()=>[
  {r:'2',s:'♣'},{r:'3',s:'♦'},{r:'4',s:'♥'},{r:'10',s:'♠'},
  {r:'K',s:'♣'},{r:'A',s:'♥'},{r:'A',s:'♠'}
];
vm.runInNewContext(fs.readFileSync('app.js','utf8'),enhcNaturalInsuranceContext);
enhcNaturalInsuranceElements.get('deal').click();
assert.equal(enhcNaturalInsuranceElements.get('insure').disabled,false,'ENHC insurance remains available with a natural player hand');
const enhcNaturalInsuranceText=enhcNaturalInsuranceElements.get('strategy-ev-values').textContent;
assert.ok(enhcNaturalInsuranceText.includes('25,00 %'),'A natural player hand must still show the exact 25% dealer-natural probability');
assert.ok(enhcNaturalInsuranceText.includes('-0,125'),'A 25% dealer-natural probability must yield -0.125 initial bets of net insurance EV');
assert.ok(enhcNaturalInsuranceText.includes('politique optimale de la main principale'),'The natural-hand probability must retain its policy qualification');
console.log('ENHC natural-player insurance policy integration passed.');


// Split labels, dynamic hand-count suffixes and split-limit warnings must
// not fall back to French in either supported translation.
enhcNaturalInsuranceContext.window.BJFR_I18N.setLanguage('en');
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t('Séparer'),'Split','The split action must be translated into English');
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t(' / 5 mains'),' / 5 hands','The dynamic hand-count suffix must be translated into English');
enhcNaturalInsuranceContext.window.BJFR_I18N.setLanguage('es');
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t('Séparer'),'Dividir','The split action must be translated into Spanish');
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t('mains'),'manos','The hand-count noun must be translated into Spanish');
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t(' / 5 mains'),' / 5 manos','The dynamic hand-count suffix must be translated into Spanish');
const splitWarning=' Le tableau de base ne couvre pas toutes les limites de partage ; certaines configurations conservent le conseil de référence sans EV exacte.';
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t(splitWarning),' La tabla básica no cubre todos los límites de división; algunas configuraciones conservan la recomendación de referencia sin EV exacta.','The split-limit warning must be translated into Spanish');
const splitLimitWarning=' Le tableau de base suppose une limite de quatre mains ; l’EV des splits n’est pas calculée pour cette limite personnalisée.';
enhcNaturalInsuranceContext.window.BJFR_I18N.setLanguage('en');
assert.equal(enhcNaturalInsuranceContext.window.BJFR_I18N.t(splitLimitWarning),' The basic chart assumes a four-hand limit; split EV is not calculated for this custom limit.','The custom split-limit warning must be translated into English');
console.log('Split labels, dynamic hand-count suffixes and split-limit warnings passed.');

 
// Locked split-ace hands must be auto-completed when the hand limit prevents
// another resplit; otherwise the player has no legal action and the round stalls.
const lockedAceLimitStore=new Map([
  ['bjfr-max-split-hands','2'],['bjfr-resplit-aces','true'],['bjfr-split-aces-one-card','true'],
  ['bjfr-session-v1',JSON.stringify({
    shoe:[{cut:true},{r:'2',s:'♠'},{r:'3',s:'♣'},{r:'4',s:'♦'}],
    cutReached:false,runningCount:0,bet:10,active:0,profileId:'france',decks:6,
    blackjackPayout:1.5,doubleAfterSplit:true,doubleMode:'any-two',maxSplitHands:2,
    resplitAces:true,splitAcesOneCard:true,surrender:false,
    round:{dealer:[{r:'6',s:'♥'}],dealerHole:null,hands:[
      {cards:[{r:'A',s:'♠'},{r:'A',s:'♥'}],bet:10,done:false,locked:true,fromSplit:true,fromAces:true},
      {cards:[{r:'A',s:'♦'},{r:'A',s:'♣'}],bet:10,done:false,locked:true,fromSplit:true,fromAces:true}
    ],insuranceOffer:false,insuranceTaken:false,insurance:0,done:false}
  })]
]);
const lockedAceLimitStorage={getItem:key=>lockedAceLimitStore.has(key)?lockedAceLimitStore.get(key):null,setItem:(key,value)=>lockedAceLimitStore.set(key,String(value)),removeItem:key=>lockedAceLimitStore.delete(key)};
const lockedAceLimitElements=new Map(ids.map(id=>[id,new FakeElement(id)]));
const lockedAceLimitDocument={...document,getElementById:id=>lockedAceLimitElements.get(id)||new FakeElement(id),querySelectorAll:document.querySelectorAll.bind(document)};
const lockedAceLimitWindow={addEventListener(){}};
const lockedAceLimitContext={...context,document:lockedAceLimitDocument,window:lockedAceLimitWindow,localStorage:lockedAceLimitStorage,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),lockedAceLimitContext);
lockedAceLimitDocument.onReady?.();
vm.runInNewContext(fs.readFileSync('engine.js','utf8'),lockedAceLimitContext);
vm.runInNewContext(fs.readFileSync('app.js','utf8'),lockedAceLimitContext);
assert.equal(lockedAceLimitElements.get('deal').disabled,false,'A restored locked-ace round at the split-hand limit must settle instead of remaining stuck');
assert.equal(JSON.parse(lockedAceLimitStore.get('bjfr-session-v1')).round.done,true,'Unavailable locked ace hands must be completed and the restored round settled');
