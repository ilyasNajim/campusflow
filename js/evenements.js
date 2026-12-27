const CLE = "evenements";
const champs = [
  "titre", "categorie", "club", "salle", "date", "heureDebut",
  "heureFin", "capacite", "image", "statut", "description",
];
const couleurs = { Informatique: "blue", IA: "purple", Sport: "green" };
const couleursStatut = { "À venir": "blue", "En cours": "yellow", Terminé: "green" };

let evenements = [];
let salles = [];
let pageActuelle = 1;
let idEnModification = null;

const champRecherche = document.getElementById("recherche");
const filtreCategorie = document.getElementById("filtre-categorie");
const filtreStatut = document.getElementById("filtre-statut");
const filtreClub = document.getElementById("filtre-club");
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");
const tbody = document.getElementById("corps-tableau");
const formulaire = document.getElementById("form-evenement");
const titreModal = document.querySelector(".modal-head h3");

/* ---------- 1. Données ---------- */
async function chargerDonnees(cle, chemin) {
  const sauvegarde = localStorage.getItem(cle);
  if (sauvegarde) return JSON.parse(sauvegarde);

  try {
    const response = await fetch(chemin);
    if (!response.ok) throw new Error("Erreur HTTP : " + response.status);
    const donnees = await response.json();
    localStorage.setItem(cle, JSON.stringify(donnees));
    return donnees;
  } catch (error) {
    console.error("Chargement impossible :", error.message);
    return [];
  }
}

function enregistrer() {
  localStorage.setItem(CLE, JSON.stringify(evenements));
}

function remplirSalles() {
  const select = document.getElementById("salle");
  select.textContent = "";
  salles.forEach((salle) => {
    const option = document.createElement("option");
    option.value = salle.nom;
    option.disabled = salle.disponible === "Maintenance";
    option.textContent = salle.nom + (option.disabled ? " (maintenance)" : "");
    select.append(option);
  });
}

/* ---------- 2. Affichage ---------- */
function formaterDate(date) {
  return date.split("-").reverse().join("/");
}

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

function afficherEvenements(liste) {
  tbody.textContent = "";
  if (liste.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11">Aucun événement trouvé</td></tr>';
  }
  liste.forEach((ev) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", ev.id);
    const categorie = creerCellule("Catégorie", "");
    categorie.append(creerSpan("badge " + couleurs[ev.categorie], ev.categorie));
    const statut = creerCellule("Statut", "");
    statut.append(creerSpan("badge " + couleursStatut[ev.statut], ev.statut));
    const actions = creerCellule("Actions", "");
    actions.innerHTML = `
      <button class="action blue" data-action="voir" aria-label="Voir"><i class="fa-solid fa-eye"></i></button>
      <a class="action yellow" data-action="modifier" href="#modal" aria-label="Modifier"><i class="fa-solid fa-pen"></i></a>
      <button class="action red" data-action="supprimer" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>`;
    tr.append(
      creerCellule("ID", ev.id),
      creerCellule("Titre", ev.titre),
      categorie,
      creerCellule("Club", ev.club),
      creerCellule("Salle", ev.salle),
      creerCellule("Date", formaterDate(ev.date)),
      creerCellule("Début", ev.heureDebut),
      creerCellule("Capacité", ev.capacite),
      creerCellule("Inscrits", ev.inscrits),
      statut,
      actions,
    );
    tbody.append(tr);
  });
}

function afficherStats() {
  document.getElementById("stat-total").textContent = evenements.length;
  document.getElementById("stat-avenir").textContent = evenements.filter((e) => e.statut === "À venir").length;
  document.getElementById("stat-termines").textContent = evenements.filter((e) => e.statut === "Terminé").length;
  const inscrits = evenements.reduce((total, e) => total + e.inscrits, 0);
  document.getElementById("stat-inscrits").textContent = inscrits.toLocaleString("fr-FR");
}

/* ---------- 3. Recherche et pagination ---------- */
function filtrerEvenements() {
  afficherStats();
  const texte = champRecherche.value.trim().toLowerCase();
  const resultat = evenements.filter((e) =>
    (e.titre.toLowerCase().includes(texte) || e.id.toLowerCase().includes(texte)) &&
    (filtreCategorie.value === "" || e.categorie === filtreCategorie.value) &&
    (filtreStatut.value === "" || e.statut === filtreStatut.value) &&
    (filtreClub.value === "" || e.club === filtreClub.value),
  );
  afficherPage(resultat);
}

function afficherPage(liste) {
  const parPage = Number(choixParPage.value);
  const totalPages = Math.max(1, Math.ceil(liste.length / parPage));
  if (pageActuelle > totalPages) pageActuelle = totalPages;
  const debut = (pageActuelle - 1) * parPage;
  afficherEvenements(liste.slice(debut, debut + parPage));

  zonePages.textContent = "";
  ajouterBoutonPage("‹", pageActuelle - 1, pageActuelle === 1);
  for (let i = 1; i <= totalPages; i++) ajouterBoutonPage(i, i, false);
  ajouterBoutonPage("›", pageActuelle + 1, pageActuelle === totalPages);
}

function ajouterBoutonPage(texte, page, desactive) {
  const bouton = document.createElement("button");
  bouton.textContent = texte;
  bouton.disabled = desactive;
  if (texte === pageActuelle) bouton.classList.add("active");
  bouton.addEventListener("click", () => {
    pageActuelle = page;
    filtrerEvenements();
  });
  zonePages.append(bouton);
}

function retourPage1() {
  pageActuelle = 1;
  filtrerEvenements();
}

champRecherche.addEventListener("input", retourPage1);
filtreCategorie.addEventListener("change", retourPage1);
filtreStatut.addEventListener("change", retourPage1);
filtreClub.addEventListener("change", retourPage1);
choixParPage.addEventListener("change", retourPage1);
document.getElementById("reinitialiser").addEventListener("click", () => {
  champRecherche.value = "";
  filtreCategorie.value = "";
  filtreStatut.value = "";
  filtreClub.value = "";
  retourPage1();
});

/* ---------- 4. Formulaire ---------- */
function effacerErreurs() {
  formulaire.querySelectorAll(".erreur").forEach((e) => e.remove());
}

function afficherErreur(id, message) {
  const erreur = document.createElement("small");
  erreur.className = "erreur";
  erreur.textContent = message;
  document.getElementById(id).after(erreur);
}

function valider(ev) {
  effacerErreurs();
  champs.forEach((champ) => {
    if (champ !== "image" && champ !== "description" && ev[champ] === "") {
      afficherErreur(champ, "Champ obligatoire");
    }
  });
  const capacite = Number(ev.capacite);
  if (!Number.isInteger(capacite) || capacite <= 0) afficherErreur("capacite", "Nombre entier supérieur à 0");
  if (capacite < ev.inscrits) afficherErreur("capacite", "Capacité inférieure au nombre d'inscrits");
  if (ev.heureFin && ev.heureDebut && ev.heureFin <= ev.heureDebut) {
    afficherErreur("heureFin", "La fin doit être après le début");
  }
  const salle = salles.find((s) => s.nom === ev.salle);
  if (!salle) afficherErreur("salle", "Salle inexistante");
  else if (salle.disponible === "Maintenance") afficherErreur("salle", "Salle en maintenance");
  else if (capacite > salle.capacite) afficherErreur("capacite", "La salle contient " + salle.capacite + " places maximum");

  // Deux créneaux se chevauchent si début < autre fin ET fin > autre début.
  const conflit = evenements.find((e) =>
    e.id !== ev.id && e.salle === ev.salle && e.date === ev.date &&
    ev.heureDebut < e.heureFin && ev.heureFin > e.heureDebut,
  );
  if (conflit) afficherErreur("salle", "Salle déjà réservée pour « " + conflit.titre + " »");
  return formulaire.querySelectorAll(".erreur").length === 0;
}

function nouvelId() {
  const max = evenements.reduce((m, e) => Math.max(m, Number(e.id.slice(2))), 0);
  return "EV" + String(max + 1).padStart(3, "0");
}

formulaire.addEventListener("submit", (event) => {
  event.preventDefault();
  const ancien = evenements.find((e) => e.id === idEnModification);
  const ev = { id: idEnModification || nouvelId(), inscrits: ancien ? ancien.inscrits : 0 };
  champs.forEach((champ) => {
    ev[champ] = document.getElementById(champ).value.trim();
  });
  if (!valider(ev)) return;
  ev.capacite = Number(ev.capacite);
  if (idEnModification) {
    const index = evenements.findIndex((e) => e.id === idEnModification);
    evenements[index] = ev;
  } else {
    evenements.push(ev);
  }
  enregistrer();
  alert(idEnModification ? "Événement modifié." : "Événement ajouté.");
  formulaire.reset();
  idEnModification = null;
  location.hash = "";
  retourPage1();
});

document.getElementById("btn-ajouter").addEventListener("click", () => {
  idEnModification = null;
  formulaire.reset();
  effacerErreurs();
  titreModal.textContent = "Ajouter un événement";
});

/* ---------- 5. Actions des lignes ---------- */
function voirDetails(id) {
  const e = evenements.find((ev) => ev.id === id);
  if (!e) return;
  alert(`${e.id} : ${e.titre}\nCatégorie : ${e.categorie}\nClub : ${e.club}\nSalle : ${e.salle}\nDate : ${formaterDate(e.date)}\nHoraire : ${e.heureDebut} - ${e.heureFin}\nCapacité : ${e.capacite}\nInscrits : ${e.inscrits}\nStatut : ${e.statut}\nDescription : ${e.description || "—"}`);
}

function preparerModification(id) {
  const ev = evenements.find((e) => e.id === id);
  if (!ev) return;
  idEnModification = id;
  effacerErreurs();
  titreModal.textContent = "Modifier un événement";
  champs.forEach((champ) => {
    document.getElementById(champ).value = ev[champ] || "";
  });
}

function supprimerEvenement(id) {
  const index = evenements.findIndex((e) => e.id === id);
  if (index === -1 || !confirm("Supprimer cet événement ?")) return;
  evenements.splice(index, 1);
  enregistrer();
  filtrerEvenements();
  alert("Événement supprimé.");
}

tbody.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;
  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");
  if (action === "voir") voirDetails(id);
  else if (action === "modifier") preparerModification(id);
  else if (action === "supprimer") supprimerEvenement(id);
});

/* ---------- 6. Export CSV ---------- */
document.getElementById("btn-export").addEventListener("click", () => {
  const colonnes = ["id", ...champs, "inscrits"];
  const lignes = evenements.map((e) =>
    colonnes.map((col) => `"${String(e[col]).replaceAll('"', '""')}"`).join(";"),
  );
  const contenu = "\uFEFF" + [colonnes.join(";"), ...lignes].join("\n");
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }));
  lien.download = "evenements.csv";
  lien.click();
});

/* ---------- Démarrage ---------- */
async function demarrer() {
  evenements = await chargerDonnees(CLE, "../data/evenement.json");
  salles = await chargerDonnees("salles", "../data/salles.json");
  remplirSalles();
  filtrerEvenements();
}

demarrer();
