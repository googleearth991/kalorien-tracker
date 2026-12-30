// Grundliste, zweiter Teil. Gerundete Durchschnittswerte pro 100 g bzw. 100 ml.
// Name | kcal Eiweiß Fett Kohlenhydrate Zucker Ballaststoffe ges.Fett Salz | Portion Portionsname [ml] | Suchwörter (englisch, Oberbegriffe)
const RAW = `Papaya|43 .5 .3 8.8 7.8 1.7 .1 .02|200 Portion|papaya obst fruit
Litschi|68 .8 .4 15 15 1.3 .1 0|10 Stück|lychee obst fruit
Feige, frisch|74 .8 .3 16 16 3 .1 0|50 Stück|fig obst fruit
Feigen, getrocknet|250 3.3 .9 52 48 10 .1 .03|20 Stück|dried figs trockenobst fruit
Kaki|73 .6 .2 16 15 3.6 0 0|180 Stück|persimmon sharon obst fruit
Rhabarber|15 .9 .2 1.4 1.1 1.8 0 .01|150 Portion|rhubarb
Johannisbeeren, rot|43 1.1 .2 7.5 7.3 3.5 0 0|125 Portion|currants obst fruit
Cranberrys, getrocknet|323 .2 1.2 75 65 5.5 .1 .01|25 Handvoll|dried cranberries trockenobst
Aprikosen, getrocknet|238 3.4 .5 50 45 8 0 .02|8 Stück|dried apricots trockenobst
Pflaumen, getrocknet|232 2.2 .4 51 38 7 0 .01|8 Stück|prunes trockenobst backpflaumen
Apfelmus, ungesüßt|48 .3 .2 10.5 10 1.5 0 0|100 Portion|applesauce apfelmark obst
Obstsalat|55 .6 .2 12 11 1.8 0 0|200 Portion|fruit salad obst
Pastinake|66 1.3 .4 12 4.8 4.9 .1 .02|150 Stück|parsnip gemüse vegetables
Fenchel|25 1.4 .3 2.8 2.5 3.1 .1 .12|200 Stück|fennel gemüse vegetables
Mangold|18 2 .3 1 .8 1.6 0 .4|200 Portion|chard gemüse vegetables
Chinakohl|14 1.2 .2 1.3 1.2 1.3 0 .02|150 Portion|chinese napa cabbage gemüse
Pak Choi|14 1.4 .2 1.2 1 1 0 .16|150 Portion|bok choy gemüse vegetables
Grünkohl|43 4.3 .9 2.5 1.2 4.2 .1 .1|200 Portion|kale gemüse vegetables
Zuckerschoten|39 2.8 .2 5 4 2.6 0 .01|100 Portion|snow peas gemüse vegetables
Frühlingszwiebel|28 1.8 .2 3.5 2.5 2.2 0 .02|15 Stück|spring onion scallion gemüse
Spargel, grün|21 2.2 .1 2 1.9 2.1 0 .01|250 Portion|green asparagus gemüse vegetables
Butternut-Kürbis|42 1.1 .1 8.3 2.2 2 0 .01|200 Portion|butternut squash gemüse
Romanasalat|18 1.2 .3 1.6 1.2 2 0 .02|80 Portion|romaine lettuce salad
Tomaten, getrocknet in Öl|215 5 14 14 10 6 1.9 2|20 Portion|sun dried tomatoes
Oliven, schwarz|155 1.5 15 2 .3 3 2.2 3|20 Portion|black olives
Maiskolben, gekocht|99 3.4 1.5 17 4.5 2.4 .2 .01|200 Stück|corn on the cob gemüse
Apfelrotkohl, Glas|62 1.2 .5 12 11 2.3 .1 .8|150 Portion|braised red cabbage gemüse
Rahmspinat|61 2.8 3.5 3.5 1.2 2 2 .7|150 Portion|creamed spinach gemüse
Gemüsemischung, tiefgekühlt|40 2 .4 5.5 3 3 .1 .05|200 Portion|frozen mixed vegetables
Krautsalat|94 1 6.5 7 6.5 1.8 .6 .9|100 Portion|coleslaw
Kimchi|20 1.3 .3 2 1.3 2 0 2|50 Portion|kimchi gemüse
Bratkartoffeln|144 2.4 6.5 18 1 2 .8 .7|250 Portion|fried potatoes beilage
Pommes frites, Backofen|189 3 7 27 .7 3 .8 .4|150 Portion|oven fries french beilage
Kroketten|216 3.3 10 27 1.2 2.5 1.2 .9|150 Portion|potato croquettes beilage
Kartoffelpuffer|210 3 11.5 22.5 1 2 1.3 .9|70 Stück|potato pancake hash brown reibekuchen rösti
Kartoffelecken|161 2.5 6 23 .8 2.8 .7 .7|200 Portion|potato wedges beilage
Kartoffelsalat mit Mayonnaise|139 1.8 8.5 13 2 1.5 .8 .9|200 Portion|potato salad beilage
Kartoffelsalat mit Brühe|96 1.8 3.5 13.5 1.5 1.5 .4 .8|200 Portion|potato salad broth beilage
Kartoffelgratin|147 4 9 12 1.5 1.3 5.5 .8|250 Portion|potato gratin beilage
Semmelknödel, gekocht|167 6 4 26 2.5 1.5 1.5 1|100 Stück|bread dumpling beilage
Basmatireis, gekocht|129 2.8 .3 28.5 .1 .4 .1 .01|180 Portion|basmati rice cooked beilage
Milchreis|115 3.3 3 18.5 8.5 .3 1.9 .1|200 Portion|rice pudding dessert nachtisch
Reisnudeln, gekocht|107 1.8 .2 24 0 1 0 .02|200 Portion|rice noodles
Mie-Nudeln, gekocht|140 5 .8 27.5 .5 1.5 .2 .3|200 Portion|chinese egg noodles ramen
Tortellini mit Käse, gekocht|212 8.5 5.5 31 2 2 2.8 .9|250 Portion|cheese tortellini pasta nudeln
Maultaschen|196 8.5 8 21.5 1.5 1.8 3 1.6|85 Stück|swabian ravioli dumplings nudeln
Rote Linsen, gekocht|117 8.5 .5 17.5 .8 4.5 .1 .01|180 Portion|red lentils
Schwarze Bohnen, Dose|95 6.5 .5 13 .5 6.5 .1 .6|120 Portion|black beans
Falafel|282 10 15 23 2.5 7 1.7 1.3|20 Stück|falafel vegan
Veganes Hack|174 17 8 5.5 1 6 .9 1.3|100 Portion|vegan mince ground
Veganer Burger-Patty|211 17 13 4 1 5 3 1.2|100 Stück|vegan burger patty
Sojajoghurt, natur|48 4 2.3 2.2 2 .8 .4 .1|150 Becher|soy yogurt yoghurt vegan
Proteinpulver, vegan|378 75 6 4 1 4 1.2 2.5|30 Portion|vegan pea protein powder eiweißpulver
ESN ISOCLEAR|345 83 0 2 .3 0 0 .12|30 Portion|iso clear isoclear whey isolate protein powder eiweißpulver proteinpulver
ESN Designer Whey|373 76 4.5 6.5 5 1 2.3 .9|30 Portion|designer whey protein powder eiweißpulver proteinpulver
ESN Basic Whey|397 74 7.8 7.7 6.2 0 5.2 .65|30 Portion|basic whey protein powder eiweißpulver proteinpulver
Roggenbrot|221 6 1.1 43 3 7.5 .2 1.2|50 Scheibe|rye bread
Dinkelbrot|240 9 2 44 2 5 .3 1.2|50 Scheibe|spelt bread
Ciabatta|266 8.5 3 50 2 2.8 .5 1.4|50 Scheibe|ciabatta bread brot
Laugenbrötchen|285 9 4 52 2 2.7 1 2|80 Stück|pretzel roll laugenstange
Milchbrötchen|330 9 9 52 12 2.4 3 .9|40 Stück|milk roll brioche
Burgerbrötchen|281 9 4.5 50 6 2.8 .8 1.1|60 Stück|burger bun
Bagel|264 10 1.6 51 5 2.7 .3 1.1|85 Stück|bagel brot bread
Zwieback|405 10 5.5 77 13 4 2.5 .9|10 Stück|rusk
Reiswaffeln|388 8 3 81 .5 3.5 .7 .1|8 Stück|rice cakes snack
Salzstangen|385 10 4.5 74 3 4 .5 4|25 Handvoll|pretzel sticks snack brezeln
Naan-Brot|291 9 6 49 4 2.5 1.2 1.1|90 Stück|naan indian bread
Toastbrot, Vollkorn|240 9 3.5 40 3.5 6.5 .5 1.1|25 Scheibe|whole grain toast bread
Knuspermüsli|451 9 17 62 20 7 4 .3|50 Portion|granola crunchy muesli cereal
Hähnchenflügel, gebraten|254 24 17.5 0 0 0 4.9 .8|50 Stück|chicken wings
Hähnchen-Nuggets|245 14 13 17.5 1 1.2 1.7 1.1|20 Stück|chicken nuggets
Entenbrust mit Haut, roh|230 18 17.5 0 0 0 5.5 .15|200 Portion|duck breast geflügel fleisch meat
Gänsekeule, gebraten|301 28 21 0 0 0 6.5 .6|250 Portion|goose leg geflügel fleisch meat
Rinderhüftsteak, roh|120 22 3.5 0 0 0 1.4 .13|200 Portion|sirloin steak
Entrecôte, roh|206 20 14 0 0 0 6 .13|250 Portion|ribeye steak rindfleisch beef fleisch
Rinderhackfleisch, mager, roh|129 21 5 0 0 0 2.2 .15|125 Portion|lean ground beef minced
Rindergulasch|125 13 6 4.5 2 .8 2.2 .9|300 Portion|beef goulash stew gericht
Schweinenacken, roh|195 18 13.7 0 0 0 5 .15|180 Portion|pork neck nackensteak
Schweinekotelett, roh|149 21.5 7 0 0 0 2.6 .14|180 Stück|pork chop
Schweinebraten|230 27 13.5 0 0 0 4.8 .8|150 Portion|roast pork
Frikadelle|245 16 16 9 1.5 .8 6 1.6|100 Stück|meatball meat patty bulette fleischpflanzerl hack
Mettwurst|393 14.5 37 .5 .5 0 14 2.8|20 Portion|smoked pork sausage teewurst
Mett|248 17 20 0 0 0 7.8 1.8|50 Portion|raw minced pork hackepeter hack
Lyoner|281 12.5 25.5 .5 .5 0 9.8 2|15 Scheibe|bologna fleischwurst
Weißwurst|286 11.5 26.5 .5 .5 0 10 1.8|60 Stück|bavarian white sausage
Chorizo|420 22 36 2 1 0 13.5 3.7|20 Portion|chorizo wurst sausage
Geflügelwurst|186 14.5 14 .5 .5 0 4 2|15 Scheibe|poultry sausage slices aufschnitt
Lachs, gebraten|215 23.5 13.5 0 0 0 2.7 .5|150 Portion|fried salmon cooked
Seelachs, roh|80 18 .9 0 0 0 .1 .2|150 Portion|pollock saithe
Thunfisch, roh|108 23.5 1.5 0 0 0 .4 .1|150 Portion|raw tuna steak
Thunfisch in Öl|190 25 10 0 0 0 1.6 1|65 Portion|tuna in oil
Makrele, geräuchert|291 20 23.5 0 0 0 5.3 1.9|100 Portion|smoked mackerel fisch fish
Backfisch|215 13.5 11.5 14 1 .8 1.2 1|150 Stück|battered fried fish fisch
Rührei|183 12 14.5 1.2 1.2 0 5 .8|120 Portion|scrambled eggs eier
Spiegelei|194 13 15.5 .6 .6 0 4 .6|55 Stück|fried egg eier
Milch 0,1 %|35 3.4 .1 5 5 0 .1 .13|200 Glas ml|skimmed milk magermilch
Buttermilch|36 3.3 .6 4 4 0 .4 .13|250 Glas ml|buttermilk milchprodukte
Kefir|45 3.4 1.5 4.1 4.1 0 1 .12|250 Glas ml|kefir milchprodukte dairy
Ayran|35 1.8 1.8 2.8 2.8 0 1.2 .6|250 Glas ml|ayran yogurt drink getränk
Kakaogetränk|76 3.4 2.2 10.5 10 .5 1.4 .13|250 Glas ml|hot chocolate cocoa milk trinkschokolade getränk
Fruchtjoghurt|94 3.6 3 13 12.5 .3 2 .1|150 Becher|fruit yogurt yoghurt
Fruchtquark|110 7 3 13.5 13 .3 2 .1|150 Becher|fruit quark curd
Proteinpudding|76 10 1.5 5.5 4.5 .3 .9 .15|200 Becher|protein pudding high eiweiß dessert
Schokopudding|116 3 3 19 14 .8 2 .12|150 Becher|chocolate pudding schokolade dessert nachtisch
Vanillepudding|100 3 2.7 16 12 .1 1.8 .12|150 Becher|vanilla pudding custard dessert nachtisch
Crème fraîche|290 2.4 30 2.5 2.5 0 20 .1|30 EL|creme fraiche milchprodukte dairy
Kochsahne 15 %|164 3 15 4.2 4.2 0 10 .1|50 Portion ml|cooking cream light
Kokosmilch|180 1.7 18 2.8 2 .3 16 .05|100 Portion ml|coconut milk
Frischkäse, fettreduziert|110 10 5.5 5 5 0 3.7 .8|25 Portion|light cream cheese
Harzer Käse|123 29 .5 .5 0 0 .3 3.5|50 Portion|harz sour milk cheese handkäse
Gouda, fettreduziert|270 30 16.5 0 0 0 11 1.7|30 Scheibe|light reduced fat gouda cheese
Mozzarella, light|164 19.5 9 1.2 1.2 0 6 .5|125 Kugel|light reduced fat mozzarella cheese
Manchego|430 26 36 .5 .3 0 24 1.8|30 Portion|manchego cheese
Pistazien|602 21 50 12 7 10 6 .01|25 Handvoll|pistachios
Paranüsse|700 14.5 68 4 2.3 7 16 .01|4 Stück|brazil nuts nüsse
Studentenfutter|483 13 29 40 35 6 4 .03|30 Handvoll|trail mix nuts nüsse snack
Sonnenblumenöl|828 0 92 0 0 0 10 0|10 EL ml|sunflower oil öl fett
Kokosöl|895 0 99.5 0 0 0 87 0|10 EL|coconut oil öl fett
Weiße Schokolade|548 6 32 59 59 0 19 .25|20 Riegel|white chocolate sweets
Schokoriegel|480 4 22 66 55 1 10 .4|50 Stück|chocolate bar candy süßigkeiten schokolade
Müsliriegel|411 6 13 65 27 5 5 .3|25 Stück|cereal granola bar snack
Proteinriegel|372 33 12 30 4 8 5 .6|55 Stück|protein bar eiweißriegel snack
Popcorn, süß|436 6 13 70 27 8 1.5 .1|50 Portion|sweet popcorn snack süßigkeiten
Popcorn, salzig|479 8.5 25 50 1 10 3 1.8|50 Portion|salted popcorn snack
Tortillachips|491 6.5 23 62 1.5 5 2.5 1|30 Handvoll|nachos tortilla chips snack
Erdnussflips|511 11 27 54 2.5 4 3 1.7|30 Handvoll|peanut puffs snack
Cookies|492 5.5 24 62 34 3 11 .7|25 Stück|chocolate chip cookies kekse biscuits süßigkeiten
Lebkuchen|378 6 10 64 40 3 5 .3|30 Stück|gingerbread kekse kuchen
Berliner|329 7 13 45 15 2 5 .7|70 Stück|jam filled doughnut krapfen donut pfannkuchen gebäck
Zimtschnecke|372 6 16 50 20 2 7 .7|90 Stück|cinnamon roll bun gebäck pastry franzbrötchen
Brownie|432 5 23 50 36 2.5 10 .5|60 Stück|brownie schokolade
Streuselkuchen|369 5.5 15 52 22 2 8 .4|100 Stück|crumb cake
Tiramisu|286 5 17 28 20 .5 10 .2|150 Portion|tiramisu dessert nachtisch
Schokoladeneis|210 4 11 23 20 1.5 7 .15|60 Kugel|chocolate ice cream icecream eis
Fruchteis|125 .4 .2 30 27 .5 .1 .01|60 Kugel|sorbet fruit ice icecream eis
Ahornsirup|265 0 .1 66 60 0 0 .02|15 EL|maple syrup
Tomatensoße|56 1.6 2 7 5.5 1.8 .3 1|150 Portion|tomato pasta sauce soße
Bolognesesoße|100 6.5 5.5 5.5 4 1.3 2 .9|180 Portion|bolognese meat sauce soße
Bratensoße|45 1 2.3 5 .8 .2 1 1|80 Portion|gravy sauce soße
BBQ-Soße|154 1 .4 36 32 1 .1 1.8|20 EL|barbecue sauce grillsoße dip
Joghurtdressing|200 1.2 18 8 7 .2 1.7 1.5|30 Portion|yogurt salad dressing soße sauce
Essig-Öl-Dressing|327 .3 34 5 4.5 0 3.5 1.8|20 Portion|vinaigrette salad dressing soße sauce
Cappuccino|35 1.9 1.8 2.8 2.8 0 1.2 .07|180 Tasse ml|cappuccino coffee kaffee getränk milchkaffee
Latte Macchiato|49 2.7 2.7 3.6 3.6 0 1.7 .1|250 Glas ml|latte coffee kaffee getränk milchkaffee
Apfelschorle|26 .1 0 6.2 6 0 0 .01|250 Glas ml|apple spritzer getränk
Eistee|29 0 0 7.2 7.1 0 0 .02|330 Glas ml|iced tea getränk
Limonade|39 0 0 9.7 9.6 0 0 .01|330 Dose ml|lemonade soda fanta sprite getränk
Energydrink|45 0 0 11 11 0 0 .2|250 Dose ml|energy drink red bull getränk
Traubensaft|67 .3 .1 16.3 16 0 0 .01|200 Glas ml|grape juice getränk saft
Multivitaminsaft|47 .4 .1 11 10.5 .3 0 .01|200 Glas ml|multivitamin juice getränk saft
Smoothie|56 .6 .2 12.5 11.5 1 0 .01|250 Flasche ml|smoothie getränk obst
Weizenbier|45 .5 0 3.2 .3 0 0 .01|500 Flasche ml|wheat beer hefeweizen weißbier alkohol getränk
Radler|42 .3 0 6.5 5.5 0 0 .01|500 Flasche ml|shandy beer bier alkohol getränk
Sekt, trocken|80 .1 0 2.5 2.3 0 0 .01|100 Glas ml|sparkling wine champagne prosecco alkohol getränk
Pizza Salami|258 11 12 26 3 2 5 1.5|350 Pizza|salami pepperoni pizza fastfood gericht
Lasagne|141 7.5 7 11.5 3 1 3.3 .8|350 Portion|lasagna pasta gericht
Spaghetti Bolognese|124 6.5 3.5 16 2.5 1.5 1.2 .5|400 Portion|spaghetti bolognese pasta nudeln gericht
Spaghetti Carbonara|195 8 9 20 1 1.2 3.8 .8|350 Portion|spaghetti carbonara pasta nudeln gericht
Chili con Carne|103 8 4 7 2.5 3.5 1.5 .8|350 Portion|chili con carne eintopf gericht hack
Linseneintopf|75 4.5 2 8.5 1 2.5 .7 .8|400 Portion|lentil stew soup suppe gericht
Hühnersuppe|35 2.8 1.2 3.2 .6 .4 .3 .8|350 Portion|chicken soup suppe gericht
Tomatensuppe|44 1 1.8 5.5 4.3 .8 .8 .8|300 Portion|tomato soup suppe gericht
Kürbissuppe|50 1 2.6 5 2.8 1.2 1.4 .7|300 Portion|pumpkin soup suppe gericht
Dürüm Döner|215 11 9.5 20.5 2 1.8 3.3 1.3|400 Stück|durum doner kebab wrap fastfood gericht
Cheeseburger|265 14 12.5 23.5 5 1.5 5.7 1.3|120 Stück|cheeseburger hamburger fastfood gericht
Flammkuchen|263 8.5 13.5 26 2.5 1.6 6.5 1.2|250 Stück|tarte flambee gericht
Käsespätzle|214 9.5 10 21 1 1.2 5.5 .9|300 Portion|cheese spaetzle gericht
Hähnchen-Curry mit Reis|132 7.5 4.5 15 1.5 1 2.3 .6|400 Portion|chicken curry rice gericht
Gebratener Reis mit Ei|165 4.5 5 25 1 1 1 .9|350 Portion|egg fried rice gericht
Frühlingsrolle|219 5 11 24 2.5 2 1.5 1.1|60 Stück|spring roll fastfood
Burrito|195 8.5 7 23 2 3 2.8 1|300 Stück|burrito wrap fastfood gericht
Caesar Salad|140 8.5 10 3.5 1.5 1.2 2.3 .8|300 Portion|caesar salat gericht
Griechischer Salat|89 3 7 3 2.7 1.1 3 .8|300 Portion|greek salad salat gericht`;
export const WORDS = new Map();
export const FOODS2 = RAW.split('\n').map((l) => {
  const [name, vals, por, words] = l.split('|'), [kcal, p, f, c, s, fb, sf, sa] = vals.split(' ').map(Number), [amount, label, unit] = por.split(' ');
  WORDS.set(name, words);
  return { id: 'b:' + name, name, brand: '', ean: null, unit: unit || 'g', portion: Number(amount), portionName: '1 ' + label, n: { kcal, p, f, c, s, fb, sf, sa }, src: 'base' };
});
