/* ============================================================================
   CampusFlow - Page Inscriptions
   Fichier : js/inscriptions.js
   Rôle : afficher, ajouter, modifier, supprimer, rechercher, filtrer, paginer
          et exporter les inscriptions aux événements.
   Données : les inscriptions initiales sont dans data/inscriptions.json (fetch).
             Les étudiants viennent de data/students.json (clé LocalStorage "students").
             Les événements viennent de data/evenement.json (clé LocalStorage "evenements").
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
const filtreEvenement = document.getElementById("filtre-evenement");
const filtreStatut = document.getElementById("filtre-statut");
const filtreDate = document.getElementById("filtre-date");
const boutonReinitialiser = document.getElementById("reinitialiser");

// Pagination
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");

// Boutons de la bannière
const boutonExport = document.getElementById("btn-export");
const boutonAjouter = document.getElementById("btn-ajouter");

// Tableau et formulaire (fenêtre modale)
const corpsTableau = document.getElementById("corps-tableau");
const formulaire = document.getElementById("form-inscription");
const titreModal = document.querySelector(".modal-head h3");

/* ============================================================================
   3. DONNÉES DES INSCRIPTIONS
   ============================================================================ */

// Clés du LocalStorage : les mêmes que les autres pages de CampusFlow
const CLE_INSCRIPTIONS = "inscriptions";
const CLE_ETUDIANTS = "students"; // clé utilisée par la page Étudiants
const CLE_EVENEMENTS = "evenements"; // clé utilisée par la page Événements

// Couleurs des badges : classes CSS déjà présentes dans le HTML
const couleursStatut = {
  Confirmée: "green",
  "En attente": "yellow",
  Annulée: "red",
};

const couleursPresence = {
  Présent: "green",
  Absent: "red",
};

// Couleur de l'initiale de chaque étudiant (même rendu que le HTML de départ)
const couleursInitiale = {
  ST001: "blue",
  ST002: "purple",
  ST003: "green",
  ST004: "yellow",
};

// Variables globales de la page
let inscriptions = []; // toutes les inscriptions
let etudiants = []; // étudiants chargés (lecture seule, donnée partagée)
let evenements = []; // événements chargés (partagés avec la page Événements)
let pageActuelle = 1; // numéro de la page affichée
let idEnModification = null; // null = ajout ; sinon = id de l'inscription modifiée

/* ============================================================================
   4. CHARGEMENT DES DONNÉES
   ============================================================================ */

// Fonction commune : lit d'abord le LocalStorage, sinon le fichier JSON.
// Si rien n'existe encore, les données du fichier sont copiées dans le LocalStorage.
async function chargerDonnees(cle, chemin) {
  const sauvegarde = localStorage.getItem(cle);

  if (sauvegarde) {
    return JSON.parse(sauvegarde); // texte JSON -> tableau JavaScript
  }

  const response = await fetch(chemin);

  if (!response.ok) {
    throw new Error("Erreur HTTP : " + response.status);
  }

  const donnees = await response.json(); // fichier JSON -> tableau JavaScript

  // On enregistre la copie : le fichier JSON lui-même n'est jamais modifié
  localStorage.setItem(cle, JSON.stringify(donnees));

  return donnees;
}

// Charge les inscriptions (LocalStorage ou data/inscriptions.json)
async function chargerInscriptions() {
  try {
    return await chargerDonnees(CLE_INSCRIPTIONS, "../data/inscriptions.json");
  } catch (error) {
    console.error("Chargement des inscriptions impossible :", error.message);
    return [];
  }
}

// Charge les étudiants (LocalStorage ou data/students.json).
// On réutilise la même clé que la page Étudiants : on ne crée pas de deuxième liste.
async function chargerEtudiants() {
  try {
    return await chargerDonnees(CLE_ETUDIANTS, "../data/students.json");
  } catch (error) {
    console.error("Chargement des étudiants impossible :", error.message);
    return [];
  }
}

// Charge les événements (LocalStorage ou data/evenement.json).
// On réutilise la même clé que la page Événements.
async function chargerEvenements() {
  try {
    return await chargerDonnees(CLE_EVENEMENTS, "../data/evenement.json");
  } catch (error) {
    console.error("Chargement des événements impossible :", error.message);
    return [];
  }
}

/* ============================================================================
   5. SAUVEGARDE LOCALSTORAGE
   ============================================================================ */

// Enregistre les inscriptions dans le LocalStorage
function sauvegarderInscriptions() {
  localStorage.setItem(CLE_INSCRIPTIONS, JSON.stringify(inscriptions));
}

// Met à jour le nombre d'inscrits d'un événement (donnée partagée avec la page
// Événements). delta = +1 pour une nouvelle inscription active, -1 pour une
// suppression ou une annulation.
function mettreAJourInscritsEvenement(idEvenement, delta) {
  const index = evenements.findIndex((ev) => ev.id === idEvenement);
  if (index === -1) return;

  evenements[index].inscrits = evenements[index].inscrits + delta;
  if (evenements[index].inscrits < 0) {
    evenements[index].inscrits = 0;
  }

  // On réenregistre la liste des événements partagée, sans l'écraser
  localStorage.setItem(CLE_EVENEMENTS, JSON.stringify(evenements));
}

/* ============================================================================
   6. AFFICHAGE DU TABLEAU
   ============================================================================ */

// Transforme une date "2026-12-05" en "05/12/2026" pour l'affichage
function formaterDate(date) {
  const morceaux = date.split("-"); // ["2026", "12", "05"]
  return morceaux[2] + "/" + morceaux[1] + "/" + morceaux[0];
}

// Formate un nombre à la française : 2340 -> "2 340"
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

// Crée un <span> avec une classe CSS et un texte
function creerSpan(classe, texte) {
  const span = document.createElement("span");
  span.className = classe;
  span.textContent = texte;
  return span;
}

// Une inscription est "active" si elle n'est pas annulée (règle métier 5)
function estActive(inscription) {
  return inscription.statut !== "Annulée";
}

// Affiche une liste d'inscriptions dans le tableau HTML
function afficherInscriptions(liste) {
  corpsTableau.textContent = ""; // on vide le tableau avant de le remplir

  // Message si aucun résultat
  if (liste.length === 0) {
    corpsTableau.innerHTML = '<tr><td colspan="7">Aucune inscription trouvée</td></tr>';
    return;
  }

  liste.forEach((inscription) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", inscription.id); // pour retrouver la ligne au clic

    // Cellule Étudiant : initiale colorée + nom complet
    const celluleEtudiant = creerCellule("Étudiant", inscription.etudiant);
    const initiale = inscription.etudiant.charAt(0);
    const couleurInitiale = couleursInitiale[inscription.etudiantId] || "blue";
    celluleEtudiant.prepend(creerSpan("initial " + couleurInitiale, initiale));

    // Cellule Statut : badge coloré
    const celluleStatut = creerCellule("Statut", "");
    celluleStatut.append(
      creerSpan("badge " + couleursStatut[inscription.statut], inscription.statut),
    );

    // Cellule Présence : "—" reste en texte simple, sinon badge coloré
    const cellulePresence = creerCellule("Présence", inscription.presence);
    if (inscription.presence !== "—") {
      cellulePresence.textContent = "";
      cellulePresence.append(
        creerSpan("badge " + couleursPresence[inscription.presence], inscription.presence),
      );
    }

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
      creerCellule("ID", inscription.id),
      celluleEtudiant,
      creerCellule("Événement", inscription.evenement),
      creerCellule("Date", formaterDate(inscription.dateInscription)),
      celluleStatut,
      cellulePresence,
      celluleActions,
    );

    corpsTableau.append(tr);
  });
}

// Affiche les détails complets d'une inscription (bouton "Voir")
function voirInscription(id) {
  const inscription = inscriptions.find((ins) => ins.id === id);
  if (!inscription) return;

  const message =
    "ID : " + inscription.id + "\n" +
    "Étudiant : " + inscription.etudiant + "\n" +
    "Événement : " + inscription.evenement + "\n" +
    "Date d'inscription : " + formaterDate(inscription.dateInscription) + "\n" +
    "Statut : " + inscription.statut + "\n" +
    "Présence : " + inscription.presence;

  alert(message);
}

/* ============================================================================
   7. GESTION DU FORMULAIRE (fenêtre modale)
   ============================================================================ */

// Remplit la liste déroulante "Étudiant" avec les étudiants existants
function remplirSelectEtudiants() {
  const select = document.getElementById("etudiant");
  select.textContent = "";

  etudiants.forEach((etudiant) => {
    const option = document.createElement("option");
    option.value = etudiant.id; // ST001, ST002, ...
    option.textContent = etudiant.prenom + " " + etudiant.nom;
    select.append(option);
  });
}

// Remplit la liste déroulante "Événement" de la modale avec les événements existants
function remplirSelectEvenements() {
  const select = document.getElementById("evenement");
  select.textContent = "";

  evenements.forEach((evenement) => {
    const option = document.createElement("option");
    option.value = evenement.id; // EV001, EV002, ...
    option.textContent = evenement.titre;
    select.append(option);
  });
}

// Remplit le filtre "Événement" de la barre de filtres avec les événements existants
function remplirFiltreEvenements() {
  const select = filtreEvenement;
  select.textContent = "";

  const optionVide = document.createElement("option");
  optionVide.value = "";
  optionVide.textContent = "Événement";
  select.append(optionVide);

  evenements.forEach((evenement) => {
    const option = document.createElement("option");
    option.value = evenement.titre;
    option.textContent = evenement.titre;
    select.append(option);
  });
}

// Remet le formulaire à zéro et repasse en mode "Ajouter"
function reinitialiserFormulaire() {
  formulaire.reset();
  idEnModification = null;
  titreModal.textContent = "Ajouter une inscription";
}

// Génère un nouvel identifiant : INS001, INS002, ... (le plus grand numéro + 1)
function genererId() {
  let maximum = 0;

  inscriptions.forEach((ins) => {
    const numero = Number(ins.id.slice(3)); // "INS001" -> 1
    if (numero > maximum) {
      maximum = numero;
    }
  });

  return "INS" + String(maximum + 1).padStart(3, "0");
}

// Lit les valeurs du formulaire et construit un objet inscription
function lireFormulaire() {
  const etudiantId = document.getElementById("etudiant").value;
  const etudiant = etudiants.find((e) => e.id === etudiantId);

  const evenementId = document.getElementById("evenement").value;
  const evenement = evenements.find((e) => e.id === evenementId);

  const inscription = {
    id: idEnModification || genererId(),
    etudiantId: etudiantId,
    etudiant: etudiant ? etudiant.prenom + " " + etudiant.nom : "",
    evenementId: evenementId,
    evenement: evenement ? evenement.titre : "",
    dateInscription: document.getElementById("dateInscription").value,
    statut: document.getElementById("statut").value,
    presence: document.getElementById("presence").value,
  };

  return inscription;
}

// Vérifie toutes les règles métier avant d'enregistrer.
// Renvoie "" si tout est correct, ou un message d'erreur sinon.
function validerInscription(inscription) {
  // 1. Champs obligatoires
  if (inscription.etudiant === "" || inscription.evenement === "") {
    return "Veuillez choisir un étudiant et un événement.";
  }
  if (inscription.dateInscription === "") {
    return "La date d'inscription est obligatoire.";
  }

  // 2. L'étudiant et l'événement doivent exister dans les données partagées
  const etudiant = etudiants.find((e) => e.id === inscription.etudiantId);
  if (!etudiant) {
    return "L'étudiant choisi n'existe pas.";
  }

  const evenement = evenements.find((e) => e.id === inscription.evenementId);
  if (!evenement) {
    return "L'événement choisi n'existe pas.";
  }

  // 3. Règle métier 1 : un étudiant ne peut pas s'inscrire deux fois
  //    au même événement (une inscription annulée ne compte pas)
  const doublon = inscriptions.find((ins) =>
    ins.id !== inscription.id &&
    ins.etudiantId === inscription.etudiantId &&
    ins.evenementId === inscription.evenementId &&
    ins.statut !== "Annulée",
  );
  if (doublon) {
    return (
      etudiant.prenom + " " + etudiant.nom + " est déjà inscrit(e) à « " +
      evenement.titre + " »."
    );
  }

  // 4. Règle métier 2 : pas d'inscription à un événement terminé
  if (evenement.statut === "Terminé") {
    return "L'événement « " + evenement.titre + " » est terminé : impossible de s'y inscrire.";
  }

  // 5. Règle métier 5 : une inscription annulée n'est pas confirmée,
  //    elle ne peut pas avoir de présence renseignée
  if (inscription.statut === "Annulée" && inscription.presence !== "—") {
    return "Une inscription annulée ne peut pas avoir de présence renseignée.";
  }

  // 6. Règles métier 3 et 4 : capacité de l'événement
  //    delta = +1 si l'inscription est active, -1 si c'est l'ancienne version
  //    de la même inscription qui était active (cas d'une modification)
  const ancienne = inscriptions.find((ins) => ins.id === inscription.id);
  let delta = estActive(inscription) ? 1 : 0;
  if (ancienne && ancienne.evenementId === inscription.evenementId && estActive(ancienne)) {
    delta = delta - 1;
  }

  if (evenement.inscrits + delta > evenement.capacite) {
    return (
      "L'événement « " + evenement.titre + " » est complet (" +
      evenement.inscrits + " inscrits pour " + evenement.capacite + " places)."
    );
  }

  return ""; // aucune erreur
}

// Prépare le formulaire pour modifier une inscription (bouton Modifier)
function preparerModification(id) {
  const inscription = inscriptions.find((ins) => ins.id === id);
  if (!inscription) return;

  idEnModification = id;
  titreModal.textContent = "Modifier une inscription";

  // On remplit chaque champ avec la valeur de l'inscription
  document.getElementById("etudiant").value = inscription.etudiantId;
  document.getElementById("evenement").value = inscription.evenementId;
  document.getElementById("dateInscription").value = inscription.dateInscription;
  document.getElementById("statut").value = inscription.statut;
  document.getElementById("presence").value = inscription.presence;
}

// Quand on clique sur "Enregistrer" (soumission du formulaire)
function enregistrerFormulaire(event) {
  event.preventDefault(); // empêche le rechargement de la page

  const inscription = lireFormulaire();
  const erreur = validerInscription(inscription);

  if (erreur !== "") {
    alert(erreur); // on affiche l'erreur et on ne sauvegarde pas
    return;
  }

  if (idEnModification) {
    modifierInscription(inscription);
    alert("Inscription modifiée avec succès.");
  } else {
    pageActuelle = 1; // la nouvelle inscription est visible dès la page 1
    ajouterInscription(inscription);
    alert("Inscription ajoutée avec succès.");
  }

  reinitialiserFormulaire();
  window.location.hash = ""; // retire #modal de l'URL : la fenêtre modale se ferme
}

/* ============================================================================
   8. AJOUT D'INSCRIPTION
   ============================================================================ */

function ajouterInscription(inscription) {
  inscriptions.push(inscription); // ajoute à la fin du tableau

  // Si l'inscription est active, l'événement a un inscrit de plus
  if (estActive(inscription)) {
    mettreAJourInscritsEvenement(inscription.evenementId, 1);
  }

  sauvegarderInscriptions(); // sauvegarde dans le LocalStorage
  filtrerInscriptions(); // réaffiche tableau, statistiques et pagination
}

/* ============================================================================
   9. MODIFICATION D'INSCRIPTION
   ============================================================================ */

function modifierInscription(inscription) {
  const index = inscriptions.findIndex((ins) => ins.id === inscription.id);
  if (index === -1) return;

  const ancienne = inscriptions[index];

  // Si l'ancienne inscription était active, on libère une place dans son événement
  if (estActive(ancienne)) {
    mettreAJourInscritsEvenement(ancienne.evenementId, -1);
  }

  inscriptions[index] = inscription; // remplace l'ancienne par la nouvelle

  // Si la nouvelle inscription est active, on occupe une place dans son événement
  if (estActive(inscription)) {
    mettreAJourInscritsEvenement(inscription.evenementId, 1);
  }

  sauvegarderInscriptions();
  filtrerInscriptions();
}

/* ============================================================================
   10. SUPPRESSION D'INSCRIPTION
   ============================================================================ */

function supprimerInscription(id) {
  const inscription = inscriptions.find((ins) => ins.id === id);
  if (!inscription) return;

  const confirmation = confirm(
    "Voulez-vous vraiment supprimer l'inscription de " + inscription.etudiant +
    " à « " + inscription.evenement + " » ?",
  );
  if (!confirmation) return;

  // Une inscription active supprimée libère une place dans l'événement
  if (estActive(inscription)) {
    mettreAJourInscritsEvenement(inscription.evenementId, -1);
  }

  const index = inscriptions.findIndex((ins) => ins.id === id);
  inscriptions.splice(index, 1); // supprime 1 élément à la position index

  sauvegarderInscriptions();
  filtrerInscriptions();
  alert("Inscription supprimée.");
}

/* ============================================================================
   11. RECHERCHE ET FILTRES
   ============================================================================ */

// Recherche un texte dans le nom de l'étudiant, l'id ou le nom de l'événement
function rechercherInscriptions(liste, texte) {
  return liste.filter((ins) =>
    ins.etudiant.toLowerCase().includes(texte) ||
    ins.id.toLowerCase().includes(texte) ||
    ins.evenement.toLowerCase().includes(texte),
  );
}

// Applique la recherche et les filtres (événement, statut, date)
function filtrerInscriptions() {
  const texte = champRecherche.value.trim().toLowerCase();
  const evenement = filtreEvenement.value;
  const statut = filtreStatut.value;
  const date = filtreDate.value;

  // 1. Recherche par étudiant, identifiant ou événement
  let resultat = rechercherInscriptions(inscriptions, texte);

  // 2. Filtres : un filtre vide ("") ne filtre rien.
  //    Les conditions sont combinées avec && (plusieurs filtres en même temps).
  resultat = resultat.filter((ins) =>
    (evenement === "" || ins.evenement === evenement) &&
    (statut === "" || ins.statut === statut) &&
    (date === "" || ins.dateInscription === date),
  );

  mettreAJourStatistiques();
  afficherPage(resultat);
}

// Bouton "Réinitialiser" : vide la recherche et les filtres
function reinitialiserFiltres() {
  champRecherche.value = "";
  filtreEvenement.value = "";
  filtreStatut.value = "";
  filtreDate.value = "";
  retourPage1();
}

// Revenir à la première page (quand un filtre change)
function retourPage1() {
  pageActuelle = 1;
  filtrerInscriptions();
}

/* ============================================================================
   12. STATISTIQUES
   ============================================================================ */

// Recalcule et affiche les 4 cartes de statistiques
function mettreAJourStatistiques() {
  const total = inscriptions.length;
  let confirmees = 0;
  let attente = 0;
  let annulees = 0;

  inscriptions.forEach((ins) => {
    if (ins.statut === "Confirmée") {
      confirmees = confirmees + 1;
    } else if (ins.statut === "En attente") {
      attente = attente + 1;
    } else if (ins.statut === "Annulée") {
      annulees = annulees + 1;
    }
  });

  document.getElementById("stat-total").textContent = formaterNombre(total);
  document.getElementById("stat-confirmees").textContent = formaterNombre(confirmees);
  document.getElementById("stat-attente").textContent = formaterNombre(attente);
  document.getElementById("stat-annulees").textContent = formaterNombre(annulees);
}

/* ============================================================================
   13. PAGINATION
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

  afficherInscriptions(liste.slice(debut, fin)); // slice = extrait une partie du tableau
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
    filtrerInscriptions();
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
      filtrerInscriptions();
    });

    zonePages.append(bouton);
  }

  // Bouton suivant
  const suivant = document.createElement("button");
  suivant.textContent = "›";
  suivant.disabled = pageActuelle === totalPages;
  suivant.addEventListener("click", () => {
    pageActuelle = pageActuelle + 1;
    filtrerInscriptions();
  });
  zonePages.append(suivant);
}

/* ============================================================================
   14. EXPORT CSV
   ============================================================================ */

// Crée et télécharge un fichier CSV contenant toutes les inscriptions
function exporterCSV() {
  const entetes = ["ID", "Étudiant", "Événement", "Date d'inscription", "Statut", "Présence"];

  // \uFEFF = BOM, il permet à Excel d'afficher correctement les accents
  let contenu = "\uFEFF" + entetes.join(";") + "\n";

  // Une ligne de texte par inscription
  inscriptions.forEach((ins) => {
    const ligne = [
      ins.id,
      ins.etudiant,
      ins.evenement,
      formaterDate(ins.dateInscription),
      ins.statut,
      ins.presence,
    ];
    contenu = contenu + ligne.join(";") + "\n";
  });

  // Création du fichier et téléchargement
  const blob = new Blob([contenu], { type: "text/csv;charset=utf-8;" });
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(blob);
  lien.download = "inscriptions.csv";
  lien.click();
}

/* ============================================================================
   15. ÉCOUTEURS ET DÉMARRAGE DE LA PAGE
   ============================================================================ */

// Un seul écouteur sur tout le tableau : il repère le bouton cliqué grâce à data-action
corpsTableau.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;

  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");

  if (action === "voir") {
    voirInscription(id);
  } else if (action === "modifier") {
    preparerModification(id);
  } else if (action === "supprimer") {
    supprimerInscription(id);
  }
});

// Recherche et filtres : on revient toujours à la page 1
champRecherche.addEventListener("input", retourPage1);
filtreEvenement.addEventListener("change", retourPage1);
filtreStatut.addEventListener("change", retourPage1);
filtreDate.addEventListener("change", retourPage1);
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
  inscriptions = await chargerInscriptions();
  etudiants = await chargerEtudiants();
  evenements = await chargerEvenements();

  remplirSelectEtudiants(); // options de la liste "Étudiant" dans la modale
  remplirSelectEvenements(); // options de la liste "Événement" dans la modale
  remplirFiltreEvenements(); // options du filtre "Événement" dans la barre de filtres
  filtrerInscriptions(); // premier affichage : tableau + statistiques + pagination
}

demarrer();
