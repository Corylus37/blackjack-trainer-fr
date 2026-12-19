const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const app=fs.readFileSync('app.js','utf8');
const i18nSource=fs.readFileSync('i18n.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'HTML ids must be unique');
const missing=[...app.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]).filter(id=>!ids.includes(id));
assert.deepEqual([...new Set(missing)],[],'Every app.js element reference must exist in index.html');
assert.ok(html.indexOf('engine.js')<html.indexOf('app.js'),'Engine must load before app');
assert.ok(html.includes('Version 1.3 · Profils internationaux'),'Footer must identify the current international profile release');
assert.ok(i18nSource.includes("'Version 1.3 · Profils internationaux':'Version 1.3 · International rules profiles'")&&i18nSource.includes("'Version 1.3 · Profils internationaux':'Versión 1.3 · Perfiles internacionales'"),'Footer version label must have English and Spanish translations');
assert.ok(html.includes('strategy-mode-toggle'),'Advanced strategy toggle must exist');
assert.ok(app.includes('bjfr-advanced-strategy'),'Advanced strategy preference must persist locally');
assert.ok(html.includes('id="blackjack-payout"')&&app.includes('bjfr-blackjack-payout'),'The independent 3:2/6:5 payout selector must be present and persistent');
assert.ok(html.includes('id="double-after-split"')&&app.includes('bjfr-double-after-split'),'The independent DAS selector must be present and persistent');
assert.ok(html.includes('id="double-mode"')&&app.includes('bjfr-double-mode'),'The independent double-total restriction selector must be present and persistent');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function canDouble')&&app.includes('E.canDouble(h.cards,ruleProfile,h.fromSplit)'),'The engine and live action handler must enforce double restrictions');
assert.ok(html.includes('id="max-split-hands"')&&app.includes('bjfr-max-split-hands'),'The independent maximum split-hand selector must be present and persistent');
assert.ok(html.includes('id="resplit-aces"')&&app.includes('bjfr-resplit-aces'),'The independent resplit-aces selector must be present and persistent');
assert.ok(html.includes('id="split-aces-one-card"')&&app.includes('bjfr-split-aces-one-card'),'The split-ace one-card rule must be configurable and persistent');
assert.ok(html.includes('id="surrender-option"')&&html.includes('id="surrender"')&&app.includes('bjfr-late-surrender'),'Late surrender must be configurable and available as a table action');
assert.ok(app.includes('profile.noHoleCard')&&app.includes("round.dealer[0]?.r==='A'")&&app.includes('h.surrendered=true'),'Late surrender must support ENHC only when the dealer upcard is not an ace and settle explicitly');
assert.ok(app.includes("if(playing&&!$('surrender').disabled)"),'The surrender EV disclaimer must only appear when the action is available');
assert.ok(fs.readFileSync('engine.js','utf8').includes('surrender!==null&&surrender>values[action]')&&app.includes('surrenderEV=Number.isFinite(advice.values.surrender)'),'The exact surrender EV must be compared and displayed in advanced mode');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function setSplitAcesOneCard'),'The engine must expose the split-ace draw rule');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function setResplitAces')&&app.includes('selectedResplitAces'),'The engine and live split handler must enforce resplitting aces');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function setMaxSplitHands')&&app.includes('round.hands.length>=selectedMaxSplitHands'),'The engine and live action handler must enforce the split-hand limit');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function setDoubleAfterSplit')&&app.includes('E.canDouble(h.cards,ruleProfile,h.fromSplit)'),'The engine and live action handler must enforce DAS');
assert.ok(app.includes('hand.bet*(1+E.getProfile(ruleProfile).blackjackPayout)'),'Natural blackjack settlement must use the selected payout');
assert.ok(app.includes('E.getProfile(ruleProfile).holeCard?round.dealerHole:null'),'US finite-shoe EV must include the hidden dealer card as unseen composition');
assert.ok(app.includes('E.insuranceEV(unseen'),'Advanced mode must expose finite-shoe insurance EV when an ace is showing');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function insuranceEV'),'Engine must calculate insurance EV from unseen cards');
assert.ok(sw.includes('blackjack-trainer-global-v22'),'Service worker cache must be versioned for the update');
assert.ok(sw.includes('./engine.js'),'Offline cache must include the engine');
assert.ok(manifest.name&&manifest.start_url&&manifest.display==='standalone','PWA manifest must be complete');
for(const tab of ['table','count','academy','learn']) assert.ok(html.includes('id="'+tab+'"'),'Missing '+tab+' panel');
console.log('Site integrity: all checks passed.');

const i18n=fs.readFileSync('i18n.js','utf8');
assert.ok(i18n.includes('Insurance — dealer blackjack probability: ')&&i18n.includes('Seguro — probabilidad de blackjack del crupier: '),'Insurance EV explanation must be translated into English and Spanish');
const dynamicTranslations=[
  'Paire à séparer : le tableau de référence suggère cette action. L’EV exacte du split n’est disponible que lorsque le solveur du profil sélectionné termine dans son périmètre ; vérifie les valeurs EV affichées ci-dessous.',
  'Paire : la recommandation vient du tableau de référence six jeux. Le calcul exact des actions sur cette paire peut être indisponible pour cette configuration ou dépasser la limite de calcul ; aucune EV partielle n’est alors affichée.',
  'EV exacte du partage indisponible pour cette situation ; le conseil suit le tableau de référence. Aucune EV partielle n’est affichée.',
  'Paire : le conseil suit le tableau de référence six jeux ; les EV exactes des actions ne sont pas disponibles pour cette situation.',
  'Le tableau classique reste une référence six jeux ; sur la table, le mode EV par composition tient compte des cartes restantes et calcule aussi le partage dans les profils et situations pris en charge. Au-delà du périmètre modélisé ou du plafond de 250 000 états, aucune EV partielle n’est affichée.',
  'La carte fermée n’est pas disponible dans cet état ; seul le conseil du tableau de référence est affiché.',
  ' Le tableau classique ne compare pas l’abandon tardif ; le mode avancé le compare lorsque cette main initiale y est admissible.',
  'Le croupier n’a pas blackjack. L’assurance est perdue ; la manche continue.',
  'Blackjack du croupier confirmé au contrôle. ',
  'Le croupier montre un As : assurance possible.',
  'Termine la manche avant de changer le nombre de jeux.',
  'Nouvelle séquence',
  'Re-séparation des As désactivée : cette paire ne peut pas être re-séparée.',
  'Re-séparation des As autorisée : l’EV de cette décision n’est pas calculée.',
  'Les As séparés peuvent être joués normalement ; la re-séparation reste désactivée.'
];
for(const phrase of dynamicTranslations)assert.ok(i18n.includes(phrase),'Missing dynamic translation source: '+phrase);
assert.ok(i18n.includes("'Total : ':'Total: '"),'Player and dealer totals must be translated into English and Spanish');
assert.ok(i18n.includes("'Configuration : ':'Configuration: '")&&i18n.includes("'Configuration : ':'Configuración: '"),'The generic profile configuration label must be translated in both languages');
const vm=require('node:vm');
for(const language of ['en','es']){
  const window={};
  const context={window,document:{addEventListener(){}},localStorage:{getItem:()=>language},navigator:{language},console};
  vm.runInNewContext(i18n,context);
  assert.equal(window.BJFR_I18N.t('Total : 16'),'Total: 16','Dynamic player and dealer totals must be translated in '+language);
  const configuration=window.BJFR_I18N.t('Configuration : 6 jeu(x) · règles de la variante sélectionnée.');
  assert.ok(!configuration.startsWith('Configuration :'),'Dynamic configuration labels must be translated in '+language);
  const unavailableSplit='EV exacte du partage indisponible pour cette situation ; le conseil suit le tableau de référence. Aucune EV partielle n’est affichée.';
  const translatedSplit=window.BJFR_I18N.t(unavailableSplit);
  assert.ok(!translatedSplit.includes('EV exacte du partage'),'Split EV fallback must be translated in '+language);
  assert.ok(translatedSplit.includes(language==='en'?'Exact split EV is unavailable':'El EV exacto de dividir no está disponible'),'Split EV fallback must use the correct language in '+language);
  const unavailablePair='Paire : le conseil suit le tableau de référence six jeux ; les EV exactes des actions ne sont pas disponibles pour cette situation.';
  assert.ok(window.BJFR_I18N.t(unavailablePair).includes(language==='en'?'exact action EVs are unavailable':'los EV exactos de las acciones no están disponibles'),'Pair action fallback must be translated in '+language);
  const splitAceFeedback=[
    ['Re-séparation des As désactivée : cette paire ne peut pas être re-séparée.','Ace resplitting is disabled','La nueva división de ases está desactivada'],
    ['Re-séparation des As autorisée : l’EV de cette décision n’est pas calculée.','Ace resplitting is allowed','Se permite volver a dividir ases'],
    ['Les As séparés peuvent être joués normalement ; la re-séparation reste désactivée.','Split aces may be played normally','Los ases divididos se pueden jugar normalmente']
  ];
  for(const [source,en,es] of splitAceFeedback){
    const translated=window.BJFR_I18N.t(source);
    assert.ok(translated.includes(language==='en'?en:es),'Split-ace live feedback must be translated in '+language+': '+source);
  }
  const academyScope='Le tableau classique reste une référence six jeux ; sur la table, le mode EV par composition tient compte des cartes restantes et calcule aussi le partage dans les profils et situations pris en charge. Au-delà du périmètre modélisé ou du plafond de 250 000 états, aucune EV partielle n’est affichée.';
  const translatedAcademy=window.BJFR_I18N.t(academyScope);
  assert.ok(!translatedAcademy.includes('Le tableau classique')&&translatedAcademy.includes(language==='en'?'250,000-state limit':'límite de 250.000 estados'),'Academy profile description must describe pair EV scope in '+language);
  const hiddenCardMessage='La carte fermée n’est pas disponible dans cet état ; seul le conseil du tableau de référence est affiché.';
  assert.ok(!window.BJFR_I18N.t(hiddenCardMessage).includes('La carte fermée'),'Hole-card fallback must be translated in '+language);
  const surrenderMessage=' Le tableau classique ne compare pas l’abandon tardif ; le mode avancé le compare lorsque cette main initiale y est admissible.';
  assert.ok(!window.BJFR_I18N.t(surrenderMessage).includes('abandon tardif'),'Late-surrender eligibility note must be translated in '+language);
  const yes=window.BJFR_I18N.t('Oui'),no=window.BJFR_I18N.t('Non');
  const profileLabel=key=>window.BJFR_I18N.formatProfileMessage(key,{});
  const profileValues=(decks,soft17,hole,splitMode,overrides={})=>({
    decks,soft17,
    holeCard:profileLabel(hole),
    splitMode:profileLabel(splitMode),
    payout:'3:2',das:yes,splitLimit:'4',resplitAces:no,
    splitAces:profileLabel('profile.splitAces.oneCard'),
    doubleMode:window.BJFR_I18N.t('Sur les deux premières cartes'),
    surrender:no,...overrides
  });
  const frFrance=window.BJFR_I18N.formatProfileMessage('profile.description.france',profileValues(6,'S17','profile.holeCard.enhc','profile.split.sameValue'));
  const frUS=window.BJFR_I18N.formatProfileMessage('profile.description.usS17',profileValues(6,'S17','profile.holeCard.peek','profile.split.sameRank'));
  const frH17=window.BJFR_I18N.formatProfileMessage('profile.description.usH17',profileValues(8,'H17','profile.holeCard.peek','profile.split.sameRank'));
  if(language==='en')assert.ok(frFrance.includes('French-framework example')&&frFrance.includes('6 deck(s)')&&frFrance.includes('S17')&&frFrance.includes('no dealer hole card'),'English ENHC profile description must render its translated template and selected rules: '+JSON.stringify({frFrance,profileValues:profileValues(6,'S17','profile.holeCard.enhc','profile.split.sameValue')}));
  else assert.ok(frFrance.includes('Ejemplo inspirado en el marco francés')&&frFrance.includes('6 mazo(s)')&&frFrance.includes('S17')&&frFrance.includes('sin carta oculta'),'Spanish ENHC profile description must render its translated template and selected rules');
  if(language==='en')assert.ok(frUS.includes('US-style example')&&frUS.includes('peek')&&frUS.includes('same rank'),'English US S17 profile must describe hole card and rank-based splitting');
  else assert.ok(frUS.includes('Ejemplo de tipo estadounidense')&&frUS.includes('peek')&&frUS.includes('mismo rango'),'Spanish US S17 profile must describe hole card and rank-based splitting');
  assert.ok(frH17.includes('H17')&&frH17.includes(language==='en'?'8 deck(s)':'8 mazo(s)'),'US H17 profile must retain H17 and an independently selected deck count');
  assert.ok(!frUS.includes('(ENHC)')&&!frFrance.includes('(peek)'),'ENHC and hole-card descriptions must never be conflated');
  const personalizedFrance=window.BJFR_I18N.formatProfileMessage('profile.description.france',profileValues(4,'S17','profile.holeCard.enhc','profile.split.sameValue',{
    payout:'6:5',das:no,splitLimit:'2',resplitAces:yes,
    splitAces:profileLabel('profile.splitAces.playable'),
    doubleMode:window.BJFR_I18N.t('Totaux durs 9–11'),surrender:yes
  }));
  assert.ok(personalizedFrance.includes('4')&&personalizedFrance.includes('6:5')&&personalizedFrance.includes(language==='en'?'2 split hands':'2 manos tras dividir'),'Personalized French profile must reflect the selected independent settings');
  const academy=window.BJFR_I18N.formatProfileMessage('profile.academy.summary',{
    profile:profileLabel('profile.name.usH17'),...profileValues(8,'H17','profile.holeCard.peek','profile.split.sameRank',{
      payout:'6:5',das:no,splitLimit:'3',resplitAces:yes,
      doubleMode:window.BJFR_I18N.t('Totaux durs 10–11'),
      splitAces:profileLabel('profile.splitAces.playable'),surrender:yes
    })
  });
  assert.ok(academy.includes('H17')&&academy.includes('6:5')&&academy.includes('3')&&academy.includes('10–11'),'Academy summary must render customized settings in '+language);
  const profileMessages=[frFrance,frUS,frH17,personalizedFrance,academy];
  for(const message of profileMessages){
    assert.ok(!message.includes('{')&&!message.includes('}'),'Profile message must not expose an unsubstituted parameter in '+language+': '+message);
    if(language==='en')assert.ok(!/[àâçéèêëîïôûùüÿœ]/i.test(message),'English profile message must not leak French accents: '+message);
    if(language==='es')assert.ok(!message.includes('Configuration')&&!message.includes('Paiement du blackjack'),'Spanish profile message must not retain French source fragments: '+message);
  }
}
const css=fs.readFileSync('styles.css','utf8');
assert.ok(sw.includes('./i18n.js'),'Offline cache must include the language layer');
assert.ok(html.includes('id="language-select"'),'Language selector must be available');
assert.ok(app.includes("BJFR_I18N.t('Niveau')")&&app.includes("BJFR_I18N.t('mains')"),'Dynamic level and daily challenge labels must use the active language');
assert.ok(i18n.includes("'Niveau':'Level'")&&i18n.includes("'Niveau':'Nivel'")&&i18n.includes("'mains':'hands'")&&i18n.includes("'mains':'manos'"),'Dynamic progress labels must be translated in English and Spanish');
assert.ok(html.includes('aria-label="Diminuer la mise"')&&html.includes('aria-label="Augmenter la mise"'),'Bet adjustment buttons must have descriptive accessible names');
assert.ok(html.includes('<label for="bet-value">Mise virtuelle</label>')&&html.includes('<output id="bet-value"'),'The virtual bet value must be programmatically labelled');
assert.ok(html.includes('aria-label="Moins un"')&&html.includes('aria-label="Plus un"'),'Hi-Lo answer controls must have descriptive accessible names');
assert.ok(html.includes('aria-hidden="true">♠</span>'),'The decorative brand suit must be hidden from assistive technology');
assert.ok(html.includes('role="progressbar"')&&html.includes('aria-valuemin="0"')&&html.includes('aria-valuemax="5"'),'The daily challenge progress must expose accessible progress values');
assert.ok(html.includes('id="player-total" class="total" aria-live="polite"')&&html.includes('id="dealer-total" class="total" aria-live="polite"'),'Player and dealer totals must be announced to assistive technology');

assert.ok(html.includes('class="skip-link" href="#main-content"'),'A keyboard skip link must be available');
assert.ok(i18n.includes("'Aller au contenu principal':'Skip to main content'")&&i18n.includes("'Aller au contenu principal':'Ir al contenido principal'"),'The keyboard skip link must be translated in all supported languages');
assert.ok(css.includes('.skip-link:focus'),'The keyboard skip link must become visible on focus');
assert.ok(css.includes('.action-grid{grid-template-columns:repeat(4,minmax(0,1fr))')&&css.includes('min-height:46px'),'Table actions must use balanced rows and accessible touch targets');
assert.ok(css.includes('grid-template-columns:repeat(3,minmax(0,1fr))'),'Table actions must reflow to three columns on narrow screens');
assert.ok(html.includes('<main id="main-content">'),'Main content must have a skip-link target');
assert.ok(html.includes('<nav class="tabs" aria-label="Navigation principale">'),'Primary navigation must have an accessible label');
assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'),'Animations must respect reduced-motion preferences');
assert.ok(css.includes('--focus:#f4d28e'),'A visible accessible focus token must be defined');
assert.ok(css.includes('.felt:before'),'The blackjack table must have a refined inner table border');
assert.ok(html.includes('./i18n.js'),'Language layer must load before the app');
assert.ok(i18n.includes('en:')&&i18n.includes('es:'),'English and Spanish dictionaries must exist');
assert.ok(i18n.includes('localStorage.setItem(key,language)'),'Language choice must persist locally');

assert.ok(html.includes('Aucune certification de casino n’est revendiquée.'),'Responsible-use and non-certification notice must be visible');
assert.ok(i18n.includes('Educational tool with play credits only.'),'Responsible-use notice must be translated into English');
assert.ok(i18n.includes('Herramienta educativa con créditos ficticios.'),'Responsible-use notice must be translated into Spanish');
assert.ok(i18n.includes('attributeSources'),'Language switching must preserve original attribute text');
assert.ok(app.includes("ruleProfile='france'")&&app.includes("'profile.description.'+ruleProfile")&&i18n.includes('profileTemplates')&&i18n.includes('formatProfileMessage'),'Selectable strategy profiles must use the localized rule templates and formatter');

assert.ok(html.includes('id="rules-profile"'),'Rules profile selector must exist');
assert.ok(html.includes('id="deck-count"'),'Deck count must be configurable independently from the rule profile');
assert.ok(app.includes('bjfr-deck-count'),'Deck count preference must persist locally');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function createShoe(random=Math.random,decks=6)'),'Shoe creation must use selected deck count');
assert.ok(html.includes('id="profile-description"'),'Profile explanation must exist');
assert.ok(html.includes('id="profile-rule-details"'),'Profile-specific rules display must exist');
assert.ok(html.includes('id="strategy-ev-values"'),'Advanced EV values must be displayed transparently');
assert.ok(app.includes('bjfr-rule-profile'),'Selected rules profile must persist locally');
assert.ok(app.includes('dealerHasNatural'),'Hole-card profiles must check dealer blackjack');
assert.ok(app.includes('E.recommend(candidates,dealer.r,ruleProfile)'),'Academy must use selected profile');
assert.ok(i18n.includes('US-style')||i18n.includes('Estados Unidos'),'International profile wording must avoid claiming one national standard');
assert.ok(app.includes('tableau classique est une référence six jeux'),'The strategy chart limitation must be disclosed');

const engine=fs.readFileSync('engine.js','utf8');
assert.ok(engine.includes('function canSplit'),'Split eligibility must be profile-aware');
assert.ok(app.includes('E.canSplit(h.cards,ruleProfile)'),'Table split button must follow selected split rules');

assert.ok(html.includes('<title>Blackjack Trainer</title>'),'Public page title should use the international brand');
assert.ok(html.includes('ENTRAÎNEMENT MULTILINGUE'),'Public branding should not be FR-only');

assert.ok(html.includes('aria-describedby="profile-description"'),'Profile selector must describe the selected rules accessibly');
assert.ok(html.includes('id="profile-rule-details" class="rule-list" aria-live="polite"'),'Profile rules changes must be announced to assistive technology');

assert.ok(app.includes("advice.values.hit===null"),'Natural blackjack EV must not format unavailable hit/double values');

assert.ok(app.includes("advice.action==='split'?'EV exacte du partage indisponible pour cette situation")&&!app.includes('les branches complètes des splits restent à modéliser'),'A basic-pair fallback must disclose unavailable exact EV without claiming split branches remain unimplemented');
assert.ok(app.includes('Le calcul exact des actions sur cette paire peut être indisponible'),'Other pair actions must clearly disclose unavailable exact pair EV without claiming the solver never supports pairs');
assert.ok(app.includes('EV exacte du split n’est disponible que lorsque le solveur du profil sélectionné termine dans son périmètre'),'Pair split advice must describe profile-scoped exact EV and visible EV values');
assert.ok(!app.includes('EV du partage non calculée : les branches complètes des splits restent à modéliser')&&!app.includes('les mains non appariées.'),'Live pair and Academy messaging must not retain pre-split-solver limitations');
assert.ok(!i18n.includes('EV du partage non calculée : les branches complètes des splits restent à modéliser')&&!i18n.includes('EV de cette main appariée non calculée'),'Obsolete pair EV translations must be removed');

assert.ok(html.includes('id="table-hint"'),'Table shoe hint must have a dynamic target');
assert.ok(app.includes("selectedDecks===1?'jeu':'jeux'"),'Table hint must use the selected deck count with correct French singular/plural');
assert.ok(i18n.includes('for (const decks of [1,2,4,6,8])'),'Dynamic shoe hint must have translations for every supported deck count');


// Screen-reader feedback and navigation state remain synchronized.
for(const [id,panel] of [['table','table'],['count','count'],['academy','academy'],['learn','learn']]){
  assert.ok(html.includes('data-tab="'+id+'" aria-controls="'+panel+'"'),'Navigation control must identify its controlled panel: '+id);
  assert.ok(html.includes('data-tab="'+id+'" aria-controls="'+panel+'" aria-pressed='),'Navigation control must expose its pressed state: '+id);
}
assert.ok(app.includes("b.setAttribute('aria-pressed',String(selected))"),'Panel navigation must update the accessible selected state');
assert.ok(html.includes('id="count-feedback" class="feedback" aria-live="polite" aria-atomic="true"'),'Hi-Lo feedback must be announced politely');
assert.ok(html.includes('id="sequence-feedback" class="feedback" aria-live="polite" aria-atomic="true"'),'Sequence feedback must be announced politely');
assert.ok(html.includes('id="strategy-advice" aria-live="polite" aria-atomic="true"'),'Strategy advice changes must be announced politely');


// Fonts must use local system stacks rather than third-party font requests.
assert.ok(!/fonts\\.googleapis\\.com|fonts\\.gstatic\\.com/.test(html+css),'The page and styles must not request remote Google Fonts assets');
assert.ok(css.includes('--font-sans:system-ui')&&css.includes('--font-mono:ui-monospace'),'System font stacks must be defined for sans-serif and monospaced text');


// Phase A split EV is exposed only for the explicitly supported ENHC S17 rules.
assert.ok(fs.readFileSync('engine.js','utf8').includes('function splitEVForPair()'),'The exact shared-shoe split solver must exist');
assert.ok(app.includes("advice?.source==='split-composition'")&&app.includes('splitEV=Number.isFinite(advice.values.split)'),'Advanced advice must display the split EV');
assert.ok(i18n.includes(' · Séparer ')&&i18n.includes(' · Split ')&&i18n.includes(' · Dividir '),'Split EV action labels must be translated in FR/EN/ES');
assert.ok(sw.includes('blackjack-trainer-global-v22'),'The service-worker cache must be refreshed for the split solver update');

assert.ok(app.includes("advice?.source==='split-cap'")&&app.includes('aucune EV partielle affichée'),'The interface must explain a state-cap fallback without exposing partial EV');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function recommendTableComposition'),'The engine must expose exact live table-state split EV');
assert.ok(app.includes("advice?.source==='table-split-composition'")&&app.includes('état complet de la table'),'The table must identify live re-split advice based on the complete round state');
assert.ok(app.includes("tableAdvice?.source==='table-split-cap'")&&app.includes('aucune EV partielle affichée'),'The live table solver must fall back explicitly at the state cap');
assert.ok(i18n.includes('Re-split EV is calculated from the complete table state: all hands share the same shoe and one dealer settlement; the hole card remains latent when the profile uses one')&&i18n.includes('la carta oculta permanece latente cuando el perfil la utiliza'),'Live table re-split advice must explain and translate the latent hole card in English and Spanish');
assert.ok(fs.readFileSync('engine.js','utf8').includes('const acePair=cards.length===2&&cards.every(c=>c.r===\'A\')'),'The split solver must explicitly recognize ace pairs');
assert.ok(app.includes('EV de la séparation calculée sur sabot fini : le profil sélectionné, le peek'),'The UI must describe ace split EV without the previous non-ace limitation');
assert.ok(app.includes("Re-séparer '+fmt(advice.values.split)"),'The UI must display a dedicated EV for a forced live ace re-split');
assert.ok(i18n.includes('Split EV calculated from the finite shoe: the selected profile, peek and split-ace draw and resplit rules are included')&&i18n.includes('EV de la séparation calculée sur sabot fini'),'Ace split EV scope must be translated into English and Spanish');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function recommendHoleCardSplitEV'),'The engine must expose exact latent-hole-card split EV');
assert.ok(app.includes('peek et les règles de tirage')&&i18n.includes('selected profile, peek'),'Hole-card split EV scope must be explained and translated');
assert.ok(fs.readFileSync('docs/SPLIT_EV_DESIGN.md','utf8').includes('Phase D1 — intégrée'),'The split EV roadmap must document the hole-card split implementation boundary');
assert.ok(fs.readFileSync('engine.js','utf8').includes('function recommendHoleCardTableComposition'),'The engine must expose exact live hole-card table EV');
assert.ok(fs.readFileSync('engine.js','utf8').includes('const counts=Array(13).fill(0)'),'US split EV must distinguish all thirteen ranks for same-rank split rules');
assert.ok(fs.readFileSync('docs/SPLIT_EV_DESIGN.md','utf8').includes('Phase D2 — intégrée'),'The split EV roadmap must document live hole-card table coverage');





 
// Static accessibility guardrails: names, labels, focus, motion and palette contrast.
const staticButtons=[...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
for(const match of staticButtons){
  const attributes=match[1],label=match[2].replace(/<[^>]*>/g,' ').replace(/&[a-z]+;/gi,' ').trim();
  assert.ok(label||/\baria-label=/.test(attributes),'Every static button must expose a readable name');
}
const selectIds=[...html.matchAll(/<select\b[^>]*\bid="([^"]+)"/gi)].map(m=>m[1]);
for(const id of selectIds)assert.ok(new RegExp('<label[^>]*for="'+id+'"').test(html)||new RegExp('<select[^>]*id="'+id+'"[^>]*aria-label=').test(html),'Every select must have an associated label: '+id);
const inputIds=[...html.matchAll(/<input\b[^>]*\bid="([^"]+)"/gi)].map(m=>m[1]);
for(const id of inputIds)assert.ok(new RegExp('<label[^>]*for="'+id+'"').test(html)||new RegExp('<input[^>]*id="'+id+'"[^>]*aria-label=').test(html),'Every input must have an associated label: '+id);
assert.ok(css.includes('button:focus-visible,a:focus-visible,select:focus-visible,input:focus-visible'),'Keyboard focus must remain visible for interactive controls');
assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'),'Motion must respect reduced-motion preferences');
function cssToken(name){
  const matches=[...css.matchAll(new RegExp('--'+name+':(#[0-9a-fA-F]{6})','g'))];
  assert.ok(matches.length,'Missing design token --'+name);
  return matches[matches.length-1][1];
}
function relativeLuminance(hex){
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
}
function contrastRatio(foreground,background){
  const values=[relativeLuminance(foreground),relativeLuminance(background)].sort((a,b)=>b-a);
  return (values[0]+.05)/(values[1]+.05);
}
const palette={
  bg:cssToken('bg'),panel:cssToken('panel'),muted:cssToken('muted'),
  text:cssToken('text'),gold:cssToken('gold'),focus:cssToken('focus')
};
for(const [name,foreground,background] of [
  ['muted text on panels',palette.muted,palette.panel],
  ['main text on panels',palette.text,palette.panel],
  ['gold accents on the page',palette.gold,palette.bg],
  ['keyboard focus on the page',palette.focus,palette.bg]
]){
  assert.ok(contrastRatio(foreground,background)>=4.5,'WCAG AA normal-text contrast target failed for '+name);
}
assert.ok(contrastRatio('#d5e4d8','#14543e')>=4.5,'Table felt labels must remain readable');
assert.ok(contrastRatio('#a73532','#fffef8')>=4.5,'Red card suits must remain readable');
assert.ok(fs.readFileSync('docs/ACCESSIBILITY_AUDIT.md','utf8').includes('ne démontrent pas la conformité complète à WCAG 2.2 AA'),'Accessibility documentation must state the limits of static checks');
console.log('Static accessibility guardrails: labels, keyboard focus, reduced motion and selected palette contrast passed.');

 
// Legal drafts must reflect the implemented engine scope and remain clearly marked as drafts.
const legalDraft=fs.readFileSync('docs/LEGAL_DRAFTS.md','utf8');
const privacyEN=fs.readFileSync('docs/PRIVACY_POLICY_DRAFT_EN.md','utf8');
const privacyES=fs.readFileSync('docs/PRIVACY_POLICY_DRAFT_ES.md','utf8');
const termsEN=fs.readFileSync('docs/TERMS_OF_USE_DRAFT_EN.md','utf8');
const termsES=fs.readFileSync('docs/TERMS_OF_USE_DRAFT_ES.md','utf8');
assert.ok(legalDraft.includes('ENHC S17')&&legalDraft.includes('carte fermée avec peek S17/H17')&&legalDraft.includes('250 000 états'),'French legal draft must describe the current supported split EV scope and state cap');
assert.ok(!legalDraft.includes("l'EV complète des décisions de partage n'est pas encore calculée"),'French terms must not retain the obsolete no-split-EV statement');
for(const [name,document] of [['English privacy',privacyEN],['Spanish privacy',privacyES],['English terms',termsEN],['Spanish terms',termsES]]){
  assert.ok(/not ready for publication|no está listo para publicarse/i.test(document),'Translated legal draft must remain clearly marked as unpublished: '+name);
}
assert.ok(privacyEN.includes('local storage')&&privacyES.includes('almacenamiento local'),'Privacy translations must explain local browser storage');
assert.ok(termsEN.includes('same-rank splitting rules')&&termsES.includes('división por rango exacto'),'Terms translations must describe the supported same-rank rule boundary');
assert.ok(legalDraft.includes('PRIVACY_POLICY_DRAFT_EN.md')&&legalDraft.includes('TERMS_OF_USE_DRAFT_ES.md'),'French legal master must link the English and Spanish working translations');
console.log('Legal draft scope and multilingual draft safeguards passed.');


// Keep split EV documentation and live advice aligned with integrated ENHC and US hole-card solvers.
const readme=fs.readFileSync('README.md','utf8');
const engineAudit=fs.readFileSync('docs/ENGINE_AUDIT.md','utf8');
const strategyReferences=fs.readFileSync('docs/STRATEGY_REFERENCES.md','utf8');
const splitDesign=fs.readFileSync('docs/SPLIT_EV_DESIGN.md','utf8');
assert.ok(readme.includes('hole-card/peek S17/H17')&&readme.includes('EV conjointe de séparation initiale')&&!readme.includes("l'EV complète du split n'est pas calculée"),'README must describe integrated split EV for ENHC and US S17/H17 profiles');
assert.ok(engineAudit.includes('EV de split sont modélisées en ENHC S17 et en hole-card/peek S17/H17'),'Engine audit must not retain pre-D1/D2 split limitations');
assert.ok(strategyReferences.includes('EV de séparation initiale et décisions de jeu/re-split en cours de manche')&&strategyReferences.includes('(Phases D1/D2)')&&strategyReferences.includes('hole-card/peek S17 et H17'),'Strategy reference must document both initial and live hole-card split EV');
assert.ok(splitDesign.includes('Phase D2 — intégrée')&&splitDesign.includes('hole-card/peek S17/H17')&&!splitDesign.includes('Aucun EV universel ou certifié n\'est revendiqué. Aucun EV universel'),'Split solver roadmap status must be current and contain no duplicated disclaimer');
console.log('Split EV scope consistency: README, audit, strategy and UI messaging aligned.');
