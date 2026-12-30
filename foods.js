// Grundliste: übliche Lebensmittel ohne Barcode. Durchschnittswerte pro 100 g bzw. 100 ml, gerundet.
// [Name, kcal, Eiweiß, Fett, Kohlenhydrate, Zucker, Portion, Portionsname, Einheit]
const R = [
// Obst
['Apfel',52,0.3,0.2,11.4,10.4,150,'1 Stück'],['Banane',90,1.1,0.3,20,14,120,'1 Stück'],['Birne',55,0.4,0.2,12.4,9.8,160,'1 Stück'],
['Orange',47,0.9,0.1,9.4,8.5,160,'1 Stück'],['Mandarine',50,0.8,0.3,10.1,9.5,70,'1 Stück'],['Zitrone',29,1,0.3,5,2.5,60,'1 Stück'],
['Grapefruit',42,0.7,0.1,9,7,200,'1 Stück'],['Kiwi',58,1.1,0.5,11,9,75,'1 Stück'],['Erdbeeren',32,0.7,0.3,5.7,4.9,150,'1 Schale'],
['Himbeeren',40,1.2,0.6,5,4.4,125,'1 Schale'],['Heidelbeeren',50,0.7,0.4,10,9,125,'1 Schale'],['Brombeeren',43,1.4,0.5,5.5,4.9,125,'1 Schale'],
['Weintrauben',70,0.7,0.2,16,15.5,150,'1 Handvoll'],['Kirschen, süß',62,1,0.2,14,12.8,125,'1 Schale'],['Pflaume',47,0.7,0.3,10,9.5,40,'1 Stück'],
['Pfirsich',41,0.9,0.3,8.5,8.2,130,'1 Stück'],['Nektarine',44,1.1,0.3,8.9,7.9,130,'1 Stück'],['Aprikose',45,1.2,0.3,9,8.5,45,'1 Stück'],
['Mango',62,0.7,0.4,13.7,13,200,'1 Stück'],['Ananas',52,0.5,0.1,12,10,125,'1 Portion'],['Wassermelone',32,0.6,0.2,7.2,6.5,300,'1 Scheibe'],
['Honigmelone',36,0.7,0.1,8,7.9,200,'1 Portion'],['Granatapfelkerne',78,1.6,1.2,14.7,13.7,80,'1 Portion'],['Datteln, getrocknet',285,2.2,0.4,66,63,8,'1 Stück'],
['Rosinen',305,3,0.5,70,66,25,'1 Handvoll'],
// Gemüse
['Karotte',36,0.8,0.2,6.8,5,80,'1 Stück'],['Tomate',19,0.9,0.2,2.8,2.6,100,'1 Stück'],['Kirschtomaten',21,0.9,0.2,3.3,3,100,'1 Handvoll'],
['Gurke',13,0.6,0.1,2,1.8,100,'1 Portion'],['Paprika, rot',34,1,0.3,5.4,4.8,150,'1 Stück'],['Paprika, grün',21,1,0.2,3,2.4,150,'1 Stück'],
['Brokkoli',32,3.3,0.4,2.7,1.7,200,'1 Portion'],['Blumenkohl',25,2.1,0.3,2.7,2.2,200,'1 Portion'],['Zucchini',19,1.4,0.3,2.2,2,200,'1 Stück'],
['Aubergine',22,1,0.2,3,2.5,200,'1 Portion'],['Spinat',22,2.8,0.4,1,0.5,150,'1 Portion'],['Kopfsalat',14,1.2,0.2,1.2,1,50,'1 Portion'],
['Feldsalat',18,1.8,0.4,0.9,0.7,50,'1 Portion'],['Rucola',26,2.6,0.7,2.1,2,40,'1 Handvoll'],['Eisbergsalat',14,0.9,0.1,1.9,1.8,80,'1 Portion'],
['Zwiebel',40,1.1,0.1,8,4.7,80,'1 Stück'],['Knoblauch',140,6,0.2,28,1,3,'1 Zehe'],['Lauch',31,1.8,0.3,3.9,3.3,150,'1 Stange'],
['Champignons',21,2.7,0.3,1,0.6,100,'1 Portion'],['Spargel, weiß',19,1.9,0.2,2,1.8,250,'1 Portion'],['Grüne Bohnen',33,2.2,0.2,4.5,2,150,'1 Portion'],
['Erbsen, grün',80,5.5,0.5,11,4.5,150,'1 Portion'],['Mais, Dose',85,2.8,1.4,14.5,5,100,'1 Portion'],['Rotkohl',27,1.5,0.2,3.8,3.3,150,'1 Portion'],
['Weißkohl',26,1.3,0.2,4.2,4,150,'1 Portion'],['Wirsing',30,2.8,0.4,2.7,2.4,150,'1 Portion'],['Rosenkohl',43,4.2,0.4,3.7,2.7,150,'1 Portion'],
['Kohlrabi',27,1.9,0.1,3.9,3.7,150,'1 Portion'],['Rote Bete, gekocht',44,1.6,0.2,8.4,7.9,100,'1 Portion'],['Kürbis (Hokkaido)',50,1.6,0.5,9,4.5,200,'1 Portion'],
['Sellerie, Stange',16,0.8,0.2,1.7,1.4,50,'1 Stange'],['Radieschen',16,1,0.1,2,1.9,50,'5 Stück'],['Sauerkraut',19,1.4,0.3,1.4,1,150,'1 Portion'],
['Avocado',165,1.9,16,1.8,0.5,140,'1 Stück'],['Oliven, grün',140,1,14.5,0.5,0.3,25,'5 Stück'],['Saure Gurken',18,0.7,0.2,2.8,2.5,50,'1 Stück'],
// Beilagen
['Kartoffeln, gekocht',72,1.9,0.1,15.4,0.8,200,'1 Portion'],['Süßkartoffel, gekocht',84,1.5,0.1,18,6,200,'1 Portion'],['Pommes frites, frittiert',290,3.6,14,36,0.5,150,'1 Portion'],
['Kartoffelpüree',85,2,3.2,11.5,1.3,200,'1 Portion'],['Reis, gekocht',130,2.6,0.3,28.5,0.1,180,'1 Portion'],['Reis, roh',350,7.4,0.8,78,0.3,75,'1 Portion'],
['Vollkornreis, gekocht',120,2.7,1,24.5,0.3,180,'1 Portion'],['Nudeln, gekocht',150,5.3,0.8,29.5,0.9,220,'1 Portion'],['Nudeln, roh',355,12.5,1.6,71,3,100,'1 Portion'],
['Vollkornnudeln, gekocht',140,5.6,1,25,1,220,'1 Portion'],['Spätzle, gekocht',150,5.7,2,27,0.7,200,'1 Portion'],['Gnocchi',160,4,0.5,34,1,200,'1 Portion'],
['Couscous, gekocht',125,4.2,0.6,24.5,0.3,180,'1 Portion'],['Bulgur, gekocht',95,3.1,0.4,17.5,0.2,180,'1 Portion'],['Quinoa, gekocht',120,4.4,1.9,20,0.9,180,'1 Portion'],
['Kartoffelknödel, gekocht',110,2,0.3,24,0.6,90,'1 Stück'],
// Hülsenfrüchte
['Linsen, gekocht',110,8.5,0.5,16,1,150,'1 Portion'],['Kichererbsen, Dose',120,7,2.2,16,0.6,120,'1 Portion'],['Kidneybohnen, Dose',100,7.5,0.6,13,1,125,'1 Portion'],
['Weiße Bohnen, Dose',90,6.5,0.5,12.5,0.7,125,'1 Portion'],['Edamame, ohne Schale',125,11.5,5.3,6,2,100,'1 Portion'],['Tofu, natur',130,14,7.8,1.2,0.5,100,'1 Portion'],
['Räuchertofu',170,17,10.5,1.5,0.6,100,'1 Portion'],['Tempeh',180,19,9,3.5,0.5,100,'1 Portion'],
// Brot, Getreide
['Brötchen, weiß',270,8.7,1.7,53,2.5,60,'1 Stück'],['Vollkornbrötchen',240,9,2.5,41,2,65,'1 Stück'],['Mischbrot',220,6.5,1.1,44,2,45,'1 Scheibe'],
['Vollkornbrot',205,7,1.4,37,2.5,50,'1 Scheibe'],['Toastbrot',260,8,3.5,48,4,25,'1 Scheibe'],['Baguette',260,8.8,1.2,53,2.5,50,'1 Stück'],
['Laugenbrezel',280,9,4,51,2,85,'1 Stück'],['Croissant',410,8,23,42,7,55,'1 Stück'],['Knäckebrot',335,10,1.7,64,2,10,'1 Scheibe'],
['Tortilla-Wrap, Weizen',305,8,7,51,2,60,'1 Stück'],['Fladenbrot',255,8.5,1.8,50,2,100,'1 Stück'],['Haferflocken',370,13.5,7,58.7,0.8,50,'1 Portion'],
['Cornflakes',375,7.5,0.9,84,8,30,'1 Portion'],['Müsli, ungesüßt',360,10.5,7,59,12,50,'1 Portion'],['Weizenmehl Type 405',345,10,1,72,0.7,100,'1 Portion'],
// Fleisch, Wurst
['Hähnchenbrust, roh',105,23.5,1.2,0,0,150,'1 Stück'],['Hähnchenbrust, gebraten',150,30,3,0,0,130,'1 Stück'],['Hähnchenschenkel mit Haut, gebraten',215,25,13,0,0,130,'1 Stück'],
['Putenbrust, roh',106,24,1,0,0,150,'1 Stück'],['Rinderhackfleisch, roh',215,20,15,0,0,125,'1 Portion'],['Hackfleisch gemischt, roh',240,19,18,0,0,125,'1 Portion'],
['Tatar, roh',120,21.5,3.8,0,0,125,'1 Portion'],['Rumpsteak, roh',130,22.5,4.5,0,0,200,'1 Stück'],['Rinderfilet, roh',120,21.5,4,0,0,180,'1 Stück'],
['Schweinefilet, roh',107,22,2,0,0,150,'1 Portion'],['Schweineschnitzel, roh',106,22,1.9,0,0,150,'1 Stück'],['Schnitzel paniert, gebraten',240,19,12,14,0.8,180,'1 Stück'],
['Lammfleisch, mager, roh',130,20.5,5,0,0,150,'1 Portion'],['Bratwurst, gebraten',290,14,26,0.8,0.5,120,'1 Stück'],['Wiener Würstchen',270,13,24,0.5,0.5,50,'1 Stück'],
['Salami',370,20,32,1,0.8,10,'1 Scheibe'],['Kochschinken',110,19.5,3.3,0.8,0.8,20,'1 Scheibe'],['Rohschinken',210,27,11,0.5,0.4,15,'1 Scheibe'],
['Putenbrust, Aufschnitt',105,21.5,1.6,1,0.9,15,'1 Scheibe'],['Leberwurst',310,14,28,1.5,0.7,30,'1 Portion'],['Bacon, roh',280,15,24.5,0.5,0.3,15,'1 Scheibe'],
['Leberkäse',280,12.5,25,0.8,0.5,120,'1 Scheibe'],
// Fisch
['Lachs, roh',200,20,13.4,0,0,125,'1 Filet'],['Räucherlachs',185,22,10.5,0.5,0.4,50,'1 Portion'],['Thunfisch im eigenen Saft',110,25,1,0,0,130,'1 Dose'],
['Kabeljau, roh',77,17.7,0.6,0,0,150,'1 Filet'],['Forelle, roh',115,20,3.7,0,0,150,'1 Portion'],['Garnelen, gekocht',95,21,1,0.3,0,100,'1 Portion'],
['Fischstäbchen',200,13,9,17,1,30,'1 Stück'],['Matjesfilet',265,16,22.5,0,0,80,'1 Filet'],
// Ei, Milch, Käse
['Ei (Größe M)',140,12.5,9.8,0.7,0.6,55,'1 Stück'],['Eiklar',49,11,0.2,0.7,0.6,33,'1 Stück'],['Milch 3,5 %',65,3.4,3.5,4.8,4.8,200,'1 Glas','ml'],
['Milch 1,5 %',47,3.4,1.5,4.9,4.9,200,'1 Glas','ml'],['Haferdrink, ungesüßt',44,0.8,1.3,7,4,200,'1 Glas','ml'],['Sojadrink, ungesüßt',35,3.5,2,0.5,0.3,200,'1 Glas','ml'],
['Mandeldrink, ungesüßt',15,0.5,1.2,0.2,0.1,200,'1 Glas','ml'],['Naturjoghurt 3,5 %',67,3.8,3.6,4.7,4.7,150,'1 Becher'],['Naturjoghurt 1,5 %',49,4,1.5,5,5,150,'1 Becher'],
['Griechischer Joghurt 10 %',125,5.5,10,3.7,3.7,150,'1 Portion'],['Skyr, natur',63,11,0.2,4,4,150,'1 Portion'],['Magerquark',67,12,0.2,4,4,250,'1 Becher'],
['Speisequark 20 %',100,11,4.4,3.6,3.6,150,'1 Portion'],['Hüttenkäse',95,12.5,4,2.5,2.5,200,'1 Becher'],['Frischkäse, Doppelrahm',250,5.5,24,3.2,3.2,25,'1 Portion'],
['Gouda 48 %',360,24,29,0,0,30,'1 Scheibe'],['Emmentaler 45 %',380,28.5,29.5,0,0,30,'1 Scheibe'],['Mozzarella',245,18.5,18.5,1,1,125,'1 Kugel'],
['Feta',270,16,22.5,0.8,0.8,50,'1 Portion'],['Parmesan',395,33,29,0,0,15,'1 EL'],['Camembert 45 %',285,21,22,0.3,0.3,30,'1 Portion'],
['Halloumi',320,22,25,2,1.5,100,'1 Portion'],['Sahne 30 %',290,2.4,30,3.3,3.3,50,'1 Schuss','ml'],['Schmand 24 %',240,2.7,24,3.2,3.2,30,'1 EL'],
['Saure Sahne 10 %',115,3.1,10,3.6,3.6,30,'1 EL'],
['Cheddar',400,25,33,0.5,0.3,30,'1 Scheibe'],['Edamer 40 %',315,26,23.5,0,0,30,'1 Scheibe'],['Butterkäse 50 %',345,21,29,0,0,30,'1 Scheibe'],
['Tilsiter 45 %',355,26,28,0,0,30,'1 Scheibe'],['Bergkäse 50 %',410,28,33,0,0,30,'1 Scheibe'],['Brie 50 %',330,20,28,0.3,0.3,30,'1 Portion'],
['Gorgonzola',355,19,31,0.5,0.3,30,'1 Portion'],['Raclettekäse',355,24,29,0,0,30,'1 Scheibe'],['Ziegenfrischkäse',240,12,20,2.5,2.5,25,'1 Portion'],
['Schmelzkäse',265,13,21,6,5.5,20,'1 Scheibe'],['Reibekäse',365,25,29,1,0.3,30,'1 Handvoll'],['Mascarpone',400,4.5,41,4,4,30,'1 EL'],['Ricotta',150,9,11,3.5,3.5,50,'1 Portion'],
// Fette, Nüsse
['Butter',740,0.7,82,0.7,0.7,10,'1 Portion'],['Margarine',640,0.2,71,0.4,0.3,10,'1 Portion'],['Olivenöl',820,0,91.5,0,0,10,'1 EL','ml'],
['Rapsöl',825,0,92,0,0,10,'1 EL','ml'],['Mandeln',600,21,52,5.5,4.4,25,'1 Handvoll'],['Walnüsse',680,15,65,7,2.6,25,'1 Handvoll'],
['Haselnüsse',650,14,61.5,7,4.5,25,'1 Handvoll'],['Cashewkerne',580,18,45,27,6,25,'1 Handvoll'],['Erdnüsse, geröstet',610,25,50,11,4.5,25,'1 Handvoll'],
['Erdnussmus',620,26,50,12,5.5,15,'1 EL'],['Sonnenblumenkerne',585,21,49,12,2.5,15,'1 EL'],['Kürbiskerne',575,30,48,5,1.4,15,'1 EL'],
['Leinsamen',490,21,37,3,1,10,'1 EL'],['Chiasamen',445,20,31,4,0.5,10,'1 EL'],
// Süßes, Aufstriche
['Zucker',400,0,0,100,100,4,'1 TL'],['Honig',325,0.4,0,81,80,20,'1 EL'],['Konfitüre',250,0.4,0.2,61,58,20,'1 EL'],
['Nuss-Nougat-Creme',540,6,31,57.5,56,20,'1 EL'],['Vollmilchschokolade',540,7.5,31,57,56,20,'1 Riegel'],['Zartbitterschokolade 70 %',570,8,42,34,29,20,'1 Riegel'],
['Gummibärchen',340,6.5,0.3,77,48,25,'1 Handvoll'],['Kartoffelchips',535,6,34,49,2,30,'1 Handvoll'],['Butterkekse',435,8,11,75,22,5,'1 Stück'],
['Vanilleeis',200,3.5,10.5,23,21,60,'1 Kugel'],['Käsekuchen',270,8,13,30,21,120,'1 Stück'],
['Apfelkuchen',230,3,8.5,35,20,130,'1 Stück'],['Marmorkuchen',390,6,20,46,26,70,'1 Stück'],['Schokoladenkuchen',400,6,21,46,32,80,'1 Stück'],
['Sahnetorte',300,4.5,18,30,22,130,'1 Stück'],['Muffin',390,5.5,20,47,27,75,'1 Stück'],['Donut',410,6,22,47,18,55,'1 Stück'],['Pfannkuchen',200,6.5,8,25,5,100,'1 Stück'],['Waffel',330,6.5,17,37,12,80,'1 Stück'],
// Soßen
['Ketchup',105,1.2,0.1,24,22.5,20,'1 EL'],['Mayonnaise',710,1,78,2,1.7,15,'1 EL'],['Senf, mittelscharf',90,6,4.5,5.5,4,10,'1 TL'],
['Sojasoße',70,8.5,0,8,2.5,15,'1 EL','ml'],['Tomaten, passiert',30,1.4,0.2,5,4.3,200,'1 Portion'],['Pesto Basilikum',450,5,45,6,2.5,30,'1 Portion'],
['Hummus',270,7,21,11,1,50,'1 Portion'],
['Aioli',640,1.2,69,3.5,1.5,20,'1 EL'],['Zaziki',115,4,9,4,3.5,50,'1 Portion'],['Guacamole',160,2,15,3,1,40,'1 Portion'],['Kräuterbutter',660,1,72,1.5,1,10,'1 Portion'],['Remoulade',480,1,49,8,6.5,20,'1 EL'],
// Getränke
['Wasser',0,0,0,0,0,250,'1 Glas','ml'],['Kaffee, schwarz',2,0.2,0,0.3,0,150,'1 Tasse','ml'],['Tee, ungesüßt',0,0,0,0,0,250,'1 Tasse','ml'],
['Apfelsaft',46,0.1,0.1,11,10.5,200,'1 Glas','ml'],['Orangensaft',44,0.7,0.2,9,8.8,200,'1 Glas','ml'],['Cola',42,0,0,10.6,10.6,330,'1 Dose','ml'],
['Cola, zuckerfrei',0.3,0,0,0,0,330,'1 Dose','ml'],['Bier, Pils',42,0.5,0,3,0.1,500,'1 Flasche','ml'],['Bier, alkoholfrei',25,0.4,0,5.3,2.5,500,'1 Flasche','ml'],
['Rotwein, trocken',82,0.1,0,2.5,0.5,200,'1 Glas','ml'],['Weißwein, trocken',74,0.1,0,2.5,0.7,200,'1 Glas','ml'],
// Gerichte und Sport
['Pizza Margherita',235,10,8.5,29,3,350,'1 Pizza'],['Döner im Fladenbrot',215,11.5,10,19.5,2,350,'1 Stück'],['Hamburger',250,13,10,27,5.5,110,'1 Stück'],
['Currywurst mit Soße',230,9.5,18,7.5,6.5,200,'1 Portion'],['Sushi, gemischt',145,6,2.5,24,4,200,'1 Portion'],['Whey-Proteinpulver',390,78,6,7,5,30,'1 Portion'],
];
import { EXTRA } from './extra.js';
import { FOODS2 } from './foods2.js';
export const FOODS = [...R.map(([name, kcal, p, f, c, s, portion, portionName, unit]) => ({
  id: 'b:' + name, name, brand: '', ean: null, unit: unit || 'g', portion, portionName, n: { kcal, p, f, c, s, ...EXTRA.get(name) }, src: 'base'
})), ...FOODS2];
