# HaCasa: aandachtinstellingen en bijgewerkte nachtmodus

Release: `header-3.2.0-beta.5-9`.

## Bijwerken

Vervang je bestaande `hacasa-nova-header.js` op dezelfde plek met het bestand uit deze release. Behoud je bestaande paneelnaam, instellingen en bestandspad. Verander de bestaande cacheparameter naar `?v=attention-night-9` en vernieuw het dashboard volledig. Herstart Home Assistant als je de panel-YAML hebt gewijzigd.

Je hoeft de integratie niet opnieuw toe te voegen en geen instellingen opnieuw te importeren. De paneelidentiteit blijft `hacasa-nova-header`; de instellingen blijven onder `hacasa_nova_fork` bewaard. Bewaar het vorige JS-bestand als je wilt kunnen terugdraaien.

## Nieuw

- Instellingen → Startpagina → Aandacht: uitsluiten per entiteit, batterijgrenzen in procenten en wachttijden voor bestaande onbereikbaarheidsmeldingen. Kaart, pil, popup en aandachtmeldingen gebruiken dezelfde regels.
- Coasting24 `fork-improvements` t/m commit `046db274f82d74634dd9fed0aa2079a5ce75c1fa`: camera's blijven standaard zichtbaar in de nachtmodus. Via de kaartinstellingen kun je per kaart kiezen of deze 's nachts zichtbaar blijft.
- Bestaande headerwaarden, native Kleenex-pollen, KNMI via NL Weather en Custom Brand Icons blijven behouden. Custom Brand Icons blijft een afzonderlijk te installeren iconenpakket.

Zie ATTENTION-SETTINGS.md voor de aandachtregels, POLLEN-DISPLAY.md en WEATHER-WARNINGS.md voor native weerbronnen, en CUSTOM-BRAND-ICONS.md voor het iconenpakket. De ZIP bevat broncommit, versie en SHA-256-controlesommen; er staan geen persoonlijke configuratie of API-sleutels in.
