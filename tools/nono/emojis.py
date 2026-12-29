# 1re étape : dessine chaque emoji (police Noto Color Emoji, licence OFL) en petite grille. Usage : python3 emojis.py > brut.json ; puis node build.js brut.json > ../../nono-lv.js
import cv2,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
L='''🐱 Chat|Cat;🐶 Chien|Dog;🦊 Renard|Fox;🐸 Grenouille|Frog;🐧 Manchot|Penguin;🦆 Canard|Duck;🐬 Dauphin|Dolphin;🦀 Crabe|Crab;🐢 Tortue|Turtle;🍎 Pomme|Apple;🍐 Poire|Pear;🍒 Cerises|Cherries;🍓 Fraise|Strawberry;🍄 Champignon|Mushroom;🌵 Cactus|Cactus;🌲 Sapin|Fir tree;🌷 Tulipe|Tulip;🏠 Maison|House;⛵ Voilier|Sailboat;🚗 Voiture|Car;🚀 Fusée|Rocket;⚓ Ancre|Anchor;🔑 Clé|Key;🎸 Guitare|Guitar;⭐ Étoile|Star;👑 Couronne|Crown;💎 Diamant|Diamond;🍷 Verre de vin|Wine glass;🧀 Fromage|Cheese;🎁 Cadeau|Gift;🔔 Cloche|Bell;💡 Ampoule|Light bulb;✂️ Ciseaux|Scissors;🎈 Ballon|Balloon;🦉 Hibou|Owl;🐼 Panda|Panda;🐯 Tigre|Tiger;🦁 Lion|Lion;🐮 Vache|Cow;🐷 Cochon|Pig;🐵 Singe|Monkey;🐔 Poule|Hen;🐤 Poussin|Chick;🦅 Aigle|Eagle;🐝 Abeille|Bee;🐞 Coccinelle|Ladybird;🐳 Baleine|Whale;🐠 Poisson|Fish;🦈 Requin|Shark;🐊 Crocodile|Crocodile;🦒 Girafe|Giraffe;🐫 Chameau|Camel;🐿️ Écureuil|Squirrel;🦔 Hérisson|Hedgehog;🐻 Ours|Bear;🐨 Koala|Koala;🍌 Banane|Banana;🍇 Raisin|Grapes;🍉 Pastèque|Watermelon;🍋 Citron|Lemon;🍊 Orange|Orange;🍍 Ananas|Pineapple;🥑 Avocat|Avocado;🥕 Carotte|Carrot;🌽 Maïs|Corn;🍆 Aubergine|Aubergine;🍔 Hamburger|Burger;🍦 Glace|Ice cream;🍩 Donut|Doughnut;🎂 Gâteau|Cake;🧁 Petit gâteau|Cupcake;🍺 Bière|Beer;☕ Café|Coffee;🌻 Tournesol|Sunflower;🌹 Rose|Rose;🍁 Érable|Maple leaf;🍀 Trèfle|Clover;🌴 Palmier|Palm tree;🌈 Arc-en-ciel|Rainbow;☀️ Soleil|Sun;🌙 Lune|Moon;⚡ Éclair|Lightning;🔥 Flamme|Flame;💧 Goutte|Drop;⛄ Bonhomme de neige|Snowman;🎃 Citrouille|Pumpkin;🎄 Sapin de Noël|Christmas tree;👻 Fantôme|Ghost;🤖 Robot|Robot;👽 Extraterrestre|Alien;💀 Crâne|Skull;🏰 Château|Castle;⛺ Tente|Tent;🚂 Locomotive|Locomotive;🚌 Bus|Bus;🚜 Tracteur|Tractor;🚁 Hélicoptère|Helicopter;🎩 Chapeau|Top hat;👟 Basket|Trainer;👜 Sac|Handbag;🧦 Chaussettes|Socks;👕 T-shirt|T-shirt;🕶️ Lunettes|Sunglasses;⌚ Montre|Watch;📷 Appareil photo|Camera;☎️ Téléphone|Telephone;🏆 Trophée|Trophy;⚽ Ballon de foot|Football;🎳 Bowling|Bowling;🎲 Dé|Die;🧲 Aimant|Magnet;🔨 Marteau|Hammer;🔒 Cadenas|Padlock;🎺 Trompette|Trumpet;🥁 Tambour|Drum;🎻 Violon|Violin;🌍 Terre|Earth;🗿 Moaï|Moai;🦋 Papillon|Butterfly;🐙 Poulpe|Octopus;🦜 Perroquet|Parrot;🦩 Flamant rose|Flamingo;🐌 Escargot|Snail;🐇 Lapin|Rabbit;🦖 Dinosaure|Dinosaur;🕯️ Bougie|Candle;🧸 Ours en peluche|Teddy bear;🪁 Cerf-volant|Kite;⏳ Sablier|Hourglass;☂️ Parapluie|Umbrella;🪴 Plante|Potted plant'''
def img(e):
    im=Image.new('RGBA',(180,180),(0,0,0,0));ImageDraw.Draw(im).text((20,20),e,font=F,embedded_color=True)
    im=im.crop(im.getbbox());s=max(im.size);o=Image.new('RGBA',(s,s),(0,0,0,0));o.paste(im,((s-im.width)//2,(s-im.height)//2));return np.array(o)
out=[]
for it in L.split(';'):
    e,names=it.strip().split(' ',1);fr,en=names.split('|');r={'e':e,'fr':fr,'en':en}
    for n in(10,15):
        a=img(e).astype(np.float32);A=a[...,3:]/255;d=cv2.resize(np.concatenate([a[...,:3]*A,A],2),(n,n),interpolation=cv2.INTER_AREA)
        al=d[...,3];rgb=np.clip(d[...,:3]/np.maximum(al[...,None],1e-3),0,255);lum=rgb@np.array([.3,.59,.11]);m=al>.5;l=lum[m]
        t=np.clip(cv2.threshold(l.astype(np.uint8).reshape(-1,1),0,255,cv2.THRESH_BINARY+cv2.THRESH_OTSU)[0],60,235);f=m&(lum<=t)
        if f.mean()<.3:f=m&(lum<=np.percentile(l,75))
        if l.std()<14:f=m
        # palette de 12 couleurs
        k=min(12,len(np.unique(rgb[m].astype(int),axis=0)));cv2.setRNGSeed(1);_,lab,cen=cv2.kmeans(rgb[m].astype(np.float32),k,None,(3,30,.5),3,cv2.KMEANS_PP_CENTERS)
        P=np.full((n,n),'.',dtype='<U1');P[m]=[format(int(x),'x') for x in lab.ravel()]
        r[str(n)]={'f':''.join('1' if v else '0' for v in f.ravel()),'c':''.join(P.ravel()),'p':[''.join(format(int(v)//17,'x') for v in c) for c in cen]}
    out.append(r)
print(json.dumps(out,ensure_ascii=False))
