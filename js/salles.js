const CLE = "salles";
const champs = ["nom", "batiment", "capacite", "type", "equipements", "disponible"];
const couleurs = { Cours: "blue", Laboratoire: "purple", Amphithéâtre: "green" };
const couleursStatut = { Disponible: "green", Occupée: "red", Maintenance: "yellow" };
let salles = [];
let evenements = [];
let pageActuelle = 1;
let idEnModification = null;

const champRecherche = document.getElementById("recherche");
const filtreBatiment = document.getElementById("filtre-batiment");
const filtreType = document.getElementById("filtre-type");
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");
const tbody = document.getElementById("corps-tableau");
const formulaire = document.getElementById("form-salle");
const titreModal = document.querySelector(".modal-head h3");

/* ---------- 1. Données et disponibilité ---------- */
async function chargerDonnees(cle, chemin) {
  const sauvegarde = localStorage.getItem(cle);
  if (sauvegarde) return JSON.parse(sauvegarde);
  const response = await fetch(chemin);
  if (!response.ok) throw new Error("Erreur HTTP : " + response.status);
  const donnees = await response.json();
  localStorage.setItem(cle, JSON.stringify(donnees));
  return donnees;
}

function enregistrer() {
  localStorage.setItem(CLE, JSON.stringify(salles));
}

// Les dates des événements sont locales, comme l'horloge du navigateur.
function debutEvenement(ev) {
  return new Date(ev.date + "T" + ev.heureDebut);
}

function finEvenement(ev) {
  return new Date(ev.date + "T" + ev.heureFin);
}

function obtenirEvenementsFuturs(salle) {
  const maintenant = new Date();
  return evenements.filter((e) => e.salle === salle.nom && finEvenement(e) > maintenant);
}

function verifierDisponibilite(salle) {
  if (salle.disponible === "Maintenance") return "Maintenance";
  const maintenant = new Date();
  const occupee = evenements.find((e) => e.salle === salle.nom &&
    debutEvenement(e) <= maintenant && maintenant < finEvenement(e));
  return occupee ? "Occupée" : "Disponible";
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

function afficherSalles(liste) {
  tbody.textContent = "";
  if (liste.length === 0) tbody.innerHTML = '<tr><td colspan="8">Aucune salle trouvée</td></tr>';
  liste.forEach((salle) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", salle.id);
    const type = creerCellule("Type", "");
    type.append(creerSpan("badge " + couleurs[salle.type], salle.type));
    const disponibilite = verifierDisponibilite(salle);
    const statut = creerCellule("Disponible", "");
    statut.append(creerSpan("badge " + couleursStatut[disponibilite], disponibilite));
    const actions = creerCellule("Actions", "");
    actions.innerHTML = `
      <button class="action blue" data-action="voir" aria-label="Voir"><i class="fa-solid fa-eye"></i></button>
      <a class="action yellow" data-action="modifier" href="#modal" aria-label="Modifier"><i class="fa-solid fa-pen"></i></a>
      <button class="action red" data-action="supprimer" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>`;
    tr.append(creerCellule("ID", salle.id), creerCellule("Nom", salle.nom),
      creerCellule("Bâtiment", salle.batiment), creerCellule("Capacité", salle.capacite),
      type, creerCellule("Équipements", salle.equipements), statut, actions);
    tbody.append(tr);
  });
}

function afficherStats() {
  document.getElementById("stat-total").textContent = salles.length;
  document.getElementById("stat-disponibles").textContent = salles.filter((s) => verifierDisponibilite(s) === "Disponible").length;
  document.getElementById("stat-maintenance").textContent = salles.filter((s) => s.disponible === "Maintenance").length;
  const places = salles.reduce((total, s) => total + s.capacite, 0);
  document.getElementById("stat-places").textContent = places.toLocaleString("fr-FR");
}

/* ---------- 3. Recherche et pagination ---------- */
function filtrerSalles() {
  afficherStats();
  const texte = champRecherche.value.trim().toLowerCase();
  const resultat = salles.filter((s) =>
    (s.id.toLowerCase().includes(texte) || s.nom.toLowerCase().includes(texte) ||
     s.batiment.toLowerCase().includes(texte) || s.type.toLowerCase().includes(texte)) &&
    (filtreBatiment.value === "" || s.batiment === filtreBatiment.value) &&
    (filtreType.value === "" || s.type === filtreType.value),
  );
  afficherPage(resultat);
}

function afficherPage(liste) {
  const parPage = Number(choixParPage.value);
  const totalPages = Math.max(1, Math.ceil(liste.length / parPage));
  if (pageActuelle > totalPages) pageActuelle = totalPages;
  const debut = (pageActuelle - 1) * parPage;
  afficherSalles(liste.slice(debut, debut + parPage));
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
    filtrerSalles();
  });
  zonePages.append(bouton);
}

function retourPage1() {
  pageActuelle = 1;
  filtrerSalles();
}

champRecherche.addEventListener("input", retourPage1);
filtreBatiment.addEventListener("change", retourPage1);
filtreType.addEventListener("change", retourPage1);
choixParPage.addEventListener("change", retourPage1);
document.getElementById("reinitialiser").addEventListener("click", () => {
  champRecherche.value = "";
  filtreBatiment.value = "";
  filtreType.value = "";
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

function valider(salle) {
  effacerErreurs();
  champs.forEach((champ) => {
    if (champ !== "equipements" && salle[champ] === "") afficherErreur(champ, "Champ obligatoire");
  });
  const capacite = Number(salle.capacite);
  if (!Number.isInteger(capacite) || capacite <= 0) afficherErreur("capacite", "Nombre entier supérieur à 0");
  if (salles.find((s) => s.id !== salle.id && s.nom.toLowerCase() === salle.nom.toLowerCase())) {
    afficherErreur("nom", "Cette salle existe déjà");
  }
  const ancienne = salles.find((s) => s.id === salle.id);
  const futurs = obtenirEvenementsFuturs(ancienne || salle);
  if (ancienne && ancienne.nom !== salle.nom && futurs.length > 0) {
    afficherErreur("nom", "Des événements à venir utilisent ce nom");
  }
  const tropGrand = futurs.find((e) => e.capacite > capacite);
  if (tropGrand) afficherErreur("capacite", "L'événement « " + tropGrand.titre + " » demande " + tropGrand.capacite + " places");
  return formulaire.querySelectorAll(".erreur").length === 0;
}

function nouvelId() {
  const max = salles.reduce((m, s) => Math.max(m, Number(s.id.slice(1))), 0);
  return "S" + String(max + 1).padStart(3, "0");
}

formulaire.addEventListener("submit", (event) => {
  event.preventDefault();
  const salle = { id: idEnModification || nouvelId() };
  champs.forEach((champ) => { salle[champ] = document.getElementById(champ).value.trim(); });
  if (!valider(salle)) return;
  salle.capacite = Number(salle.capacite);
  const futurs = obtenirEvenementsFuturs(salle);
  if (salle.disponible === "Maintenance" && futurs.length > 0 &&
      !confirm(futurs.length + " événement(s) sont prévus dans cette salle. Passer en maintenance ?")) return;
  if (idEnModification) {
    const index = salles.findIndex((s) => s.id === idEnModification);
    salles[index] = salle;
  } else salles.push(salle);
  enregistrer();
  alert(idEnModification ? "Salle modifiée." : "Salle ajoutée.");
  formulaire.reset();
  idEnModification = null;
  location.hash = "";
  retourPage1();
});

document.getElementById("btn-ajouter").addEventListener("click", () => {
  idEnModification = null;
  formulaire.reset();
  effacerErreurs();
  titreModal.textContent = "Ajouter une salle";
});

/* ---------- 5. Actions des lignes ---------- */
function voirDetails(id) {
  const s = salles.find((salle) => salle.id === id);
  if (!s) return;
  alert(`${s.id} : ${s.nom}\nBâtiment : ${s.batiment}\nType : ${s.type}\nCapacité : ${s.capacite}\nÉquipements : ${s.equipements || "—"}\nÉtat : ${verifierDisponibilite(s)}\nÉvénements à venir : ${obtenirEvenementsFuturs(s).length}`);
}

function preparerModification(id) {
  const salle = salles.find((s) => s.id === id);
  if (!salle) return;
  idEnModification = id;
  effacerErreurs();
  titreModal.textContent = "Modifier une salle";
  champs.forEach((champ) => { document.getElementById(champ).value = salle[champ]; });
}

function supprimerSalle(id) {
  const index = salles.findIndex((s) => s.id === id);
  if (index === -1) return;
  const futurs = obtenirEvenementsFuturs(salles[index]);
  let message = "Supprimer cette salle ?";
  if (futurs.length > 0) {
    const details = futurs.map((e) => e.titre + " le " + e.date).join(", ");
    message = "Attention, des événements utilisent cette salle : " + details + ". Supprimer quand même ?";
  }
  if (!confirm(message)) return;
  salles.splice(index, 1);
  enregistrer();
  filtrerSalles();
  alert("Salle supprimée.");
}

tbody.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;
  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");
  if (action === "voir") voirDetails(id);
  else if (action === "modifier") preparerModification(id);
  else if (action === "supprimer") supprimerSalle(id);
});

/* ---------- 6. Export CSV ---------- */
document.getElementById("btn-export").addEventListener("click", () => {
  const colonnes = ["id", ...champs];
  const lignes = salles.map((s) => colonnes.map((col) => {
    const valeur = col === "disponible" ? verifierDisponibilite(s) : s[col];
    return `"${String(valeur).replaceAll('"', '""')}"`;
  }).join(";"));
  const lien = document.createElement("a");
  const contenu = "\uFEFF" + [colonnes.join(";"), ...lignes].join("\n");
  lien.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }));
  lien.download = "salles.csv";
  lien.click();
});

/* ---------- Démarrage ---------- */
async function demarrer() {
  try {
    salles = await chargerDonnees(CLE, "../data/salles.json");
    evenements = await chargerDonnees("evenements", "../data/evenement.json");
    filtrerSalles();
  } catch (error) {
    console.error("Chargement impossible :", error.message);
    formulaire.querySelector('[type="submit"]').disabled = true;
    alert("Chargement impossible. Vérifiez les données et ouvrez le projet avec Live Server.");
  }
}

demarrer();
