const CLE = "students";

async function chargerEtudiants() {
  // 1. Déjà enregistrés ?
  const sauvegarde = localStorage.getItem(CLE);

  if (sauvegarde) {
    return JSON.parse(sauvegarde);
  }

  // 2. Sinon, on lit le fichier JSON
  try {
    const response = await fetch("../data/students.json");

    if (!response.ok) {
      throw new Error("Erreur HTTP : " + response.status);
    }

    const students = await response.json();

    localStorage.setItem(CLE, JSON.stringify(students));

    return students;
  } catch (error) {
    console.error("Chargement impossible :", error.message);
    return [];
  }
}

const couleursFiliere = {
  IA: "purple",
  Info: "blue",
  Business: "yellow",
};

// Une cellule simple
function creerCellule(label, texte) {
  const td = document.createElement("td");
  td.setAttribute("data-label", label);
  td.textContent = texte;
  return td;
}

// Un <span> coloré (badge ou initiale)
function creerSpan(classe, texte) {
  const span = document.createElement("span");
  span.className = classe;
  span.textContent = texte;
  return span;
}

// Afficher les étudiants dans le tableau
function afficherEtudiants(liste) {
  const tbody = document.querySelector("tbody");
  tbody.textContent = "";

  liste.forEach((etudiant) => {
    const tr = document.createElement("tr");

    // Identifiant de la ligne pour retrouver l'étudiant
    tr.setAttribute("data-id", etudiant.id);

    const nom = creerCellule("Nom", `${etudiant.prenom} ${etudiant.nom}`);

    nom.prepend(creerSpan("initial blue", etudiant.prenom.charAt(0)));

    const filiere = creerCellule("Filière", "");

    filiere.append(creerSpan(`badge ${couleursFiliere[etudiant.filiere]}`, etudiant.filiere));

    const couleur = etudiant.statut === "Actif" ? "green" : "red";

    const statut = creerCellule("Statut", "");

    statut.append(creerSpan(`badge ${couleur}`, etudiant.statut));

    const actions = creerCellule("Actions", "");

    actions.innerHTML = `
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
      creerCellule("ID", etudiant.id),
      nom,
      creerCellule("E-mail", etudiant.email),
      creerCellule("Téléphone", etudiant.telephone),
      filiere,
      creerCellule("Niveau", etudiant.niveau),
      statut,
      actions,
    );

    tbody.append(tr);
  });
}

// Variables générales
let etudiants = [];
let colonneTri = "id";
let ordreCroissant = true;
let pageActuelle = 1;
let idEnModification = null;

const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");

const champRecherche = document.getElementById("recherche");
const filtreFiliere = document.getElementById("filtre-filiere");
const filtreNiveau = document.getElementById("filtre-niveau");
const boutonReset = document.getElementById("reinitialiser");

const formulaire = document.getElementById("form-etudiant");
const titreModal = document.querySelector(".modal-head h3");

const champs = [
  "nom",
  "prenom",
  "email",
  "telephone",
  "filiere",
  "niveau",
  "dateInscription",
  "statut",
];

// Exporter les étudiants en CSV
document.getElementById("btn-export").addEventListener("click", () => {
  const colonnes = ["id", ...champs];

  const lignes = etudiants.map((e) => colonnes.map((c) => e[c] || "").join(";"));

  const contenu = "\uFEFF" + [colonnes.join(";"), ...lignes].join("\n");

  const lien = document.createElement("a");

  lien.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv" }));

  lien.download = "etudiants.csv";
  lien.click();
});

// Afficher les statistiques
function afficherStats() {
  const cartes = document.querySelectorAll(".stat strong");

  const actifs = etudiants.filter((e) => e.statut === "Actif").length;

  const filieres = [];

  etudiants.forEach((e) => {
    if (!filieres.includes(e.filiere)) {
      filieres.push(e.filiere);
    }
  });

  cartes[0].textContent = etudiants.length;
  cartes[1].textContent = actifs;
  cartes[2].textContent = etudiants.length - actifs;
  cartes[3].textContent = filieres.length;
}

// Recherche, filtres et tri
function filtrerEtudiants() {
  // Actualiser les statistiques
  afficherStats();

  const texte = champRecherche.value.trim().toLowerCase();
  const filiere = filtreFiliere.value;
  const niveau = filtreNiveau.value;

  const resultat = etudiants.filter((e) => {
    const nomComplet = `${e.prenom} ${e.nom}`.toLowerCase();

    const okTexte = nomComplet.includes(texte) || e.email.toLowerCase().includes(texte);

    const okFiliere = filiere === "" || e.filiere === filiere;

    const okNiveau = niveau === "" || e.niveau === niveau;

    return okTexte && okFiliere && okNiveau;
  });

  // Tri
  resultat.sort((a, b) => {
    const comparaison = a[colonneTri].localeCompare(b[colonneTri]);

    return ordreCroissant ? comparaison : -comparaison;
  });

  afficherPage(resultat);
}

// Événements des filtres
champRecherche.addEventListener("input", retourPage1);
filtreFiliere.addEventListener("change", retourPage1);
filtreNiveau.addEventListener("change", retourPage1);
choixParPage.addEventListener("change", retourPage1);

boutonReset.addEventListener("click", () => {
  champRecherche.value = "";
  filtreFiliere.value = "";
  filtreNiveau.value = "";

  retourPage1();
});

// Tri des colonnes
document.querySelectorAll("th[data-tri]").forEach((th) => {
  th.addEventListener("click", () => {
    const colonne = th.getAttribute("data-tri");

    // Même colonne : on inverse ; nouvelle colonne : A à Z
    ordreCroissant = colonne === colonneTri ? !ordreCroissant : true;

    colonneTri = colonne;

    filtrerEtudiants();
  });
});

// Pagination
function afficherPage(liste) {
  const parPage = Number(choixParPage.value);
  const totalPages = Math.ceil(liste.length / parPage);

  // Éviter une page vide après une suppression
  if (pageActuelle > totalPages) {
    pageActuelle = Math.max(totalPages, 1);
  }

  const debut = (pageActuelle - 1) * parPage;

  afficherEtudiants(liste.slice(debut, debut + parPage));

  // Création des boutons de pagination
  zonePages.textContent = "";

  for (let i = 1; i <= totalPages; i++) {
    const bouton = document.createElement("button");

    bouton.textContent = i;

    if (i === pageActuelle) {
      bouton.classList.add("active");
    }

    bouton.addEventListener("click", () => {
      pageActuelle = i;
      filtrerEtudiants();
    });

    zonePages.append(bouton);
  }
}

// Retourner à la première page
function retourPage1() {
  pageActuelle = 1;
  filtrerEtudiants();
}

// Validation des champs
function afficherErreur(id, message) {
  const erreur = document.createElement("small");

  erreur.className = "erreur";
  erreur.textContent = message;

  document.getElementById(id).after(erreur);
}

function valider(e) {
  document.querySelectorAll(".erreur").forEach((s) => s.remove());

  champs.forEach((id) => {
    if (e[id] === "") {
      afficherErreur(id, "Champ obligatoire");
    }
  });

  if (e.email && !e.email.includes("@")) {
    afficherErreur("email", "E-mail invalide");
  } else if (
    etudiants.some((x) => x.id !== e.id && x.email.toLowerCase() === e.email.toLowerCase())
  ) {
    afficherErreur("email", "Cet e-mail existe déjà");
  }

  if (e.telephone && (e.telephone.length !== 10 || isNaN(Number(e.telephone)))) {
    afficherErreur("telephone", "10 chiffres");
  }

  return document.querySelectorAll(".erreur").length === 0;
}

// Génération d'un nouvel ID
function nouvelId() {
  const max = etudiants.reduce((m, e) => Math.max(m, Number(e.id.slice(2))), 0);

  return "ST" + String(max + 1).padStart(3, "0");
}

// Préparer l'ajout
document.getElementById("btn-ajouter").addEventListener("click", () => {
  idEnModification = null;

  formulaire.reset();

  titreModal.textContent = "Ajouter un étudiant";

  document.querySelectorAll(".erreur").forEach((s) => s.remove());
});

// Préparer la modification
function preparerModification(id) {
  const etudiant = etudiants.find((e) => e.id === id);

  if (!etudiant) return;

  idEnModification = id;

  titreModal.textContent = "Modifier un étudiant";

  document.querySelectorAll(".erreur").forEach((s) => s.remove());

  champs.forEach((champ) => {
    document.getElementById(champ).value = etudiant[champ] || "";
  });
}

// Supprimer un étudiant
async function supprimerEtudiant(id) {
  const reponse = await Swal.fire({
    title: "Supprimer cet étudiant ?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Supprimer",
    cancelButtonText: "Annuler",
  });

  if (!reponse.isConfirmed) return;

  const index = etudiants.findIndex((e) => e.id === id);

  if (index === -1) return;

  etudiants.splice(index, 1);

  localStorage.setItem(CLE, JSON.stringify(etudiants));

  filtrerEtudiants();

  Swal.fire("Supprimé !", "", "success");
}

// Voir les détails d'un étudiant
function voirDetails(id) {
  const e = etudiants.find((x) => x.id === id);

  if (!e) return;

  Swal.fire({
    title: `${e.prenom} ${e.nom}`,
    text: `E-mail : ${e.email}\nTéléphone : ${e.telephone}\nFilière : ${e.filiere} (${e.niveau})\nInscrit le : ${e.dateInscription}\nStatut : ${e.statut}`,
    customClass: { htmlContainer: "details" },
  });
}

// Un seul écouteur pour toutes les lignes
document.querySelector("tbody").addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");

  if (!bouton) return;

  const id = bouton.closest("tr").getAttribute("data-id");

  const action = bouton.getAttribute("data-action");

  if (action === "voir") {
    voirDetails(id);
  } else if (action === "modifier") {
    preparerModification(id);
  } else {
    supprimerEtudiant(id);
  }
});

// Enregistrer un étudiant (ajout ou modification)
formulaire.addEventListener("submit", (event) => {
  event.preventDefault();

  const etudiant = {
    id: idEnModification || nouvelId(),
  };

  champs.forEach((id) => {
    etudiant[id] = document.getElementById(id).value.trim();
  });

  if (!valider(etudiant)) return;

  // Modification ou ajout
  if (idEnModification) {
    const index = etudiants.findIndex((e) => e.id === idEnModification);

    etudiants[index] = etudiant;
  } else {
    etudiants.push(etudiant);
  }

  localStorage.setItem(CLE, JSON.stringify(etudiants));

  formulaire.reset();
  idEnModification = null;

  location.hash = "";

  retourPage1();
});

// Démarrage
async function demarrer() {
  etudiants = await chargerEtudiants();

  filtrerEtudiants();
}

demarrer();
