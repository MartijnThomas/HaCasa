# HaCasa: selecteerbare detectietypes

Release: `header-3.2.0-beta.5-10`.

Vervang je bestaande `hacasa-nova-header.js` op dezelfde plek met het bestand uit deze release. Behoud paneelnaam en instellingen. Wijzig de bestaande cacheparameter naar `?v=detection-types-10` en vernieuw het dashboard volledig. Herstart Home Assistant als je panel-YAML hebt gewijzigd.

## Instellen

- Instellingen → Meldingen → Detectietypes: kies Beweging, Aanwezigheid, Personen, Voertuigen en Dieren. Pas desgewenst de typeherkenning per sensor aan.
- Houd de titel van een kamer ingedrukt → Detectietypes: kies afwijkende types voor die kamer. Een lege selectie toont niets; herstellen gebruikt weer de algemene selectie.
- De bestaande sensorkeuze bij Bewegingsbalk blijft ook gelden. Kies daar dus ook de gewenste nieuwe detectiesensoren als je eerder een beperkte selectie had opgeslagen.

De balk onderaan toont actieve detectietypes per kamer. De wisselende statusregel gebruikt dezelfde typekeuze, met de bestaande individuele uitsluitingen voor de statusregel. UniFi Protect gebruikt echte detectiesensoren; schakelaars die aangeven dat persoons-/voertuig-/dierdetectie is ingeschakeld zijn geen detectiemeldingen.

Zorg dat gewenste sensoren zijn ingeschakeld en aan de juiste Home Assistant-ruimte zijn gekoppeld, rechtstreeks of via het camera-apparaat. HaCasa analyseert geen videobeelden en maakt geen sensoren of ontbrekende camera-capabilities aan. De tests gebruiken synthetische HA-gegevens, geen live G5 Turret.

Alle functies uit release 9 blijven behouden: aandachtregels, verbeterde Coasting24-nachtmodus, headerwaarden, native Kleenex-pollen, KNMI via NL Weather en optionele Custom Brand Icons. Het ZIP bevat documentatie, broncommit, versie en controlesommen. De aparte PR-branch voor origineel HaCasa bevat geen Coasting24-functies of gegenereerde releasebundel.
