// Suche: Name, Marke, Barcode, englische Namen und Oberbegriffe (Käse findet Gouda, cheese auch).
import { norm } from './core.js';
import { WORDS } from './foods2.js';

const key = (s) => norm(s).replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'); // Kaese = Käse
const EN_RAW = `Apfel=apple;Banane=banana;Birne=pear;Orange=orange;Mandarine=mandarin tangerine clementine;Zitrone=lemon;Grapefruit=grapefruit;Kiwi=kiwi;Erdbeeren=strawberries strawberry;Himbeeren=raspberries raspberry;Heidelbeeren=blueberries blueberry blaubeeren;Brombeeren=blackberries blackberry;Weintrauben=grapes;Kirschen, süß=cherries cherry;Pflaume=plum;Pfirsich=peach;Nektarine=nectarine;Aprikose=apricot;Mango=mango;Ananas=pineapple;Wassermelone=watermelon;Honigmelone=honeydew melon;Granatapfelkerne=pomegranate;Datteln, getrocknet=dates date;Rosinen=raisins
Karotte=carrot möhre;Tomate=tomato;Kirschtomaten=cherry tomatoes;Gurke=cucumber;Paprika, rot=red bell pepper;Paprika, grün=green bell pepper;Brokkoli=broccoli;Blumenkohl=cauliflower;Zucchini=zucchini courgette;Aubergine=eggplant aubergine;Spinat=spinach;Kopfsalat=lettuce;Feldsalat=lambs lettuce;Rucola=arugula rocket;Eisbergsalat=iceberg lettuce;Zwiebel=onion;Knoblauch=garlic;Lauch=leek porree;Champignons=mushrooms pilze;Spargel, weiß=asparagus;Grüne Bohnen=green beans;Erbsen, grün=peas;Mais, Dose=corn sweetcorn;Rotkohl=red cabbage;Weißkohl=white cabbage;Wirsing=savoy cabbage;Rosenkohl=brussels sprouts;Kohlrabi=kohlrabi;Rote Bete, gekocht=beetroot beet;Kürbis (Hokkaido)=pumpkin squash;Sellerie, Stange=celery;Radieschen=radish;Sauerkraut=sauerkraut;Avocado=avocado;Oliven, grün=olives;Saure Gurken=pickles gherkins gewürzgurken
Kartoffeln, gekocht=potatoes potato boiled;Süßkartoffel, gekocht=sweet potato;Pommes frites, frittiert=french fries chips;Kartoffelpüree=mashed potatoes;Reis, gekocht=rice cooked;Reis, roh=rice raw uncooked;Vollkornreis, gekocht=brown rice cooked;Nudeln, gekocht=pasta noodles spaghetti penne cooked;Nudeln, roh=pasta noodles spaghetti penne raw uncooked;Vollkornnudeln, gekocht=whole wheat pasta;Spätzle, gekocht=spaetzle egg noodles;Gnocchi=gnocchi;Couscous, gekocht=couscous;Bulgur, gekocht=bulgur;Quinoa, gekocht=quinoa;Kartoffelknödel, gekocht=potato dumpling klöße
Linsen, gekocht=lentils;Kichererbsen, Dose=chickpeas;Kidneybohnen, Dose=kidney beans;Weiße Bohnen, Dose=white beans;Edamame, ohne Schale=edamame soybeans;Tofu, natur=tofu;Räuchertofu=smoked tofu;Tempeh=tempeh
Brötchen, weiß=bread roll bun semmel;Vollkornbrötchen=whole grain roll;Mischbrot=mixed rye bread;Vollkornbrot=whole grain bread;Toastbrot=toast white bread;Baguette=baguette;Laugenbrezel=pretzel;Croissant=croissant;Knäckebrot=crispbread;Tortilla-Wrap, Weizen=tortilla wrap;Fladenbrot=flatbread pita;Haferflocken=oats oatmeal porridge;Cornflakes=cornflakes;Müsli, ungesüßt=muesli granola;Weizenmehl Type 405=wheat flour
Hähnchenbrust, roh=chicken breast raw;Hähnchenbrust, gebraten=chicken breast cooked fried;Hähnchenschenkel mit Haut, gebraten=chicken thigh leg;Putenbrust, roh=turkey breast;Rinderhackfleisch, roh=ground beef minced;Hackfleisch gemischt, roh=ground meat minced;Tatar, roh=lean ground beef tartare;Rumpsteak, roh=rump steak sirloin;Rinderfilet, roh=beef tenderloin fillet;Schweinefilet, roh=pork tenderloin fillet;Schweineschnitzel, roh=pork cutlet;Schnitzel paniert, gebraten=breaded schnitzel;Lammfleisch, mager, roh=lamb;Bratwurst, gebraten=grilled sausage;Wiener Würstchen=frankfurter hot dog sausage;Salami=salami;Kochschinken=cooked ham;Rohschinken=cured ham prosciutto;Putenbrust, Aufschnitt=turkey slices;Leberwurst=liver sausage;Bacon, roh=bacon speck;Leberkäse=meatloaf fleischkäse
Lachs, roh=salmon;Räucherlachs=smoked salmon;Thunfisch im eigenen Saft=tuna;Kabeljau, roh=cod dorsch;Forelle, roh=trout;Garnelen, gekocht=shrimps prawns;Fischstäbchen=fish fingers sticks;Matjesfilet=herring hering
Ei (Größe M)=egg eggs eier;Eiklar=egg white eiweiß;Milch 3,5 %=whole milk vollmilch;Milch 1,5 %=low fat milk;Haferdrink, ungesüßt=oat milk hafermilch;Sojadrink, ungesüßt=soy milk sojamilch;Mandeldrink, ungesüßt=almond milk mandelmilch;Naturjoghurt 3,5 %=plain yogurt yoghurt;Naturjoghurt 1,5 %=low fat yogurt yoghurt;Griechischer Joghurt 10 %=greek yogurt yoghurt;Skyr, natur=skyr;Magerquark=low fat quark curd;Speisequark 20 %=quark curd;Hüttenkäse=cottage cheese körniger frischkäse;Frischkäse, Doppelrahm=cream cheese;Gouda 48 %=gouda;Emmentaler 45 %=emmental swiss;Mozzarella=mozzarella;Feta=feta hirtenkäse schafskäse;Parmesan=parmesan;Camembert 45 %=camembert;Halloumi=halloumi;Sahne 30 %=cream;Schmand 24 %=sour cream;Saure Sahne 10 %=sour cream
Cheddar=cheddar;Edamer 40 %=edam;Butterkäse 50 %=butter mild cheese;Tilsiter 45 %=tilsit;Bergkäse 50 %=mountain alpine cheese;Brie 50 %=brie;Gorgonzola=gorgonzola blue cheese blauschimmelkäse;Raclettekäse=raclette;Ziegenfrischkäse=goat cheese;Schmelzkäse=processed cheese slices scheibletten;Reibekäse=grated shredded cheese streukäse;Mascarpone=mascarpone;Ricotta=ricotta
Butter=butter;Margarine=margarine;Olivenöl=olive oil;Rapsöl=rapeseed canola oil;Mandeln=almonds;Walnüsse=walnuts;Haselnüsse=hazelnuts;Cashewkerne=cashews;Erdnüsse, geröstet=peanuts;Erdnussmus=peanut butter erdnussbutter;Sonnenblumenkerne=sunflower seeds;Kürbiskerne=pumpkin seeds;Leinsamen=flaxseed linseed;Chiasamen=chia seeds
Zucker=sugar;Honig=honey;Konfitüre=jam marmelade;Nuss-Nougat-Creme=chocolate hazelnut spread;Vollmilchschokolade=milk chocolate;Zartbitterschokolade 70 %=dark chocolate;Gummibärchen=gummy bears;Kartoffelchips=potato chips crisps;Butterkekse=butter biscuits cookies;Vanilleeis=vanilla ice cream;Käsekuchen=cheesecake;Apfelkuchen=apple pie cake;Marmorkuchen=marble cake;Schokoladenkuchen=chocolate cake;Sahnetorte=cream cake gateau;Muffin=muffin;Donut=donut doughnut krapfen;Pfannkuchen=pancake crepe eierkuchen;Waffel=waffle
Ketchup=ketchup;Mayonnaise=mayonnaise mayo;Senf, mittelscharf=mustard;Sojasoße=soy sauce;Tomaten, passiert=tomato puree passata;Pesto Basilikum=basil pesto;Hummus=hummus;Aioli=aioli garlic mayo knoblauchcreme;Zaziki=tzatziki;Guacamole=guacamole;Kräuterbutter=herb garlic butter;Remoulade=remoulade tartar sauce
Wasser=water;Kaffee, schwarz=black coffee;Tee, ungesüßt=tea;Apfelsaft=apple juice;Orangensaft=orange juice;Cola=coke cola;Cola, zuckerfrei=diet coke zero sugar free light;Bier, Pils=beer;Bier, alkoholfrei=non alcoholic beer;Rotwein, trocken=red wine;Weißwein, trocken=white wine
Pizza Margherita=pizza;Döner im Fladenbrot=doner kebab;Hamburger=burger;Currywurst mit Soße=curry sausage;Sushi, gemischt=sushi;Whey-Proteinpulver=whey protein powder eiweißpulver`;
export const EN = new Map(EN_RAW.split(/[;\n]/).map((x) => { const [a, b] = x.split('='); return [a, key(b)]; }));
for (const [a, b] of WORDS) EN.set(a, key(b));

// Oberbegriffe (deutsch und englisch) | Wortteile, die dazugehören
const GROUPS = `Käse cheese|gouda emmental cheddar edamer mozzarella feta parmesan camembert halloumi brie gorgonzola raclette tilsit bergkäse butterkäse frischkäse hüttenkäse schmelzkäse reibekäse ricotta mascarpone gruyere pecorino manchego maasdamer leerdammer appenzeller babybel burrata hirtenkäse schafskäse ziegenkäse roquefort limburger harzer
Obst Früchte fruit|apfel banane birne orange mandarine zitrone grapefruit kiwi erdbeer himbeer heidelbeer brombeer weintrauben kirschen pflaume pfirsich nektarine aprikose mango ananas melone granatapfel datteln rosinen
Beeren berries|erdbeer himbeer heidelbeer brombeer johannisbeer
Gemüse vegetables veggies|karotte tomate gurke paprika brokkoli blumenkohl zucchini aubergine spinat kopfsalat feldsalat rucola eisbergsalat zwiebel knoblauch lauch champignon spargel bohnen erbsen mais rotkohl weisskohl wirsing rosenkohl kohlrabi bete kürbis sellerie radieschen sauerkraut
Kohl cabbage|wirsing kohlrabi sauerkraut brokkoli
Salat salad|kopfsalat feldsalat rucola eisbergsalat
Fleisch meat|hähnchen pute rinder rumpsteak schwein hackfleisch tatar lamm schnitzel steak bratwurst
Geflügel poultry|hähnchen huhn pute truthahn ente
Huhn Hühnchen Hähnchen chicken|hähnchen
Rind Rindfleisch beef|rinder rumpsteak tatar
Schwein Schweinefleisch pork|schwein schnitzel kochschinken bacon
Hack mince|hackfleisch tatar
Wurst Aufschnitt sausage coldcuts|bratwurst wiener salami schinken aufschnitt leberwurst leberkäse currywurst mortadella lyoner
Schinken ham|kochschinken rohschinken prosciutto serrano
Fisch fish seafood Meeresfrüchte|lachs thunfisch kabeljau forelle garnelen fischstäbchen matjes
Brot bread Backwaren bakery|brötchen brot baguette brezel croissant toast fladenbrot tortilla
Getreide Cerealien cereals grain|haferflocken cornflakes müsli weizenmehl bulgur couscous quinoa
Nudeln pasta noodles|nudeln spätzle gnocchi spaghetti penne fusilli tagliatelle makkaroni
Beilage Beilagen side|kartoffel reis nudeln spätzle gnocchi couscous bulgur quinoa pommes süßkartoffel
Kartoffel potato|pommes kartoffel gnocchi
Hülsenfrüchte legumes pulses|linsen kichererbsen bohnen edamame tofu erbsen hummus
Milchprodukte dairy|milch joghurt skyr quark sahne schmand gouda emmental cheddar mozzarella feta butter frischkäse hüttenkäse
Nüsse nuts Nuss|mandeln walnüsse haselnüsse cashewkerne erdnüsse pistazien
Samen Kerne seeds|leinsamen chiasamen sonnenblumenkerne kürbiskerne
Öl Fett oil fat|olivenöl rapsöl butter margarine
Kuchen Torte cake Gebäck pastry|kuchen torte muffin donut waffel croissant pfannkuchen brownie
Schokolade chocolate Schoko|schokolade schokoladenkuchen nougat milka lindt
Süßigkeiten Süßes sweets candy|schokolade gummibärchen butterkekse vanilleeis zucker honig muffin donut nougat
Kekse cookies biscuits|butterkekse
Eis icecream|vanilleeis
Snacks Knabberei|kartoffelchips gummibärchen erdnüsse butterkekse schokolade
Aufstrich spread|konfitüre honig nougat frischkäse erdnussmus hummus butter leberwurst
Soße Sauce Dip Soßen|ketchup mayonnaise senf sojasoße pesto hummus aioli zaziki guacamole remoulade
Getränke Getränk drinks beverages|wasser kaffee tee saft apfelsaft orangensaft cola bier rotwein weisswein haferdrink sojadrink mandeldrink
Saft juice|apfelsaft orangensaft
Alkohol alcohol|bier rotwein weisswein
Wein wine|rotwein weisswein
Gericht Gerichte Mahlzeit dish meal|pizza döner hamburger currywurst sushi
Suppe soup|suppe eintopf
Fastfood|pizza döner hamburger currywurst pommes
Vegan vegetarisch|tofu tempeh edamame linsen kichererbsen bohnen
Protein Eiweiß|whey magerquark skyr hüttenkäse hähnchenbrust putenbrust thunfisch eiklar tofu garnelen`
  .split('\n').map((l) => { const [t, m] = l.split('|'); return { terms: key(t).split(' '), members: key(m).split(' ') }; });

const cache = new WeakMap();
function info(p) {
  let i = cache.get(p);
  if (!i) { const name = key(p.name); i = { name, tokens: name.split(' '), en: p.src === 'base' ? (EN.get(p.name) || '').split(' ') : [], rest: key(p.brand) + ' ' + (p.ean || '') }; cache.set(p, i); }
  return i;
}
const isMember = (i, g) => g.members.some((m) => i.tokens.some((t) => t === m || (m.length >= 5 && t.includes(m)) || (m.length === 4 && t.startsWith(m))));
// Kleiner ist besser, null heißt kein Treffer. Jedes Wort muss passen.
export function matchScore(p, q) {
  const i = info(p); let sum = 0;
  for (const w of key(q).split(' ').filter(Boolean)) {
    let s = 9;
    if (i.tokens[0] === w) s = 0; else if (i.tokens.includes(w)) s = 0.2; else if (i.en[0] === w) s = 0.35; else if (i.en.includes(w)) s = 0.9;
    else if (i.tokens[0].startsWith(w)) s = 1; else if (i.tokens.some((t) => t.startsWith(w))) s = 1.2; else if (i.en.some((t) => t.startsWith(w))) s = 1.4;
    else if (w.length >= 4 && i.name.includes(w)) s = 2; else if (i.rest.includes(w)) s = 2.5;
    if (s > 0.3) for (const g of GROUPS) {
      const v = g.terms.includes(w) ? (i.tokens.some((t) => t.endsWith(w)) ? 0.3 : 0.35) : w.length >= 3 && g.terms.some((t) => t.startsWith(w)) ? 1.6 : 9;
      if (v < s && isMember(i, g)) s = v;
    }
    if (s === 9) return null;
    sum += s;
  }
  return sum + i.name.length / 1000;
}
