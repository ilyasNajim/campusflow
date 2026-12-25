/* ============================================================================
   CampusFlow - Page Événements
   Fichier : js/evenements.js
   Rôle : afficher, ajouter, modifier, supprimer, rechercher, filtrer, paginer
          et exporter les événements de l'université.
   Données : les données initiales sont dans data/evenement.json (lues avec fetch).
             Les modifications de l'utilisateur sont enregistrées dans le LocalStorage.
   Technologies : JavaScript Vanilla + fetch + LocalStorage (aucune bibliothèque).
   ============================================================================ */

/* ============================================================================
   1. INITIALISATION ET SÉLECTION DES ÉLÉMENTS DOM
   ============================================================================ */

// Recherche et filtres
const champRecherche = document.getElementById("recherche");
const filtreCategorie = document.getElementById("filtre-categorie");
const filtreStatut = document.getElementById("filtre-statut");
const filtreClub = document.getElementById("filtre-club");
const boutonReinitialiser = document.getElementById("reinitialiser");

// Pagination
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");

// Boutons de la bannière
const boutonExport = document.getElementById("btn-export");
const boutonAjouter = document.getElementById("btn-ajouter");

// Tableau et formulaire (fenêtre modale)
const corpsTableau = document.getElementById("corps-tableau");
const formulaire = document.getElementById("form-evenement");
const titreModal = document.querySelector(".modal-head h3");

/* ============================================================================
   2. DONNÉES DES ÉVÉNEMENTS
   ============================================================================ */

// Clé utilisée pour stocker les événements dans le LocalStorage du navigateur
const CLE = "evenements";

// Clé du LocalStorage des salles : la même que celle utilisée par la page Salles
const CLE_SALLES = "salles";

// Liste des salles utilisée par cette page (options de la modale + validation).
// C'est une liste de secours si la page Salles n'a encore rien enregistré.
// Elle est remplacée par les salles partagées au démarrage (chargerSallesPartagees).
// disponible : false = salle en maintenance, elle ne peut pas être réservée.
let salles = [
  { nom: "Salle A1", capacite: 100, disponible: true },
  { nom: "Labo B2", capacite: 40, disponible: false },
  { nom: "Amphi C", capacite: 300, disponible: true },
  { nom: "Salle D1", capacite: 60, disponible: true },
];

// Couleurs des badges : ce sont les classes CSS déjà utilisées dans le HTML
const couleursCategorie = {
  Informatique: "blue",
  IA: "purple",
  Sport: "green",
};

const couleursStatut = {
  "À venir": "blue",
  "En cours": "yellow",
  "Terminé": "green",
};

// Liste des champs du formulaire : ce sont leurs id dans le HTML
const champsFormulaire = [
  "titre",
  "categorie",
  "club",
  "salle",
  "date",
  "heureDebut",
  "heureFin",
  "capacite",
  "image",
  "statut",
  "description",
];

// Variables globales de la page
let evenements = []; // la liste de tous les événements
let pageActuelle = 1; // le numéro de la page affichée
let idEnModification = null; // null = mode ajout ; sinon = id de l'événement à modifier

/* ============================================================================
   3. CHARGEMENT ET SAUVEGARDE (LocalStorage)
   ============================================================================ */

// Charge la liste des salles partagée avec la page Salles (clé "salles").
// Quand une salle passe en maintenance dans la page Salles, cette liste
// sert à désactiver son option dans la modale et à refuser les nouveaux événements.
// Si rien n'est encore enregistré, on essaie data/salles.json puis on garde
// la liste de secours de la section 2.
async function chargerSallesPartagees() {
  const sauvegarde = localStorage.getItem(CLE_SALLES);
  let liste = null;

  if (sauvegarde) {
    liste = JSON.parse(sauvegarde);
  } else {
    try {
      const response = await fetch("../data/salles.json");

      if (response.ok) {
        liste = await response.json();
        localStorage.setItem(CLE_SALLES, JSON.stringify(liste));
      }
    } catch (error) {
      console.error("Chargement des salles impossible :", error.message);
    }
  }

  // On garde uniquement les champs utiles à cette page :
  // nom, capacite et disponible (false = maintenance)
  if (liste && liste.length > 0) {
    salles = liste.map((s) => ({
      nom: s.nom,
      capacite: s.capacite,
      disponible: s.disponible !== "Maintenance",
    }));
  }
}

// Charge les événements :
// 1. Si des données existent déjà dans le LocalStorage, on les utilise.
// 2. Sinon, on lit les données initiales dans data/evenement.json avec fetch,
//    puis on les copie dans le LocalStorage.
// Le fichier JSON n'est jamais modifié : les ajouts, modifications et suppressions
// sont enregistrés uniquement dans le LocalStorage.
async function chargerEvenements() {
  const sauvegarde = localStorage.getItem(CLE);

  if (sauvegarde) {
    return JSON.parse(sauvegarde); // texte JSON -> tableau JavaScript
  }

  // Aucune sauvegarde : lecture du fichier JSON initial
  try {
    const response = await fetch("../data/evenement.json");

    if (!response.ok) {
      throw new Error("Erreur HTTP : " + response.status);
    }

    const evenementsInitiaux = await response.json(); // fichier JSON -> tableau JavaScript

    // Copie des données initiales dans le LocalStorage
    localStorage.setItem(CLE, JSON.stringify(evenementsInitiaux));

    return evenementsInitiaux;
  } catch (error) {
    console.error("Chargement impossible :", error.message);
    return [];
  }
}

// Enregistre la liste des événements dans le LocalStorage.
function sauvegarderDonnees() {
  localStorage.setItem(CLE, JSON.stringify(evenements)); // tableau -> texte JSON
}

/* ============================================================================
   4. AFFICHAGE DES ÉVÉNEMENTS
   ============================================================================ */

// Transforme une date "2027-01-25" en "25/01/2027" pour l'affichage
function formaterDate(date) {
  const morceaux = date.split("-"); // ["2027", "01", "25"]
  return morceaux[2] + "/" + morceaux[1] + "/" + morceaux[0];
}

// Transforme un nombre en texte au format français : 1225 -> "1 225"
function formaterNombre(nombre) {
  return nombre.toLocaleString("fr-FR");
}

// Crée une cellule <td> avec son data-label (utile pour l'affichage mobile)
function creerCellule(label, texte) {
  const td = document.createElement("td");
  td.setAttribute("data-label", label);
  td.textContent = texte;
  return td;
}

// Crée un badge coloré : <span class="badge blue">Informatique</span>
function creerBadge(texte, couleur) {
  const span = document.createElement("span");
  span.className = "badge " + couleur;
  span.textContent = texte;
  return span;
}

// Affiche une liste d'événements dans le tableau HTML
function afficherEvenements(liste) {
  corpsTableau.textContent = ""; // on vide le tableau avant de le remplir

  // Message si aucun résultat (recherche ou filtre sans résultat)
  if (liste.length === 0) {
    corpsTableau.innerHTML = '<tr><td colspan="11">Aucun événement trouvé</td></tr>';
    return;
  }

  liste.forEach((evenement) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", evenement.id); // pour retrouver la ligne au clic

    // Cellule Catégorie avec un badge coloré
    const celluleCategorie = creerCellule("Catégorie", "");
    celluleCategorie.append(creerBadge(evenement.categorie, couleursCategorie[evenement.categorie]));

    // Cellule Statut avec un badge coloré
    const celluleStatut = creerCellule("Statut", "");
    celluleStatut.append(creerBadge(evenement.statut, couleursStatut[evenement.statut]));

    // Cellule Actions : Voir, Modifier, Supprimer
    // data-action permet de savoir quel bouton a été cliqué
    const celluleActions = creerCellule("Actions", "");
    celluleActions.innerHTML = `
      <button class="action blue" aria-label="Voir" data-action="voir">
        <i class="fa-solid fa-eye"></i>
      </button>
      <a class="action yellow" href="#modal" aria-label="Modifier" data-action="modifier">
        <i class="fa-solid fa-pen"></i>
      </a>
      <button class="action red" aria-label="Supprimer" data-action="supprimer">
        <i class="fa-solid fa-trash"></i>
      </button>`;

    tr.append(
      creerCellule("ID", evenement.id),
      creerCellule("Titre", evenement.titre),
      celluleCategorie,
      creerCellule("Club", evenement.club),
      creerCellule("Salle", evenement.salle),
      creerCellule("Date", formaterDate(evenement.date)),
      creerCellule("Début", evenement.heureDebut),
      creerCellule("Capacité", evenement.capacite),
      creerCellule("Inscrits", evenement.inscrits),
      celluleStatut,
      celluleActions,
    );

    corpsTableau.append(tr);
  });
}

// Affiche les détails complets d'un événement (bouton "Voir")
function voirEvenement(id) {
  const evenement = evenements.find((ev) => ev.id === id);
  if (!evenement) return;

  const message =
    "ID : " + evenement.id + "\n" +
    "Titre : " + evenement.titre + "\n" +
    "Catégorie : " + evenement.categorie + "\n" +
    "Club : " + evenement.club + "\n" +
    "Salle : " + evenement.salle + "\n" +
    "Date : " + formaterDate(evenement.date) + "\n" +
    "Horaire : " + evenement.heureDebut + " à " + evenement.heureFin + "\n" +
    "Capacité : " + evenement.capacite + " (inscrits : " + evenement.inscrits + ")\n" +
    "Statut : " + evenement.statut + "\n" +
    "Description : " + (evenement.description || "—");

  alert(message);
}

/* ============================================================================
   5. GESTION DU FORMULAIRE (fenêtre modale)
   ============================================================================ */

// Remplit la liste déroulante "Salle" avec les salles de l'université.
// Les salles en maintenance sont affichées mais désactivées (non sélectionnables).
function remplirSelectSalles() {
  const selectSalle = document.getElementById("salle");

  salles.forEach((salle) => {
    const option = document.createElement("option");
    option.value = salle.nom;
    option.textContent = salle.nom;

    if (!salle.disponible) {
      option.textContent = salle.nom + " (maintenance)";
      option.disabled = true;
    }

    selectSalle.append(option);
  });
}

// Remet le formulaire à zéro et repasse en mode "Ajouter"
function reinitialiserFormulaire() {
  formulaire.reset();
  idEnModification = null;
  titreModal.textContent = "Ajouter un événement";
}

// Génère un nouvel identifiant : EV001, EV002, ... (le plus grand numéro + 1)
function genererId() {
  let maximum = 0;

  evenements.forEach((ev) => {
    const numero = Number(ev.id.slice(2)); // "EV001" -> 1
    if (numero > maximum) {
      maximum = numero;
    }
  });

  return "EV" + String(maximum + 1).padStart(3, "0");
}

// Lit les valeurs du formulaire et construit un objet événement
function lireFormulaire() {
  const evenement = {
    id: idEnModification || genererId(),
    titre: document.getElementById("titre").value.trim(),
    categorie: document.getElementById("categorie").value,
    club: document.getElementById("club").value,
    salle: document.getElementById("salle").value,
    date: document.getElementById("date").value,
    heureDebut: document.getElementById("heureDebut").value,
    heureFin: document.getElementById("heureFin").value,
    capacite: Number(document.getElementById("capacite").value),
    inscrits: 0,
    image: document.getElementById("image").value.trim(),
    statut: document.getElementById("statut").value,
    description: document.getElementById("description").value.trim(),
  };

  // En modification, on garde le nombre d'inscrits déjà enregistré
  if (idEnModification) {
    const ancien = evenements.find((ev) => ev.id === idEnModification);
    if (ancien) {
      evenement.inscrits = ancien.inscrits;
    }
  }

  return evenement;
}

// Vérifie toutes les règles métier avant d'enregistrer.
// Renvoie "" si tout est correct, ou un message d'erreur sinon.
function validerEvenement(ev) {
  // 1. Champs obligatoires
  if (ev.titre === "") {
    return "Le titre est obligatoire.";
  }
  if (ev.salle === "" || ev.date === "" || ev.heureDebut === "" || ev.heureFin === "") {
    return "La salle, la date et les heures sont obligatoires.";
  }

  // 2. La capacité doit être un nombre positif
  if (isNaN(ev.capacite) || ev.capacite <= 0) {
    return "La capacité doit être un nombre supérieur à 0.";
  }

  // 3. L'heure de fin doit être après l'heure de début
  // (les heures sont au format "HH:MM", on peut donc les comparer comme du texte)
  if (ev.heureFin <= ev.heureDebut) {
    return "L'heure de fin doit être après l'heure de début.";
  }

  // 4. La salle doit exister et ne pas être en maintenance (règle métier 3)
  const salle = salles.find((s) => s.nom === ev.salle);
  if (!salle) {
    return "La salle choisie n'existe pas.";
  }
  if (!salle.disponible) {
    return "La salle " + salle.nom + " est en maintenance : elle ne peut pas être réservée.";
  }

  // 5. La capacité de la salle doit être suffisante (règle métier 2)
  if (ev.capacite > salle.capacite) {
    return (
      "La capacité de l'événement (" + ev.capacite + ") dépasse la capacité de la salle " +
      salle.nom + " (" + salle.capacite + ")."
    );
  }

  // 6. Le nombre d'inscrits ne doit pas dépasser la capacité (règle métier 4)
  if (ev.inscrits > ev.capacite) {
    return (
      "Le nombre d'inscrits (" + ev.inscrits + ") dépasse la capacité maximale (" + ev.capacite + ")."
    );
  }

  // 7. Pas deux événements dans la même salle en même temps (règle métier 1)
  // Deux horaires se chevauchent si : début < autre fin ET fin > autre début
  const conflit = evenements.find((autre) =>
    autre.id !== ev.id &&
    autre.salle === ev.salle &&
    autre.date === ev.date &&
    ev.heureDebut < autre.heureFin &&
    ev.heureFin > autre.heureDebut
  );

  if (conflit) {
    return (
      "La salle " + ev.salle + " est déjà occupée le " + formaterDate(ev.date) +
      " de " + conflit.heureDebut + " à " + conflit.heureFin + " (" + conflit.titre + ")."
    );
  }

  return ""; // aucune erreur
}

// Quand on clique sur "Enregistrer" (soumission du formulaire)
function enregistrerFormulaire(event) {
  event.preventDefault(); // empêche le rechargement de la page

  const evenement = lireFormulaire();
  const erreur = validerEvenement(evenement);

  if (erreur !== "") {
    alert(erreur); // on affiche l'erreur et on ne sauvegarde pas
    return;
  }

  if (idEnModification) {
    modifierEvenement(evenement);
    alert("Événement modifié avec succès.");
  } else {
    pageActuelle = 1; // le nouvel événement est visible dès la page 1
    ajouterEvenement(evenement);
    alert("Événement ajouté avec succès.");
  }

  reinitialiserFormulaire();
  window.location.hash = ""; // retire #modal de l'URL : la fenêtre modale se ferme
}

// Prépare le formulaire pour modifier un événement (bouton Modifier)
function preparerModification(id) {
  const evenement = evenements.find((ev) => ev.id === id);
  if (!evenement) return;

  idEnModification = id;
  titreModal.textContent = "Modifier un événement";

  // On remplit chaque champ avec la valeur de l'événement
  champsFormulaire.forEach((champ) => {
    document.getElementById(champ).value = evenement[champ];
  });
}

/* ============================================================================
   6. AJOUTER UN ÉVÉNEMENT
   ============================================================================ */

function ajouterEvenement(evenement) {
  evenements.push(evenement); // ajoute à la fin du tableau
  sauvegarderDonnees(); // sauvegarde dans le LocalStorage
  filtrerEvenements(); // réaffiche tableau, statistiques et pagination
}

/* ============================================================================
   7. MODIFIER UN ÉVÉNEMENT
   ============================================================================ */

function modifierEvenement(evenement) {
  const index = evenements.findIndex((ev) => ev.id === evenement.id);
  if (index === -1) return;

  evenements[index] = evenement; // remplace l'ancien événement par le nouveau
  sauvegarderDonnees();
  filtrerEvenements();
}

/* ============================================================================
   8. SUPPRIMER UN ÉVÉNEMENT
   ============================================================================ */

function supprimerEvenement(id) {
  const evenement = evenements.find((ev) => ev.id === id);
  if (!evenement) return;

  const confirmation = confirm(
    "Voulez-vous vraiment supprimer l'événement « " + evenement.titre + " » ?",
  );
  if (!confirmation) return;

  const index = evenements.findIndex((ev) => ev.id === id);
  evenements.splice(index, 1); // supprime 1 élément à la position index
  sauvegarderDonnees();
  filtrerEvenements();
  alert("Événement supprimé.");
}

/* ============================================================================
   9. RECHERCHE ET FILTRES
   ============================================================================ */

// Recherche un texte dans le titre ou l'identifiant des événements
function rechercherEvenements(liste, texte) {
  return liste.filter((ev) =>
    ev.titre.toLowerCase().includes(texte) || ev.id.toLowerCase().includes(texte),
  );
}

// Applique la recherche et les 3 filtres (catégorie, statut, club)
function filtrerEvenements() {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  const statut = filtreStatut.value;
  const club = filtreClub.value;

  // 1. Recherche par titre ou identifiant
  let resultat = rechercherEvenements(evenements, texte);

  // 2. Filtres : un filtre vide ("") ne filtre rien.
  //    Les conditions sont combinées avec && : tous les filtres doivent être respectés.
  resultat = resultat.filter((ev) =>
    (categorie === "" || ev.categorie === categorie) &&
    (statut === "" || ev.statut === statut) &&
    (club === "" || ev.club === club),
  );

  mettreAJourStatistiques();
  afficherPage(resultat);
}

// Bouton "Réinitialiser" : vide la recherche et les filtres
function reinitialiserFiltres() {
  champRecherche.value = "";
  filtreCategorie.value = "";
  filtreStatut.value = "";
  filtreClub.value = "";
  retourPage1();
}

// Revenir à la première page (quand un filtre change)
function retourPage1() {
  pageActuelle = 1;
  filtrerEvenements();
}

/* ============================================================================
   10. STATISTIQUES
   ============================================================================ */

// Recalcule et affiche les 4 cartes de statistiques
function mettreAJourStatistiques() {
  const total = evenements.length;
  let aVenir = 0;
  let termines = 0;
  let inscrits = 0;

  evenements.forEach((ev) => {
    if (ev.statut === "À venir") {
      aVenir = aVenir + 1;
    }
    if (ev.statut === "Terminé") {
      termines = termines + 1;
    }
    inscrits = inscrits + ev.inscrits;
  });

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-avenir").textContent = aVenir;
  document.getElementById("stat-termines").textContent = termines;
  document.getElementById("stat-inscrits").textContent = formaterNombre(inscrits);
}

/* ============================================================================
   11. PAGINATION
   ============================================================================ */

// Affiche la page demandée (découpe la liste selon "Lignes par page")
function afficherPage(liste) {
  const parPage = Number(choixParPage.value); // 10, 25 ou 50
  let totalPages = Math.ceil(liste.length / parPage);
  if (totalPages === 0) {
    totalPages = 1; // il y a toujours au moins la page 1
  }

  // Après une suppression, la page actuelle peut ne plus exister
  if (pageActuelle > totalPages) {
    pageActuelle = totalPages;
  }

  const debut = (pageActuelle - 1) * parPage;
  const fin = debut + parPage;

  afficherEvenements(liste.slice(debut, fin)); // slice = extrait une partie du tableau
  afficherPagination(totalPages);
}

// Crée les boutons ‹, les numéros de pages et ›
function afficherPagination(totalPages) {
  zonePages.textContent = "";

  // Bouton précédent
  const precedent = document.createElement("button");
  precedent.textContent = "‹";
  precedent.disabled = pageActuelle === 1;
  precedent.addEventListener("click", () => {
    pageActuelle = pageActuelle - 1;
    filtrerEvenements();
  });
  zonePages.append(precedent);

  // Numéros de pages
  for (let i = 1; i <= totalPages; i++) {
    const bouton = document.createElement("button");
    bouton.textContent = i;

    if (i === pageActuelle) {
      bouton.classList.add("active");
    }

    bouton.addEventListener("click", () => {
      pageActuelle = i;
      filtrerEvenements();
    });

    zonePages.append(bouton);
  }

  // Bouton suivant
  const suivant = document.createElement("button");
  suivant.textContent = "›";
  suivant.disabled = pageActuelle === totalPages;
  suivant.addEventListener("click", () => {
    pageActuelle = pageActuelle + 1;
    filtrerEvenements();
  });
  zonePages.append(suivant);
}

/* ============================================================================
   12. EXPORT CSV
   ============================================================================ */

// Crée et télécharge un fichier CSV contenant tous les événements
function exporterCSV() {
  // En-têtes des colonnes
  const entetes = [
    "ID",
    "Titre",
    "Catégorie",
    "Club",
    "Salle",
    "Date",
    "Début",
    "Fin",
    "Capacité",
    "Inscrits",
    "Statut",
  ];

  // \uFEFF = BOM, il permet à Excel d'afficher correctement les accents
  let contenu = "\uFEFF" + entetes.join(";") + "\n";

  // Une ligne de texte par événement
  evenements.forEach((ev) => {
    const ligne = [
      ev.id,
      ev.titre,
      ev.categorie,
      ev.club,
      ev.salle,
      formaterDate(ev.date),
      ev.heureDebut,
      ev.heureFin,
      ev.capacite,
      ev.inscrits,
      ev.statut,
    ];
    contenu = contenu + ligne.join(";") + "\n";
  });

  // Création du fichier et téléchargement
  const blob = new Blob([contenu], { type: "text/csv;charset=utf-8;" });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(blob);
  lien.download = "evenements.csv";
  lien.click();
}

/* ============================================================================
   13. ÉVÉNEMENTS (écouteurs) ET INITIALISATION DE LA PAGE
   ============================================================================ */

// Un seul écouteur sur tout le tableau : il repère le bouton cliqué grâce à data-action
corpsTableau.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;

  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");

  if (action === "voir") {
    voirEvenement(id);
  } else if (action === "modifier") {
    preparerModification(id);
  } else if (action === "supprimer") {
    supprimerEvenement(id);
  }
});

// Recherche et filtres : on revient toujours à la page 1
champRecherche.addEventListener("input", retourPage1);
filtreCategorie.addEventListener("change", retourPage1);
filtreStatut.addEventListener("change", retourPage1);
filtreClub.addEventListener("change", retourPage1);
boutonReinitialiser.addEventListener("click", reinitialiserFiltres);

// Pagination : changer le nombre de lignes par page
choixParPage.addEventListener("change", retourPage1);

// Export CSV
boutonExport.addEventListener("click", exporterCSV);

// Ouvrir la fenêtre modale pour ajouter (le lien href="#modal" ouvre déjà le modal)
boutonAjouter.addEventListener("click", reinitialiserFormulaire);

// Enregistrer le formulaire (ajout ou modification)
formulaire.addEventListener("submit", enregistrerFormulaire);

// Démarrage : appelé une seule fois quand la page se charge
async function demarrer() {
  evenements = await chargerEvenements(); // LocalStorage ou fichier JSON initial
  await chargerSallesPartagees(); // salles partagées de la page Salles
  remplirSelectSalles(); // crée les options de la liste "Salle"
  filtrerEvenements(); // premier affichage : tableau + statistiques + pagination
}

demarrer();
