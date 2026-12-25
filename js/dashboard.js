// cle : nom dans LocalStorage ; fichier : nom du JSON (identique par défaut)
async function charger(cle, fichier = cle) {
  const sauvegarde = localStorage.getItem(cle);
  if (sauvegarde) return JSON.parse(sauvegarde);

  try {
    const response = await fetch(`../data/${fichier}.json`);
    if (!response.ok) throw new Error("Erreur HTTP : " + response.status);

    const donnees = await response.json();
    localStorage.setItem(cle, JSON.stringify(donnees));
    return donnees;
  } catch (error) {
    console.error(`Chargement de ${cle} impossible :`, error.message);
    return [];
  }
}

function graphiqueCategories(evenements) {
  // compter : { Informatique: 6, IA: 4, ... }
  const total = evenements.reduce((acc, e) => {
    acc[e.categorie] = (acc[e.categorie] || 0) + 1;
    return acc;
  }, {});

  new Chart(document.getElementById("chart-categories"), {
    type: "pie",
    data: {
      labels: Object.keys(total),
      datasets: [
        {
          data: Object.values(total),
          backgroundColor: ["#2f80ed", "#9b6de3", "#27ae7a", "#f5b63f"],
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "right",
          labels: { color: "#8a97b5" },
        },
      },
    },
  });
}

function graphiqueParticipation(evenements) {
  // copie, tri du plus grand au plus petit, puis les 6 premiers
  const top = [...evenements].sort((a, b) => b.inscrits - a.inscrits).slice(0, 6);

  new Chart(document.getElementById("chart-participation"), {
    type: "bar",
    data: {
      labels: top.map((e) => e.titre),
      datasets: [
        {
          data: top.map((e) => e.inscrits),
          backgroundColor: ["#2f80ed", "#27ae7a", "#9b6de3", "#f5b63f", "#ec6b6b", "#14b8c4"],
          borderRadius: 8,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: { ticks: { color: "#8a97b5" } },
        y: { ticks: { color: "#8a97b5", precision: 0 } },
      },
    },
  });
}

function graphiqueCapacite(evenements) {
  const couleurTexte = "#8a97b5";

  new Chart(document.getElementById("chart-capacite"), {
    type: "scatter",
    data: {
      datasets: [
        {
          // un événement devient un point
          data: evenements.map((e) => ({
            x: e.capacite,
            y: e.inscrits,
            titre: e.titre,
          })),
          backgroundColor: "#9b6de3",
          pointRadius: 6,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => `${c.raw.titre} : ${c.raw.y} inscrits / ${c.raw.x} places`,
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: "Capacité", color: couleurTexte },
          ticks: { color: couleurTexte },
        },
        y: {
          title: { display: true, text: "Inscrits", color: couleurTexte },
          ticks: { color: couleurTexte, precision: 0 },
        },
      },
    },
  });
}

function graphiqueStatuts(inscriptions) {
  const statuts = ["Confirmée", "En attente", "Annulée"];

  // combien d'inscriptions pour chaque statut
  const nombres = statuts.map((s) => inscriptions.filter((i) => i.statut === s).length);

  const pourcentage = inscriptions.length
    ? Math.round((nombres[0] / inscriptions.length) * 100)
    : 0;

  // écrit le pourcentage au centre du donut
  const texteCentre = {
    id: "texteCentre",
    afterDraw(chart) {
      const { x, y } = chart.getDatasetMeta(0).data[0];
      const ctx = chart.ctx;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 22px Inter";
      ctx.fillStyle = "#8a97b5";
      ctx.fillText(pourcentage + "%", x, y);
    },
  };

  new Chart(document.getElementById("chart-statuts"), {
    type: "doughnut",
    data: {
      labels: ["Confirmées", "En attente", "Annulées"],
      datasets: [
        {
          data: nombres,
          backgroundColor: ["#27ae7a", "#f5b63f", "#ec6b6b"],
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: {
          position: "right",
          labels: { color: "#8a97b5" },
        },
      },
    },
    plugins: [texteCentre],
  });
}

function graphiqueEvolution(inscriptions) {
  const labels = [];
  const nombres = [];
  const aujourdhui = new Date();

  for (let i = 5; i >= 0; i--) {
    // le 1er jour du mois, i mois en arrière
    const date = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - i, 1);

    const mois = String(date.getMonth() + 1).padStart(2, "0");
    // les mois commencent à 0

    const cle = `${date.getFullYear()}-${mois}`;
    // exemple : "2026-12"

    labels.push(date.toLocaleDateString("fr-FR", { month: "short" }));

    nombres.push(inscriptions.filter((x) => x.dateInscription.startsWith(cle)).length);
  }

  new Chart(document.getElementById("chart-evolution"), {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          data: nombres,
          borderColor: "#2f80ed",
          backgroundColor: "rgba(47, 128, 237, 0.18)",
          fill: true,
          tension: 0.35,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#8a97b5" } },
        y: {
          beginAtZero: true,
          ticks: { color: "#8a97b5", precision: 0 },
        },
      },
    },
  });
}

function afficherActivites(students, evenements, inscriptions, salles) {
  const dernier = (liste) => liste[liste.length - 1];

  const etudiant = dernier(students);
  const evenement = dernier(evenements);
  const inscription = dernier(inscriptions);
  const salle = dernier(salles);

  const details = [
    etudiant ? `${etudiant.prenom} ${etudiant.nom}` : "Aucun",
    evenement ? evenement.titre : "Aucun",
    inscription ? `${inscription.etudiant} : ${inscription.evenement}` : "Aucune",
    salle ? salle.nom : "Aucune",
  ];

  const lignes = document.querySelectorAll(".activity .item small");

  details.forEach((texte, i) => {
    lignes[i].textContent = texte;
  });
}

// ==========================================
// FILTRES : PÉRIODE, CATÉGORIE ET CLUB
// ==========================================

let tousEvenements = [];
let toutesInscriptions = [];
let periode = ""; // vide = toutes les dates

const boutonsPeriode = document.querySelectorAll(".periods button");
const choixCategorie = document.querySelector('[aria-label="Catégorie"]');
const choixClub = document.querySelector('[aria-label="Club"]');

function dansPeriode(texte) {
  if (periode === "") return true;

  const date = new Date(texte + "T00:00:00");
  const auj = new Date();
  const memeAnnee = date.getFullYear() === auj.getFullYear();

  switch (periode) {
    case "Jour":
      return date.toDateString() === auj.toDateString();

    case "Semaine": {
      const lundi = new Date(
        auj.getFullYear(),
        auj.getMonth(),
        auj.getDate() - ((auj.getDay() + 6) % 7),
      );

      const fin = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 7);

      return date >= lundi && date < fin;
    }

    case "Mois":
      return memeAnnee && date.getMonth() === auj.getMonth();

    default:
      return memeAnnee;
  }
}

function actualiser() {
  const choisis = tousEvenements.filter(
    (e) =>
      (choixCategorie.value === "" || e.categorie === choixCategorie.value) &&
      (choixClub.value === "" || e.club === choixClub.value),
  );

  const ids = choisis.map((e) => e.id);

  const liees = toutesInscriptions.filter((i) => ids.includes(i.evenementId));

  const evenements = choisis.filter((e) => dansPeriode(e.date));

  const inscriptions = liees.filter((i) => dansPeriode(i.dateInscription));

  const cartes = document.querySelectorAll(".kpi strong");

  cartes[2].textContent = evenements.length;
  cartes[3].textContent = inscriptions.length;
  cartes[5].textContent = evenements.filter((e) => e.statut === "À venir").length;

  // détruire les anciens graphiques avant de les redessiner
  [
    "chart-categories",
    "chart-participation",
    "chart-capacite",
    "chart-statuts",
    "chart-evolution",
  ].forEach((id) => Chart.getChart(id)?.destroy());

  graphiqueCategories(evenements);
  graphiqueParticipation(evenements);
  graphiqueCapacite(evenements);
  graphiqueStatuts(inscriptions);
  graphiqueEvolution(liees); // la courbe garde toujours 6 mois
}

// remplit une liste déroulante à partir des données (sans doublons)
function remplirListe(liste, valeurs) {
  liste.options[0].value = "";

  while (liste.options.length > 1) {
    liste.remove(1);
  }

  valeurs.forEach((valeur, i) => {
    if (valeurs.indexOf(valeur) !== i) return;

    const option = document.createElement("option");
    option.textContent = valeur;
    liste.append(option);
  });
}

// gestion des boutons de période
boutonsPeriode.forEach((bouton) => {
  bouton.addEventListener("click", () => {
    // un 2e clic annule la période
    periode = periode === bouton.textContent ? "" : bouton.textContent;

    boutonsPeriode.forEach((b) => {
      b.classList.toggle("active", b.textContent === periode);
    });

    actualiser();
  });
});

// gestion des listes déroulantes
choixCategorie.addEventListener("change", actualiser);
choixClub.addEventListener("change", actualiser);

// ==========================================
// DÉMARRAGE DU DASHBOARD
// ==========================================

async function demarrer() {
  const students = await charger("students");
  const clubs = await charger("clubs");
  const evenements = await charger("evenements", "evenement");
  const inscriptions = await charger("inscriptions");
  const salles = await charger("salles");

  // inscrits = les inscriptions de cet événement, sans les annulées
  evenements.forEach((e) => {
    e.inscrits = inscriptions.filter(
      (i) => i.evenementId === e.id && i.statut !== "Annulée",
    ).length;
  });

  // la page Événements lit la même clé : elle aura les mêmes chiffres
  if (evenements.length > 0) {
    localStorage.setItem("evenements", JSON.stringify(evenements));
  }

  const cartes = document.querySelectorAll(".kpi strong");

  cartes[0].textContent = students.length;
  cartes[1].textContent = clubs.filter((c) => c.statut === "Actif").length;
  cartes[4].textContent = salles.filter((s) => s.disponible === "Disponible").length;

  // afficher les 4 dernières activités
  afficherActivites(students, evenements, inscriptions, salles);

  // sauvegarder les données pour les filtres
  tousEvenements = evenements;
  toutesInscriptions = inscriptions;

  // remplir les listes déroulantes
  remplirListe(
    choixCategorie,
    evenements.map((e) => e.categorie),
  );

  remplirListe(
    choixClub,
    evenements.map((e) => e.club),
  );

  // actualiser les KPI et les graphiques
  actualiser();
}

demarrer();
