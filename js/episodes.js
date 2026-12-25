/* Le choix du chapitre précédent détermine le premier indice du suivant.
   Le dénouement et le souvenir final reprennent deux décisions distinctes. */
const episodes = [
  {
    title: "L’appel de 22 h 03",
    lines: [
      "Tu reconnais le claquement du portillon, la playlist du lundi et ce vélo qui grince au fond. Aujourd’hui, un téléphone sonne dans le casier 07. Tu regardes ton écran. C’est ton numéro qui appelle.",
      "« Ne raccroche pas. Je sais, c’est bizarre de t’entendre parler. Dans trois secondes, la lumière va sauter. »",
      "Trois. Deux. Un. Le noir. Quand les néons se rallument, deux appels attendent sur ton écran. Le premier date d’hier. Le deuxième, de demain."
    ],
    question: "Quel appel faut-il prendre ?",
    options: ["Celui d’hier", "Celui de demain"]
  },
  {
    title:"Sept fois lundi",
    paths:["Dans le message d’hier, tu ris. « Si je te dis que c’est lundi pour la septième fois, tu me crois ? »","Demain, une foule applaudit. Au micro, une voix annonce un record à ton nom. Sept lundis de suite, sans un seul mardi."],
    lines:[
      "Le réceptionniste te tend une gourde oubliée. Il y a sept fois ton prénom dessus, gravé au même endroit. Et sous le fond, une date. Celle de ta première séance.",
      "Une note apparaît sur ton écran. « On a déjà essayé de sortir par la porte. Cette fois, il faut changer quelque chose dans nos souvenirs. »"
    ],
    question:"Que faire du premier lundi ?",
    options:["Effacer le souvenir","Prévenir ton ancien toi"]
  },
  {
    title:"La demande",
    paths:["Le premier lundi disparaît de ta mémoire. Un ticket tombe de ta poche. Tu ne reconnais plus ta propre écriture.","Tu laisses un message à la personne que tu étais. Sa réponse arrive aussitôt. « Regarde le ticket dans ta poche. »"],
    lines:[
      "Le ticket porte le tampon de la salle. Tu lis la ligne sous ta signature. « Je demande à revivre cette journée jusqu’à ce que je trouve le courage de passer la porte. »",
      "Tu es pourtant déjà à l’intérieur. Au verso, deux pièces jointes. Une note vocale de quatre secondes et la photo floue de quelqu’un qui attend dehors."
    ],
    question:"Quelle piste suivre ?",
    options:["Écouter la note vocale","Identifier la silhouette"]
  },
  {
    title:"De l’autre côté",
    paths:["« Attends-moi, je viens avec toi. » Cette voix, tu la reconnaîtrais entre mille. C’est celle de ton binôme de l’époque.","Sur la photo, un détail te saute aux yeux. Le bracelet tressé que tu avais offert à ton binôme de l’époque."],
    lines:[
      "Cette personne qui t’accompagnait à chaque séance a disparu le premier lundi. À travers la baie vitrée, tu distingues sa silhouette. Elle tient une pancarte contre la vitre.",
      "« Tu m’as promis qu’on rentrerait ensemble. Regarde le tableau des records. » Derrière toi, le réceptionniste murmure que la vitre ne donne plus sur la rue depuis longtemps."
    ],
    question:"Peut-on faire confiance au binôme ?",
    options:["Suivre son conseil","Vérifier sa version"]
  },
  {
    title:"Le faux record",
    paths:["Le tableau indique sept tentatives. À côté de ton prénom, tu reconnais les initiales de ton binôme.","Tu remontes les images de l’entrée. À chaque passage en solo, le compteur du tableau gagne une unité. Ton binôme attend toujours dehors."],
    lines:[
      "Ce tableau ne mesure ni les kilos soulevés ni les kilomètres parcourus. Il compte les fois où tu as laissé quelqu’un derrière toi.",
      "À chaque échec, un prénom pâlit sous le tien. Encore une tentative et il deviendra illisible. Le réceptionniste te tend la télécommande. Deux boutons. Ta main tremble."
    ],
    question:"Que faire du compteur ?",
    options:["Garder les sept essais","Remettre le compteur à zéro"]
  },
  {
    title:"Encre invisible",
    paths:["Le sept reste allumé. Le nom de ton binôme clignote, et le tien commence à s’effacer aussi.","Le zéro s’affiche. Mauvaise nouvelle. En effaçant les tentatives, tu as aussi effacé les noms."],
    lines:[
      "Un rayon de lumière traverse la salle. Sous la peinture du casier apparaissent deux signatures superposées. Elles brillent quelques secondes avant de se dissoudre.",
      "Le téléphone t’offre d’en conserver une dans sa mémoire. Une seule. La signature sauvée désignera la personne qui pourra passer le dernier appel."
    ],
    question:"Qui gardera la parole ?",
    options:["Toi","Ton binôme"]
  },
  {
    title:"La dernière tonalité",
    paths:["Ton prénom se rallume. On te confie le dernier appel. Ton binôme, derrière la vitre, te fait signe de regarder l’heure.","Le prénom de ton binôme apparaît. Sa voix revient dans tes écouteurs. « J’ai droit à un dernier appel. Dis-moi quand. »"],
    lines:[
      "22 h 02. La trotteuse tourne à l’envers. Tu comprends enfin. Ce soir-là, tu n’avais pas peur d’entrer dans la salle. Tu avais peur de retourner chercher la personne qui n’osait pas entrer.",
      "Une minute pour choisir. Appeler dimanche, avant la promesse, ou mardi, de l’autre côté de cette journée."
    ],
    question:"À quel jour adresser l’appel ?",
    options:["Dimanche, avant la boucle","Mardi, après la boucle"]
  },
  {
    title:"Le huitième passage",
    paths:["Dimanche, une sonnerie interrompt le silence. Le message est bref. « Demain, attends devant la porte. Même si tu as peur. » Le lendemain, vous arrivez ensemble. La boucle n’a jamais commencé.","Deux voix rient au bout du fil. « Vous êtes sortis. Maintenant, faites demi-tour. » Tu reviens vers la vitre, tu tends la main. Cette fois, elle s’ouvre."],
    lines:[
      "Le portillon émet deux bips, à une seconde d’intervalle. Dans le miroir du vestiaire, vous êtes enfin deux. Ton téléphone affiche mardi, 22 h 04.",
      "Le casier 07 est vide. Sur la porte, deux signatures et ces mots gravés à la hâte. « Merci d’avoir fait le chemin du retour. »"
    ]
  }
];
