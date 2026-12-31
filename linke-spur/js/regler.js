// Alle Einstellungen an einem Ort: Vorgabe, Beschriftung, Art. r Regler [von, bis, Schritt, Anzeige], w Auswahl, s Schalter
import { AUSPUFF } from './ton.js';
const pz = x => Math.round(x*100) + ' %', de = (x, n = 1) => x.toFixed(n).replace('.', ','), stufe = (...n) => x => n[Math.min(n.length - 1, Math.floor(x*(n.length - .001)))];
export const uhr = h => { const m = Math.round(((h % 24) + 24) % 24*60) % 1440; return String(Math.floor(m/60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const GRUPPEN = [
  ['Licht', [
    ['zeit', 19.2, 'Uhrzeit', 'r', 0, 23.98, .05, uhr],
    ['zeitlauf', 1, 'Zeit vergeht', 'w', [[0, 'Steht'], [1, 'Echt'], [40, 'Schnell'], [300, 'Zeitraffer']]],
    ['wolken', .45, 'Wolken', 'r', 0, 1, .01, stufe('Klar', 'Heiter', 'Wolkig', 'Bedeckt')],
    ['nebel', 0, 'Nebel', 'r', 0, 1, .01, stufe('Keiner', 'Dunst', 'Nebel', 'Dicht')],
    ['regen', 0, 'Regen', 'r', 0, 1, .01, stufe('Trocken', 'Niesel', 'Regen', 'Wolkenbruch')],
    ['naesse', 0, 'Nasse Fahrbahn', 'r', 0, 1, .01, pz]]],
  ['Fahrt', [
    ['verkehr', 1, 'Verkehr', 'r', 0, 2, .05, stufe2(['Leer', 'Ruhig', 'Normal', 'Dicht', 'Ferienbeginn'], 2)],
    ['lkw', .62, 'Lkw auf der rechten Spur', 'r', 0, 1, .02, pz],
    ['schalten', 0, 'Schalten', 'w', [[0, 'Automatik'], [1, 'Von Hand']]],
    ['lenk', 1, 'Lenkung', 'r', .5, 1.6, .05, x => x < .85 ? 'Träge' : x > 1.2 ? 'Direkt' : 'Normal'],
    ['mit', 0, 'Autopilot fährt', 's'],
    ['unfall', 1, 'Stürze möglich', 's'],
    ['blitzer', 1, 'Blitzer', 's']]],
  ['Motorrad', [
    ['lack', 'granit', 'Lack', 'w', [['granit', 'Granit'], ['schwarz', 'Schwarz'], ['blau', 'Tiefblau'], ['rot', 'Dunkelrot'], ['gruen', 'Dunkelgrün'], ['weiss', 'Weiß']]],
    ['auspuff', 0, 'Auspuff', 'w', AUSPUFF.map((a, i) => [i, a[0]])],
    ['schmutz', .6, 'Staub und Fliegen', 'r', 0, 1.5, .05, x => pz(x/1.5)],
    ['display', 1, 'Helligkeit des Displays', 'r', .2, 2, .05, pz]]],
  ['Kamera', [
    ['ort', 'kinn', 'Befestigt', 'w', [['kinn', 'Am Kinn'], ['stirn', 'Oben am Helm'], ['brust', 'Vor der Brust']]],
    ['neigung', 0, 'Neigung', 'r', -10, 12, .5, x => (x > 0 ? '+' : '') + de(x) + '°'],
    ['winkel', 1.07, 'Bildwinkel', 'r', .72, 1.22, .01, x => Math.round(x*2*57.3) + '°'],
    ['ruhe', .55, 'Stabilisierung', 'r', 0, 1, .05, pz],
    ['vibr', 1, 'Fahrbahn und Vibration', 'r', 0, 2, .05, pz],
    ['kopf', 1, 'Kopfbewegung und Blicke', 'r', 0, 2, .05, pz],
    ['linse', .55, 'Schmutz auf der Linse', 'r', 0, 1.5, .05, x => pz(x/1.5)],
    ['hof', .11, 'Lichthöfe', 'r', 0, .35, .01, x => pz(x/.35)],
    ['tropfen', 1, 'Regentropfen auf der Linse', 's'],
    ['nd', 0, 'ND-Filter (mehr Bewegungsunschärfe)', 's']]],
  ['Video', [
    ['fps', 30, 'Bilder pro Sekunde', 'w', [[24, '24'], [30, '30'], [60, '60']]],
    ['aufl', 720, 'Auflösung', 'w', [[480, '480p'], [720, '720p'], [1080, '1080p']]],
    ['format', 'voll', 'Bildformat', 'w', [['voll', 'Ganzer Schirm'], ['breit', '21:9'], ['norm', '16:9'], ['alt', '4:3']]],
    ['kompr', .42, 'Kompression', 'r', 0, 1, .02, x => x < .01 ? 'Aus' : pz(x)],
    ['korn', 1, 'Sensorrauschen', 'r', 0, 2.5, .05, pz],
    ['glatt', .8, 'Rauschunterdrückung', 'r', 0, 2, .05, pz],
    ['scharf', 1.2, 'Nachschärfen', 'r', 0, 2.5, .05, pz],
    ['ev', 0, 'Belichtung', 'r', -2, 2, .1, x => (x > 0 ? '+' : '') + de(x) + ' EV'],
    ['satt', 1.55, 'Farbe', 'r', 0, 2.6, .02, x => pz(x/1.55)],
    ['kontrast', .26, 'Kontrast', 'r', 0, .7, .01, x => pz(x/.7)],
    ['wb', 1, 'Weißabgleich automatisch', 's'],
    ['warm', 0, 'Farbwärme', 'r', -.25, .25, .01, x => Math.abs(x) < .005 ? 'Neutral' : x > 0 ? 'Wärmer' : 'Kühler'],
    ['stempel', 0, 'Datum und Tempo im Bild', 's']]],
  ['Ton', [
    ['tMotor', 1, 'Motor', 'r', 0, 1.5, .02, pz], ['tWind', .7, 'Fahrtwind', 'r', 0, 1.6, .02, pz], ['tWelt', 1, 'Andere Fahrzeuge', 'r', 0, 1.6, .02, pz], ['tGesamt', 1, 'Alles zusammen', 'r', 0, 1, .02, pz]]],
  ['Ansicht', [
    ['pur', 0, 'Ohne Oberfläche', 's', 'Knöpfe, Griffe und Meldungen verschwinden. Zurück: zweimal schnell auf den oberen Bildrand tippen oder Esc.'],
    ['griffe', 1, 'Griffe unter den Daumen zeigen', 's', 'Himmel, Asphalt, Leder, Gras und Bäume stammen aus freien Fotos und Scans von Poly Haven und ambientCG (CC0). Laubbäume und Hecken sind mit EZ-Tree von Daniel Greenheck erzeugt (MIT-Lizenz). Motorrad, Autos, Schilder und Klang sind gerechnet.']]]];
function stufe2(n, max) { return x => n[Math.min(n.length - 1, Math.round(x/max*(n.length - 1)))]; }
export const VORGABE = Object.fromEntries(GRUPPEN.flatMap(g => g[1]).map(r => [r[0], r[1]]));
export const LICHTER = [['Abendsonne', { zeit: 19.2, wolken: .45 }], ['Grauer Nachmittag', { zeit: 15.5, wolken: .95 }], ['Blaue Stunde', { zeit: 20.6, wolken: .2 }], ['Nacht', { zeit: 23, wolken: .25 }], ['Regennacht', { zeit: 21.9, wolken: .95, regen: .9 }], ['Landregen', { zeit: 16.5, wolken: .95, regen: .6 }], ['Nebelmorgen', { zeit: 7, wolken: .15, nebel: .5 }], ['Mittag', { zeit: 13, wolken: .5 }], ['Jetzt', { jetzt: 1, wolken: .45 }]];
