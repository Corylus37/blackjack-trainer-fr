# Terms of Use Draft — English working translation

> **Internal draft — not ready for publication.** The French text in `docs/LEGAL_DRAFTS.md` is the current working master. This translation has not been independently reviewed by a native-speaking legal professional and is not legal advice. Complete every bracketed field and verify the applicable rules before publication.

## Purpose of the service

Blackjack Trainer is an educational tool designed to illustrate blackjack rules, strategic decisions and Hi-Lo card counting through simulation.

## Fictitious credits and no real-money gambling

All bets and balances displayed by the service are fictitious and are used solely for simulation. The service does not allow users to wager, deposit, withdraw or win real money, or to obtain a prize with monetary value.

The service is not a casino, gambling operator, investment adviser or betting adviser.

## Educational limitations

Strategy charts and results depend on the selected rules profile. Exact split calculations are available only for explicitly supported configurations: ENHC S17, and US-style hole-card/peek S17 and H17 profiles. These solvers account for the finite shoe, the wagers of all hands and a shared dealer settlement. For hole-card profiles, the dealer's hidden card remains latent and its probability distribution is updated after each draw. US profiles distinguish all 13 ranks to respect same-rank splitting rules.

A 21 made after splitting is settled as an ordinary 1:1 win, not as a natural blackjack.

Calculations are limited to 250,000 states. If this limit is reached, or a rule is not supported, no partial expected value (EV) is displayed; the service falls back to its reference strategy chart. Insurance is evaluated separately. For hole-card profiles, split EV is conditional on a successful peek (the dealer has no natural blackjack) and must not be naively added to the pre-peek insurance EV.

Available calculations do not guarantee any outcome and do not predict the result of a real game. They are not a promise of winnings, a recommendation to wager real money or a casino certification. They are not a universal strategy: validity depends on the selected rules and the explicitly supported calculation scope. No independent audit or strategy certification is claimed.

Users must check the actual rules of any table and the laws that apply in their country. Rules may vary by venue, table conditions and jurisdiction.

## Acceptable use

Users agree not to misuse the service to facilitate unlawful activity, circumvent an operator's rules or present fictitious credits as real money. Users must not claim that the application is certified, approved or affiliated with a casino without written authorisation.

## Availability and intellectual property

The service is provided as available, subject to any warranties that cannot be excluded under applicable law. Interruptions, errors or changes may occur.

Rights holder, software licence, content reuse and attribution: **[check the LICENSE file and rights to graphics, fonts and dependencies, then complete this section]**.

## Contact, governing law and dispute resolution

Publisher contact: **[contact details to be completed]**.

Governing law, competent courts and any dispute-resolution or mediation process: **[determine based on the publisher's legal status, intended audience and mandatory applicable rules]**.
