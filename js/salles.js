/* ============================================================================
   CampusFlow - Page Salles
   Fichier : js/salles.js
   Rôle : afficher, ajouter, modifier, supprimer, rechercher, filtrer, paginer
          et exporter les salles de l'université.
   Données : les salles initiales sont dans data/salles.json (fetch).
             Les événements sont partagés avec la page Événements via la clé
             LocalStorage "evenements" (aucune deuxième liste d'événements).
             Les modifications de l'utilisateur sont enregistrées dans le LocalStorage.
   Technologies : JavaScript Vanilla + fetch + LocalStorage (aucune bibliothèque).
   ============================================================================ */

/* ============================================================================
   1. INITIALISATION
   ============================================================================ */

// La page démarre tout en bas du fichier avec l'appel de demarrer().
// Les variables globales sont déclarées dans la section 3.

/* ============================================================================
   2. SÉLECTION DES ÉLÉMENTS DOM
   ============================================================================ */

// Recherche et filtres
const champRecherche = document.getElementById("recherche");
const filtreBatiment = document.getElementById("filtre-batiment");
const filtreType = document.getElementById("filtre-type");
const boutonReinitialiser = document.getElementById("reinitialiser");

// Pagination
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");

// Boutons de la bannière
const boutonExport = document.getElementById("btn-export");
const boutonAjouter = document.getElementById("btn-ajouter");

// Tableau et formulaire (fenêtre modale)
const corpsTableau = document.getElementById("corps-tableau");
const formulaire = document.getElementById("form-salle");
const titreModal = document.querySelector(".modal-head h3");

/* ============================================================================
   3. DONNÉES DES SALLES
   ============================================================================ */

// Clés du LocalStorage, les mêmes que les autres pages de CampusFlow
const CLE_SALLES = "salles";
const CLE_EVENEMENTS = "evenements"; // clé partagée avec la page Événements

// Couleurs des badges : classes CSS déjà présentes dans le HTML
const couleursType = {
  Cours: "blue",
  Laboratoire: "purple",
  "Amphithéâtre": "green",
};

// Trois états possibles pour une salle :
// "Disponible" et "Occupée" sont calculés à partir des événements,
// "Maintenance" est déclaré dans le champ "disponible" de la salle.
const couleursStatut = {
  Disponible: "green",
  Occupée: "red",
  Maintenance: "yellow",
};

// Liste des champs du formulaire (leurs id dans le HTML)
const champsFormulaire = ["nom", "batiment", "capacite", "type", "equipements", "disponible"];

// Variables globales de la page
let salles = []; // toutes les salles
let evenements = []; // événements partagés (lecture seule, pour la disponibilité)
let pageActuelle = 1; // numéro de la page affichée
let idEnModification = null; // null = ajout ; sinon = id de la salle modifiée

/* ============================================================================
   4. CHARGEMENT LOCALSTORAGE
   ============================================================================ */

// Charge les salles : d'abord le LocalStorage, sinon le fichier data/salles.json.
// Si rien n'existe encore, les données du fichier sont copiées dans le LocalStorage.
async function chargerSalles() {
  const sauvegarde = localStorage.getItem(CLE_SALLES);

  if (sauvegarde) {
    return JSON.parse(sauvegarde); // texte JSON -> tableau JavaScript
  }

  try {
    const response = await fetch("../data/salles.json");

    if (!response.ok) {
      throw new Error("Erreur HTTP : " + response.status);
    }

    const sallesInitiales = await response.json(); // fichier JSON -> tableau JavaScript

    // Copie dans le LocalStorage : le fichier JSON n'est jamais modifié
    localStorage.setItem(CLE_SALLES, JSON.stringify(sallesInitiales));

    return sallesInitiales;
  } catch (error) {
    console.error("Chargement des salles impossible :", error.message);
    return [];
  }
}

// Charge les événements partagés de la page Événements (lecture seule).
// On lit la même clé "evenements" : pas de deuxième liste d'événements.
async function chargerEvenementsPartages() {
  const sauvegarde = localStorage.getItem(CLE_EVENEMENTS);

  if (sauvegarde) {
    return JSON.parse(sauvegarde);
  }

  try {
    const response = await fetch("../data/evenement.json");

    if (!response.ok) {
      throw new Error("Erreur HTTP : " + response.status);
    }

    const evenementsInitiaux = await response.json();
    localStorage.setItem(CLE_EVENEMENTS, JSON.stringify(evenementsInitiaux));
    return evenementsInitiaux;
  } catch (error) {
    console.error("Chargement des événements impossible :", error.message);
    return [];
  }
}

/* ============================================================================
   5. SAUVEGARDE LOCALSTORAGE
   ============================================================================ */

// Enregistre la liste des salles dans le LocalStorage
function sauvegarderSalles() {
  localStorage.setItem(CLE_SALLES, JSON.stringify(salles));
}

/* ============================================================================
   6. AFFICHAGE DES SALLES
   ============================================================================ */

// Transforme une date "2027-01-25" en "25/01/2027" pour l'affichage
function formaterDate(date) {
  const morceaux = date.split("-"); // ["2027", "01", "25"]
  return morceaux[2] + "/" + morceaux[1] + "/" + morceaux[0];
}

// Formate un nombre à la française : 1120 -> "1 120"
function formaterNombre(nombre) {
  return nombre.toLocaleString("fr-FR");
}

// Crée une cellule <td> avec son data-label (utilisé par le CSS sur mobile)
function creerCellule(label, texte) {
  const td = document.createElement("td");
  td.setAttribute("data-label", label);
  td.textContent = texte;
  return td;
}

// Crée un badge coloré : <span class="badge blue">Cours</span>
function creerBadge(texte, couleur) {
  const span = document.createElement("span");
  span.className = "badge " + couleur;
  span.textContent = texte;
  return span;
}

// Affiche une liste de salles dans le tableau HTML
function afficherSalles(liste) {
  corpsTableau.textContent = ""; // on vide le tableau avant de le remplir

  // Message si aucun résultat
  if (liste.length === 0) {
    corpsTableau.innerHTML = '<tr><td colspan="8">Aucune salle trouvée</td></tr>';
    return;
  }

  liste.forEach((salle) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", salle.id); // pour retrouver la ligne au clic

    // Cellule Type avec badge coloré
    const celluleType = creerCellule("Type", "");
    celluleType.append(creerBadge(salle.type, couleursType[salle.type]));

    // Statut réel de la salle : Maintenance, Occupée en ce moment, ou Disponible
    const statut = verifierDisponibilite(salle);
    const celluleDisponible = creerCellule("Disponible", "");
    celluleDisponible.append(creerBadge(statut, couleursStatut[statut]));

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
      creerCellule("ID", salle.id),
      creerCellule("Nom", salle.nom),
      creerCellule("Bâtiment", salle.batiment),
      creerCellule("Capacité", salle.capacite),
      celluleType,
      creerCellule("Équipements", salle.equipements),
      celluleDisponible,
      celluleActions,
    );

    corpsTableau.append(tr);
  });
}

// Affiche les détails complets d'une salle (bouton "Voir")
function voirSalle(id) {
  const salle = salles.find((s) => s.id === id);
  if (!salle) return;

  const statut = verifierDisponibilite(salle);
  const futurs = obtenirEvenementsFuturs(salle);

  const message =
    "ID : " + salle.id + "\n" +
    "Nom ou numéro : " + salle.nom + "\n" +
    "Bâtiment : " + salle.batiment + "\n" +
    "Capacité : " + salle.capacite + " places\n" +
    "Type : " + salle.type + "\n" +
    "Équipements : " + (salle.equipements || "—") + "\n" +
    "Disponibilité : " + statut + "\n" +
    "Événements à venir : " + futurs.length;

  alert(message);
}

/* ============================================================================
   7. GESTION DU FORMULAIRE (fenêtre modale)
   ============================================================================ */

// Remet le formulaire à zéro et repasse en mode "Ajouter"
function reinitialiserFormulaire() {
  formulaire.reset();
  idEnModification = null;
  titreModal.textContent = "Ajouter une salle";
}

// Génère un nouvel identifiant : S001, S002, ... (le plus grand numéro + 1)
function genererId() {
  let maximum = 0;

  salles.forEach((salle) => {
    const numero = Number(salle.id.slice(1)); // "S001" -> 1
    if (numero > maximum) {
      maximum = numero;
    }
  });

  return "S" + String(maximum + 1).padStart(3, "0");
}

// Lit les valeurs du formulaire et construit un objet salle
function lireFormulaire() {
  const salle = {
    id: idEnModification || genererId(),
  };

  champsFormulaire.forEach((champ) => {
    salle[champ] = document.getElementById(champ).value.trim();
  });

  salle.capacite = Number(salle.capacite); // le champ est du texte, on le convertit en nombre

  return salle;
}

// Prépare le formulaire pour modifier une salle (bouton Modifier)
function preparerModification(id) {
  const salle = salles.find((s) => s.id === id);
  if (!salle) return;

  idEnModification = id;
  titreModal.textContent = "Modifier une salle";

  // On remplit chaque champ avec la valeur de la salle
  champsFormulaire.forEach((champ) => {
    document.getElementById(champ).value = salle[champ];
  });
}

// Quand on clique sur "Enregistrer" (soumission du formulaire)
function enregistrerFormulaire(event) {
  event.preventDefault(); // empêche le rechargement de la page

  const salle = lireFormulaire();
  const erreur = verifierReglesMetier(salle);

  if (erreur !== "") {
    alert(erreur); // on affiche l'erreur et on ne sauvegarde pas
    return;
  }

  // Passage en maintenance d'une salle qui a déjà des événements programmés :
  // on prévient l'utilisateur (règle métier 3)
  if (salle.disponible === "Maintenance" && idEnModification) {
    const futurs = obtenirEvenementsFuturs(salle);

    if (futurs.length > 0) {
      const continuer = confirm(
        "Attention : " + futurs.length + " événement(s) sont déjà programmés dans cette salle. " +
        "En maintenance, elle ne sera plus proposée pour les nouveaux événements. Continuer ?",
      );
      if (!continuer) return;
    }
  }

  if (idEnModification) {
    modifierSalle(salle);
    alert("Salle modifiée avec succès.");
  } else {
    pageActuelle = 1; // la nouvelle salle est visible dès la page 1
    ajouterSalle(salle);
    alert("Salle ajoutée avec succès.");
  }

  reinitialiserFormulaire();
  window.location.hash = ""; // retire #modal de l'URL : la fenêtre modale se ferme
}

/* ============================================================================
   8. AJOUTER UNE SALLE
   ============================================================================ */

function ajouterSalle(salle) {
  salles.push(salle); // ajoute à la fin du tableau
  sauvegarderSalles(); // sauvegarde dans le LocalStorage
  filtrerSalles(); // réaffiche tableau, statistiques et pagination
}

/* ============================================================================
   9. MODIFIER UNE SALLE
   ============================================================================ */

function modifierSalle(salle) {
  const index = salles.findIndex((s) => s.id === salle.id);
  if (index === -1) return;

  salles[index] = salle; // remplace l'ancienne salle par la nouvelle
  sauvegarderSalles();
  filtrerSalles();
}

/* ============================================================================
   10. SUPPRIMER UNE SALLE
   ============================================================================ */

function supprimerSalle(id) {
  const salle = salles.find((s) => s.id === id);
  if (!salle) return;

  // Règle métier 5 : vérifier si des événements futurs utilisent cette salle
  const futurs = obtenirEvenementsFuturs(salle);

  let message = "Voulez-vous vraiment supprimer la salle « " + salle.nom + " » ?";

  if (futurs.length > 0) {
    const details = futurs
      .map((ev) => "« " + ev.titre + " » le " + formaterDate(ev.date))
      .join(", ");

    message =
      "Attention : la salle « " + salle.nom + " » est utilisée par " + futurs.length +
      " événement(s) à venir : " + details + ".\n\nVoulez-vous vraiment la supprimer ?";
  }

  if (!confirm(message)) return;

  const index = salles.findIndex((s) => s.id === id);
  salles.splice(index, 1); // supprime 1 élément à la position index

  sauvegarderSalles();
  filtrerSalles();
  alert("Salle supprimée.");
}

/* ============================================================================
   11. RECHERCHE ET FILTRES
   ============================================================================ */

// Recherche un texte dans l'identifiant, le nom, le bâtiment ou le type
function rechercherSalles(liste, texte) {
  return liste.filter((s) =>
    s.id.toLowerCase().includes(texte) ||
    s.nom.toLowerCase().includes(texte) ||
    s.batiment.toLowerCase().includes(texte) ||
    s.type.toLowerCase().includes(texte),
  );
}

// Applique la recherche et les filtres (bâtiment, type)
function filtrerSalles() {
  const texte = champRecherche.value.trim().toLowerCase();
  const batiment = filtreBatiment.value;
  const type = filtreType.value;

  // 1. Recherche par identifiant, nom, bâtiment ou type
  let resultat = rechercherSalles(salles, texte);

  // 2. Filtres : un filtre vide ("") ne filtre rien.
  //    Les conditions sont combinées avec && (plusieurs filtres en même temps).
  resultat = resultat.filter((s) =>
    (batiment === "" || s.batiment === batiment) &&
    (type === "" || s.type === type),
  );

  mettreAJourStatistiques();
  afficherPage(resultat);
}

// Bouton "Réinitialiser" : vide la recherche et les filtres
function reinitialiserFiltres() {
  champRecherche.value = "";
  filtreBatiment.value = "";
  filtreType.value = "";
  retourPage1();
}

// Revenir à la première page (quand un filtre change)
function retourPage1() {
  pageActuelle = 1;
  filtrerSalles();
}

/* ============================================================================
   12. DISPONIBILITÉ DES SALLES
   ============================================================================ */

// Date du jour au format "AAAA-MM-JJ" (le même format que les événements)
function dateDuJour() {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, "0");
  const jour = String(maintenant.getDate()).padStart(2, "0");
  return annee + "-" + mois + "-" + jour;
}

// Heure actuelle au format "HH:MM" (le même format que les événements)
function heureActuelle() {
  const maintenant = new Date();
  const heures = String(maintenant.getHours()).padStart(2, "0");
  const minutes = String(maintenant.getMinutes()).padStart(2, "0");
  return heures + ":" + minutes;
}

// Calcule le statut réel d'une salle :
// - "Maintenance" si la salle est déclarée en maintenance ;
// - "Occupée" si un événement a lieu maintenant dans cette salle (même date,
//   heure de début <= heure actuelle < heure de fin) ;
// - "Disponible" sinon. Un événement futur ne rend pas la salle occupée
//   aujourd'hui : on vérifie toujours la date et les horaires.
function verifierDisponibilite(salle) {
  if (salle.disponible === "Maintenance") {
    return "Maintenance";
  }

  const aujourdHui = dateDuJour();
  const maintenant = heureActuelle();

  const occupee = evenements.find((ev) =>
    ev.salle === salle.nom &&
    ev.date === aujourdHui &&
    ev.heureDebut <= maintenant &&
    maintenant < ev.heureFin,
  );

  if (occupee) {
    return "Occupée";
  }

  return "Disponible";
}

// Renvoie les événements à venir (ou en cours) qui utilisent cette salle :
// date après aujourd'hui, ou date aujourd'hui avec une heure de fin pas encore passée.
function obtenirEvenementsFuturs(salle) {
  const aujourdHui = dateDuJour();
  const maintenant = heureActuelle();

  return evenements.filter((ev) =>
    ev.salle === salle.nom &&
    (
      ev.date > aujourdHui ||
      (ev.date === aujourdHui && ev.heureFin > maintenant)
    ),
  );
}

/* ============================================================================
   13. VÉRIFICATION DES RÈGLES MÉTIER
   ============================================================================ */

// Rappel des règles métier :
// 1 et 4. Deux événements ne peuvent pas se chevaucher dans la même salle :
//          c'est vérifié dans js/evenements.js, fonction validerEvenement()
//          (même salle, même date, horaires qui se chevauchent).
// 2. Capacité de la salle >= capacité demandée par l'événement : verifierCapacite().
// 3. Salle en maintenance non sélectionnable : remplirSelectSalles() dans
//    evenements.js désactive l'option, et verifierDisponibilite() affiche "Maintenance".
// 5. Suppression d'une salle utilisée par un événement futur : supprimerSalle().
// 6. Validation avant chaque ajout/modification : verifierReglesMetier().

// Vérifie la capacité : nombre positif, et assez grande pour les événements
// déjà programmés dans la salle (règle métier 2).
function verifierCapacite(salle) {
  if (isNaN(salle.capacite) || salle.capacite <= 0) {
    return "La capacité doit être un nombre supérieur à 0.";
  }

  const futurs = obtenirEvenementsFuturs(salle);
  const evenementTropGrand = futurs.find((ev) => ev.capacite > salle.capacite);

  if (evenementTropGrand) {
    return (
      "La capacité (" + salle.capacite + ") est inférieure à la capacité demandée par " +
      "l'événement « " + evenementTropGrand.titre + " » (" + evenementTropGrand.capacite + ")."
    );
  }

  return ""; // capacité correcte
}

// Vérifie toutes les informations avant d'enregistrer.
// Renvoie "" si tout est correct, ou un message d'erreur sinon.
function verifierReglesMetier(salle) {
  // 1. Champs obligatoires
  if (salle.nom === "") {
    return "Le nom ou numéro de la salle est obligatoire.";
  }
  if (salle.batiment === "" || salle.type === "" || salle.disponible === "") {
    return "Le bâtiment, le type et la disponibilité sont obligatoires.";
  }

  // 2. Capacité suffisante (règle métier 2)
  const erreurCapacite = verifierCapacite(salle);
  if (erreurCapacite !== "") {
    return erreurCapacite;
  }

  // 3. Pas deux salles avec le même nom / numéro
  const doublon = salles.find((s) =>
    s.id !== salle.id && s.nom.toLowerCase() === salle.nom.toLowerCase(),
  );
  if (doublon) {
    return "Une salle nommée « " + salle.nom + " » existe déjà.";
  }

  // 4. Modification : impossible de renommer une salle utilisée par un événement futur
  const ancienne = salles.find((s) => s.id === salle.id);
  if (ancienne && ancienne.nom !== salle.nom) {
    const futurs = obtenirEvenementsFuturs(ancienne);
    if (futurs.length > 0) {
      return (
        "Impossible de renommer cette salle : " + futurs.length +
        " événement(s) à venir l'utilisent encore."
      );
    }
  }

  return ""; // aucune erreur
}

/* ============================================================================
   14. STATISTIQUES
   ============================================================================ */

// Recalcule et affiche les 4 cartes de statistiques présentes dans le HTML :
// Total, Disponibles, Maintenance, Places.
// (Le nombre de salles occupées est visible dans le tableau, il n'a pas
//  de carte dédiée dans le HTML.)
function mettreAJourStatistiques() {
  const total = salles.length;
  let disponibles = 0;
  let maintenance = 0;
  let places = 0;

  salles.forEach((salle) => {
    const statut = verifierDisponibilite(salle);

    if (statut === "Disponible") {
      disponibles = disponibles + 1;
    }
    if (statut === "Maintenance") {
      maintenance = maintenance + 1;
    }

    places = places + salle.capacite;
  });

  document.getElementById("stat-total").textContent = formaterNombre(total);
  document.getElementById("stat-disponibles").textContent = formaterNombre(disponibles);
  document.getElementById("stat-maintenance").textContent = formaterNombre(maintenance);
  document.getElementById("stat-places").textContent = formaterNombre(places);
}

/* ============================================================================
   15. PAGINATION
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

  afficherSalles(liste.slice(debut, fin)); // slice = extrait une partie du tableau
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
    filtrerSalles();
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
      filtrerSalles();
    });

    zonePages.append(bouton);
  }

  // Bouton suivant
  const suivant = document.createElement("button");
  suivant.textContent = "›";
  suivant.disabled = pageActuelle === totalPages;
  suivant.addEventListener("click", () => {
    pageActuelle = pageActuelle + 1;
    filtrerSalles();
  });
  zonePages.append(suivant);
}

/* ============================================================================
   16. EXPORT CSV
   ============================================================================ */

// Crée et télécharge un fichier CSV contenant toutes les salles
function exporterCSV() {
  const entetes = [
    "ID",
    "Nom / Numéro",
    "Bâtiment",
    "Capacité",
    "Type",
    "Équipements",
    "Disponible",
  ];

  // \uFEFF = BOM, il permet à Excel d'afficher correctement les accents
  let contenu = "\uFEFF" + entetes.join(";") + "\n";

  // Une ligne de texte par salle (statut calculé comme dans le tableau)
  salles.forEach((salle) => {
    const ligne = [
      salle.id,
      salle.nom,
      salle.batiment,
      salle.capacite,
      salle.type,
      salle.equipements,
      verifierDisponibilite(salle),
    ];
    contenu = contenu + ligne.join(";") + "\n";
  });

  // Création du fichier et téléchargement
  const blob = new Blob([contenu], { type: "text/csv;charset=utf-8;" });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(blob);
  lien.download = "salles.csv";
  lien.click();
}

/* ============================================================================
   17. INITIALISATION DES ÉVÉNEMENTS (écouteurs) ET DÉMARRAGE
   ============================================================================ */

// Un seul écouteur sur tout le tableau : il repère le bouton cliqué grâce à data-action
corpsTableau.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;

  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");

  if (action === "voir") {
    voirSalle(id);
  } else if (action === "modifier") {
    preparerModification(id);
  } else if (action === "supprimer") {
    supprimerSalle(id);
  }
});

// Recherche et filtres : on revient toujours à la page 1
champRecherche.addEventListener("input", retourPage1);
filtreBatiment.addEventListener("change", retourPage1);
filtreType.addEventListener("change", retourPage1);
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
  salles = await chargerSalles(); // LocalStorage ou fichier JSON initial
  evenements = await chargerEvenementsPartages(); // même liste que la page Événements
  filtrerSalles(); // premier affichage : tableau + statistiques + pagination
}

demarrer();
