# HaCasa Header release 12 — Airco en luchtstroom

De aircokaart en detailpopup ondersteunen ventilatorsnelheid en verticale en
horizontale luchtstroom. Per airco verschijnen de keuzes die de climate-entiteit
in Home Assistant aanbiedt.

## Installatie

Download `hacasa-nova-header.js` en vervang het bestaande bestand op dezelfde
locatie in Home Assistant. Gebruik eventueel `?v=climate-airflow-12` als
cacheparameter bij de bestaande resource-URL en herlaad het dashboard volledig.

## Verificatie

De releasebundel wordt gebouwd vanuit de standaardbranch. De broncommit en
SHA-256-controlesommen staan bij de downloads. De browserregressietest
verifieert de kaart, popup en bijbehorende Home Assistant-acties met testdata.
