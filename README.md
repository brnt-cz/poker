# Poker Timer

Turnajový časovač pro domácí pokerové turnaje. Optimalizováno pro mobily s podporou PWA a Wake Lock API.
Produkční verze aktuálně běží na https://brnt.cz/poker

## Funkce

### Časovač a blindy
- Odpočítávací časovač s nastavitelnou strukturou blindů
- Zobrazení aktuálních a následujících blindů (SB/BB/Ante)
- Ovládání: Start/Pause, předchozí/další level, úprava času (+/- 10s, 1min)
- Zvuková upozornění (Web Audio API):
  - Varování 1 minutu před koncem levelu
  - Odpočet posledních 5 sekund
  - Oznámení konce levelu
  - Ambientní zvuk pro přestávku
- Vibrace na mobilech
- Wake Lock - obrazovka nezhasne během hry

### Správa hráčů
- Přidání/odebrání hráčů
- Pořadí u stolu - přetažení hráče za úchyt
- Úprava jména kliknutím (Enter/klik mimo uloží, Escape zruší)
- Sledování Bust/Rebuy
- Rebuy povolen pouze v první hodině (nastavitelné)
- Sledování pořadí vyřazení pro výplaty
- Výpočet prize poolu s automatickým rozdělením výher
- Ukončení turnaje dealem: zbývající hráči zadají žetony (když součet nesedí se žetony ve hře, jen upozorní – žetony se během hry mění) a rozdělí si zbytek poolu podle ICM nebo chip chopu; už rozhodnutá místa zůstávají, deal jde zrušit
- Automatická aktualizace stacků při změně startovacího stacku

### Nastavení turnaje
- Výše buy-inu (výchozí 100 Kč)
- Startovací stack (výchozí 10 000 žetonů)
- Délka levelu (výchozí 20 minut)
- Délka přestávky (výchozí 10 minut)
- Přepínač ante
- Přepínač rebuy
- Přepínač bounty s nastavitelnou částkou
- Přepínač přestávek

### Internacionalizace (i18n)
- Podpora jazyků: Čeština (CS), Angličtina (EN)
- Automatická detekce jazyka prohlížeče
- Přepínač jazyka v nastavení turnaje
- Všechny texty UI přeloženy

### Měny
- Podporované měny: CZK, EUR, USD
- Správné formátování (CZK: suffix "Kč", EUR/USD: prefix €/$)
- Automatický přepočet buy-in/bounty při změně měny na výchozí hodnoty
- Dynamické kroky pro buy-in/bounty podle měny:
  - CZK: +/- 10 Kč (buy-in), +/- 5 Kč (bounty)
  - EUR/USD: +/- 5 (buy-in), +/- 1 (bounty)
- Přepínač měny v nastavení turnaje

### Správa žetonů
- Nastavitelné hodnoty, barvy a **počet kusů** každého žetonu v sadě
- Vlastní sadu jde **zapamatovat**; reset žetonů i nový turnaj („Resetovat vše“) se pak vrací na ni místo na výchozí sadu
- 12 barevných možností
- Automatický rozpis startovacího stacku na žetony pro jednoho hráče; přepočítá se při změně stacku, počtu hráčů i sady
  - každé hodnoty nejvýš `počet v sadě / počet hráčů` kusů, aby se rozpis dal rozdat všem
  - drobné žetony co nejblíž cílovým počtům (10 / 8 / 6 na 10 000), aby se v prvních kolech nemuselo rozměňovat; zbytek největšími hodnotami
- Když sada na nastavený stack nestačí, ukáže se upozornění a nejbližší nižší součet; tlačítko "Použít jako stack" ho nastaví jako startovací stack

### Struktura blindů
- Editovatelné levely s +/- ovládáním
- Globální nastavení délky levelů a přestávek
- Drag & drop pro změnu pořadí levelů
- Přidání/odebrání levelů a přestávek
- Přepínač přestávek
- Reset na výchozí strukturu

### Ukládání dat
- Všechna nastavení ukládána do localStorage
- Obnovení turnaje po refreshi stránky
- Možnost kompletního resetu

### PWA
- Instalovatelné jako aplikace na mobilu
- Funguje offline
- Vlastní ikony
- Maskable ikona pro Android (adaptivní ikony)

### Responzivní design
- Optimalizováno pro mobily (portrait i landscape)
- Fullscreen zobrazení bez scrollování
- Použití `svh` jednotek pro správnou výšku na mobilech
- Zakázán pull-to-refresh gesture
- Desktop zobrazení s většími fonty
- Wake Lock tlačítko pouze na mobilech

## Technologie

- Vue 3 + Composition API
- Vite
- TypeScript
- Pinia (state management)
- Tailwind CSS 4
- VueUse
- vue-i18n (internacionalizace)

## Instalace

```bash
npm install
```

## Vývoj

```bash
npm run dev
```

Aplikace běží na `http://localhost:5173`

## Build

```bash
npm run build
```

Výstup v adresáři `dist/`.

## Struktura projektu

```
src/
├── components/
│   ├── Timer.vue              # Odpočítávací displej
│   ├── BlindDisplay.vue       # Zobrazení blindů
│   ├── ControlPanel.vue       # Ovládací tlačítka
│   ├── Stats.vue              # Statistiky turnaje
│   ├── WakeLockToggle.vue     # Přepínač wake lock
│   ├── SettingsDrawer.vue     # Modální okno nastavení
│   ├── PlayerManager.vue      # Seznam hráčů a výplaty
│   ├── ChipSettings.vue       # Nastavení žetonů
│   ├── TournamentSettings.vue # Nastavení turnaje
│   ├── StructureEditor.vue    # Editor struktury blindů
│   ├── ConfirmDialog.vue      # Potvrzovací dialog
│   ├── Tooltip.vue            # Tooltip (hover, fokus i klepnutí)
│   └── DealDialog.vue         # Dialog dealu
├── composables/
│   ├── useTimer.ts            # Logika časovače
│   ├── useWakeLock.ts         # Screen Wake Lock API
│   ├── useNotifications.ts    # Zvuky a vibrace
│   ├── useStorage.ts          # Persistence do localStorage
│   └── useCurrency.ts         # Formátování měn (CZK/EUR/USD)
├── i18n/
│   ├── index.ts               # Konfigurace vue-i18n
│   ├── cs.ts                  # České překlady
│   └── en.ts                  # Anglické překlady
├── stores/
│   └── tournament.ts          # Pinia store
├── utils/
│   ├── chipBreakdown.ts       # Rozpis stacku na žetony
│   ├── payouts.ts             # Výplaty podle počtu hráčů
│   └── deal.ts                # Deal: ICM a chip chop
├── types/
│   └── poker.ts               # TypeScript typy a výchozí hodnoty
└── App.vue
```

## Výchozí konfigurace

### Struktura blindů (19 levelů)
Začíná na 5/10, přestávky každé 3 levely.

### Hodnoty žetonů (a výchozí počty v sadě)
- 5 (Bílá) ×60, 10 (Červená) ×60, 25 (Zelená) ×60, 100 (Černá) ×50, 500 (Fialová) ×30, 1000 (Žlutá) ×25, 5000 (Oranžová) ×15

### Výchozí nastavení turnaje
- Buy-in: 100 Kč
- Startovací stack: 10 000
- Délka levelu: 20 minut
- Délka přestávky: 10 minut
- Bounty: 50 Kč
- Ante: zapnuto
- Rebuy: zapnuto (pouze první hodinu)
- Přestávky: zapnuto
- Jazyk: automatická detekce (CS fallback)
- Měna: CZK

## Licence

MIT
