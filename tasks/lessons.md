# Lessons

## Tailwind: decoration-* styl platí pro všechny dekorace prvku
- `decoration-dotted` (a `decoration-*` obecně) mění styl `underline` i `line-through`.
- Když má prvek podmíněně `line-through` a jen na hover tečkované podtržení, dej styl pod stejný prefix:
  `hover:underline hover:decoration-dotted`, nikdy holé `decoration-dotted`.
- Při ověřování UI kontroluj všechny stavy prvku (aktivní, vyřazený, hover), ne jen ten, na kterém se testuje hlavní funkce.

## Texty v UI: jak to říkají hráči, ne doslovný překlad
- „Krátký stack" nikdo neříká; česky „hráč s menším stackem" (anglicky „short stack" je v pořádku).
- U pokerových/odborných výrazů v češtině volit to, co se reálně říká u stolu; když si nejsem jistý, zeptat se, ne kalkovat z angličtiny.
