const CLE = "clubs";
const champs = [
  "nom",
  "categorie",
  "responsable",
  "dateCreation",
  "membres",
  "statut",
  "description",
];
const couleurs = {
  Informatique: "blue",
  Technologie: "purple",
  Sport: "green",
  Business: "yellow",
  IA: "purple",
};

let clubs = [];
let colonneTri = "id";
let ordreCroissant = true;
let pageActuelle = 1;
let idEnModification = null;

const champRecherche = document.getElementById("recherche");
const filtreCategorie = document.getElementById("filtre-categorie");
const filtreStatut = document.getElementById("filtre-statut");
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");
const tbody = document.querySelector("tbody");
const formulaire = document.getElementById("form-club");
const titreModal = document.querySelector(".modal-head h3");

/* ---------- 1. Données ---------- */
async function chargerClubs() {
  const sauvegarde = localStorage.getItem(CLE);
  if (sauvegarde) return JSON.parse(sauvegarde);

  try {
    const response = await fetch("../data/clubs.json");
    if (!response.ok) throw new Error("Erreur HTTP : " + response.status);
    const donnees = await response.json();
    localStorage.setItem(CLE, JSON.stringify(donnees));
    return donnees;
  } catch (error) {
    console.error("Chargement impossible :", error.message);
    return [];
  }
}

function enregistrer() {
  localStorage.setItem(CLE, JSON.stringify(clubs));
}

/* ---------- 2. Affichage ---------- */
function creerCellule(label, texte) {
  const td = document.createElement("td");
  td.setAttribute("data-label", label);
  td.textContent = texte;
  return td;
}

function creerSpan(classe, texte) {
  const span = document.createElement("span");
  span.className = classe;
  span.textContent = texte;
  return span;
}

function afficherClubs(liste) {
  tbody.textContent = "";

  liste.forEach((club) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", club.id);
    const couleur = couleurs[club.categorie];

    const nom = creerCellule("Club", club.nom);
    // initiale : la première lettre après "Club "
    nom.prepend(creerSpan(`initial ${couleur}`, club.nom.replace("Club ", "").charAt(0)));

    const categorie = creerCellule("Catégorie", "");
    categorie.append(creerSpan(`badge ${couleur}`, club.categorie));

    const statut = creerCellule("Statut", "");
    statut.append(creerSpan(`badge ${club.statut === "Actif" ? "green" : "red"}`, club.statut));

    const actions = creerCellule("Actions", "");
    actions.innerHTML = `
      <button class="action blue" data-action="voir" aria-label="Voir"><i class="fa-solid fa-eye"></i></button>
      <a class="action yellow" data-action="modifier" href="#modal" aria-label="Modifier"><i class="fa-solid fa-pen"></i></a>
      <button class="action red" data-action="supprimer" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>`;

    tr.append(
      creerCellule("ID", club.id),
      nom,
      categorie,
      creerCellule("Responsable", club.responsable),
      creerCellule("Création", club.dateCreation),
      creerCellule("Membres", club.membres),
      statut,
      actions,
    );
    tbody.append(tr);
  });
}

function afficherStats() {
  const cartes = document.querySelectorAll(".stat strong");
  const actifs = clubs.filter((c) => c.statut === "Actif").length;
  cartes[0].textContent = clubs.length;
  cartes[1].textContent = actifs;
  cartes[2].textContent = clubs.length - actifs;
  cartes[3].textContent = clubs.reduce((total, c) => total + c.membres, 0);
}

/* ---------- 3. Recherche, tri, pagination ---------- */
function filtrerClubs() {
  afficherStats();
  const texte = champRecherche.value.trim().toLowerCase();

  const resultat = clubs.filter(
    (c) =>
      c.nom.toLowerCase().includes(texte) &&
      (filtreCategorie.value === "" || c.categorie === filtreCategorie.value) &&
      (filtreStatut.value === "" || c.statut === filtreStatut.value),
  );

  resultat.sort((a, b) => {
    // membres est un nombre : on soustrait ; le reste est du texte
    const comparaison =
      colonneTri === "membres" ? a.membres - b.membres : a[colonneTri].localeCompare(b[colonneTri]);
    return ordreCroissant ? comparaison : -comparaison;
  });

  afficherPage(resultat);
}

function afficherPage(liste) {
  const parPage = Number(choixParPage.value);
  const totalPages = Math.ceil(liste.length / parPage);
  if (pageActuelle > totalPages) pageActuelle = Math.max(totalPages, 1);

  const debut = (pageActuelle - 1) * parPage;
  afficherClubs(liste.slice(debut, debut + parPage));

  zonePages.textContent = "";
  for (let i = 1; i <= totalPages; i++) {
    const bouton = document.createElement("button");
    bouton.textContent = i;
    if (i === pageActuelle) bouton.classList.add("active");
    bouton.addEventListener("click", () => {
      pageActuelle = i;
      filtrerClubs();
    });
    zonePages.append(bouton);
  }
}

function retourPage1() {
  pageActuelle = 1;
  filtrerClubs();
}

champRecherche.addEventListener("input", retourPage1);
filtreCategorie.addEventListener("change", retourPage1);
filtreStatut.addEventListener("change", retourPage1);
choixParPage.addEventListener("change", retourPage1);

document.getElementById("reinitialiser").addEventListener("click", () => {
  champRecherche.value = "";
  filtreCategorie.value = "";
  filtreStatut.value = "";
  retourPage1();
});

document.querySelectorAll("th[data-tri]").forEach((th) => {
  th.addEventListener("click", () => {
    const colonne = th.getAttribute("data-tri");
    ordreCroissant = colonne === colonneTri ? !ordreCroissant : true;
    colonneTri = colonne;
    filtrerClubs();
  });
});

/* ---------- 4. Formulaire ---------- */
function effacerErreurs() {
  document.querySelectorAll(".erreur").forEach((s) => s.remove());
}

function afficherErreur(id, message) {
  const erreur = document.createElement("small");
  erreur.className = "erreur";
  erreur.textContent = message;
  document.getElementById(id).after(erreur);
}

function valider(club) {
  effacerErreurs();
  champs.forEach((champ) => {
    if (club[champ] === "") afficherErreur(champ, "Champ obligatoire");
  });
  if (clubs.some((c) => c.id !== club.id && c.nom.toLowerCase() === club.nom.toLowerCase())) {
    afficherErreur("nom", "Ce club existe déjà");
  }
  const membres = Number(club.membres);
  if (club.membres !== "" && (!Number.isInteger(membres) || membres < 0)) {
    afficherErreur("membres", "Nombre entier positif");
  }
  return document.querySelectorAll(".erreur").length === 0;
}

function nouvelId() {
  const max = clubs.reduce((m, c) => Math.max(m, Number(c.id.slice(2))), 0);
  return "CL" + String(max + 1).padStart(3, "0");
}

formulaire.addEventListener("submit", (event) => {
  event.preventDefault();
  const club = { id: idEnModification || nouvelId() };
  champs.forEach((champ) => {
    club[champ] = document.getElementById(champ).value.trim();
  });
  if (!valider(club)) return;
  club.membres = Number(club.membres); // texte devient nombre

  if (idEnModification) {
    const index = clubs.findIndex((c) => c.id === idEnModification);
    clubs[index] = club;
  } else {
    clubs.push(club);
  }
  enregistrer();
  formulaire.reset();
  location.hash = "";
  filtrerClubs();
});

document.getElementById("btn-ajouter").addEventListener("click", () => {
  idEnModification = null;
  formulaire.reset();
  effacerErreurs();
  titreModal.textContent = "Ajouter un club";
});

/* ---------- 5. Actions des lignes ---------- */
function voirDetails(id) {
  const c = clubs.find((x) => x.id === id);
  Swal.fire({
    title: c.nom,
    text: `${c.description}\nCatégorie : ${c.categorie}\nResponsable : ${c.responsable}\nCréé le : ${c.dateCreation}\nMembres : ${c.membres}\nStatut : ${c.statut}`,
    customClass: { htmlContainer: "details" },
  });
}

function preparerModification(id) {
  const club = clubs.find((c) => c.id === id);
  idEnModification = id;
  effacerErreurs();
  titreModal.textContent = "Modifier un club";
  champs.forEach((champ) => {
    document.getElementById(champ).value = club[champ];
  });
}

async function supprimerClub(id) {
  const reponse = await Swal.fire({
    title: "Supprimer ce club ?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Supprimer",
    cancelButtonText: "Annuler",
  });
  if (!reponse.isConfirmed) return;

  clubs.splice(
    clubs.findIndex((c) => c.id === id),
    1,
  );
  enregistrer();
  filtrerClubs();
  Swal.fire("Supprimé !", "", "success");
}

tbody.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;
  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");

  if (action === "voir") voirDetails(id);
  else if (action === "modifier") preparerModification(id);
  else supprimerClub(id);
});

/* ---------- 6. Export CSV ---------- */
document.getElementById("btn-export").addEventListener("click", () => {
  const colonnes = ["id", ...champs];
  const lignes = clubs.map((c) =>
    colonnes.map((col) => `"${String(c[col]).replaceAll('"', '""')}"`).join(";"),
  );
  const contenu = "\uFEFF" + [colonnes.join(";"), ...lignes].join("\n");

  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv" }));
  lien.download = "clubs.csv";
  lien.click();
});

/* ---------- Démarrage ---------- */
async function demarrer() {
  clubs = await chargerClubs();
  filtrerClubs();
}

demarrer();
