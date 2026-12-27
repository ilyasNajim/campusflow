const CLE = "inscriptions";
const champs = ["dateInscription", "statut", "presence"];
const couleurs = { Confirmée: "green", "En attente": "yellow", Annulée: "red" };
const initiales = { ST001: "blue", ST002: "purple", ST003: "green", ST004: "yellow" };
let inscriptions = [];
let etudiants = [];
let evenements = [];
let pageActuelle = 1;
let idEnModification = null;

const champRecherche = document.getElementById("recherche");
const filtreEvenement = document.getElementById("filtre-evenement");
const filtreStatut = document.getElementById("filtre-statut");
const filtreDate = document.getElementById("filtre-date");
const choixParPage = document.getElementById("par-page");
const zonePages = document.getElementById("pages");
const tbody = document.getElementById("corps-tableau");
const formulaire = document.getElementById("form-inscription");
const titreModal = document.querySelector(".modal-head h3");

/* ---------- 1. Données ---------- */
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
  localStorage.setItem(CLE, JSON.stringify(inscriptions));
  localStorage.setItem("evenements", JSON.stringify(evenements));
}

// Une inscription active occupe une place, une annulée non (règle 5).
function estActive(ins) {
  return ins.statut !== "Annulée";
}

function ajusterCompteur(ins, delta) {
  if (!estActive(ins)) return;
  const ev = evenements.find((e) => e.id === ins.evenementId);
  if (ev) ev.inscrits = Math.max(0, ev.inscrits + delta);
}

function remplirListes() {
  const selectEtudiant = document.getElementById("etudiant");
  const selectEvenement = document.getElementById("evenement");
  selectEtudiant.textContent = "";
  selectEvenement.textContent = "";
  filtreEvenement.innerHTML = '<option value="">Événement</option>';
  etudiants.forEach((e) => {
    const option = document.createElement("option");
    option.value = e.id;
    option.textContent = e.prenom + " " + e.nom;
    selectEtudiant.append(option);
  });
  evenements.forEach((e) => {
    const option = document.createElement("option");
    option.value = e.id;
    option.textContent = e.titre;
    selectEvenement.append(option);
    filtreEvenement.append(option.cloneNode(true));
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

function afficherInscriptions(liste) {
  tbody.textContent = "";
  if (liste.length === 0) tbody.innerHTML = '<tr><td colspan="7">Aucune inscription trouvée</td></tr>';
  liste.forEach((ins) => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-id", ins.id);
    const nom = creerCellule("Étudiant", ins.etudiant);
    nom.prepend(creerSpan("initial " + (initiales[ins.etudiantId] || "blue"), ins.etudiant.charAt(0)));
    const statut = creerCellule("Statut", "");
    statut.append(creerSpan("badge " + couleurs[ins.statut], ins.statut));
    const presence = creerCellule("Présence", ins.presence);
    if (ins.presence !== "—") {
      presence.textContent = "";
      presence.append(creerSpan("badge " + (ins.presence === "Présent" ? "green" : "red"), ins.presence));
    }
    const actions = creerCellule("Actions", "");
    actions.innerHTML = `
      <button class="action blue" data-action="voir" aria-label="Voir"><i class="fa-solid fa-eye"></i></button>
      <a class="action yellow" data-action="modifier" href="#modal" aria-label="Modifier"><i class="fa-solid fa-pen"></i></a>
      <button class="action red" data-action="supprimer" aria-label="Supprimer"><i class="fa-solid fa-trash"></i></button>`;
    tr.append(creerCellule("ID", ins.id), nom, creerCellule("Événement", ins.evenement),
      creerCellule("Date", formaterDate(ins.dateInscription)), statut, presence, actions);
    tbody.append(tr);
  });
}

function afficherStats() {
  document.getElementById("stat-total").textContent = inscriptions.length;
  document.getElementById("stat-confirmees").textContent = inscriptions.filter((i) => i.statut === "Confirmée").length;
  document.getElementById("stat-attente").textContent = inscriptions.filter((i) => i.statut === "En attente").length;
  document.getElementById("stat-annulees").textContent = inscriptions.filter((i) => i.statut === "Annulée").length;
}

/* ---------- 3. Recherche et pagination ---------- */
function filtrerInscriptions() {
  afficherStats();
  const texte = champRecherche.value.trim().toLowerCase();
  const resultat = inscriptions.filter((i) =>
    (i.id.toLowerCase().includes(texte) || i.etudiant.toLowerCase().includes(texte) || i.evenement.toLowerCase().includes(texte)) &&
    (filtreEvenement.value === "" || i.evenementId === filtreEvenement.value) &&
    (filtreStatut.value === "" || i.statut === filtreStatut.value) &&
    (filtreDate.value === "" || i.dateInscription === filtreDate.value),
  );
  afficherPage(resultat);
}

function afficherPage(liste) {
  const parPage = Number(choixParPage.value);
  const totalPages = Math.max(1, Math.ceil(liste.length / parPage));
  if (pageActuelle > totalPages) pageActuelle = totalPages;
  const debut = (pageActuelle - 1) * parPage;
  afficherInscriptions(liste.slice(debut, debut + parPage));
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
    filtrerInscriptions();
  });
  zonePages.append(bouton);
}

function retourPage1() {
  pageActuelle = 1;
  filtrerInscriptions();
}

champRecherche.addEventListener("input", retourPage1);
filtreEvenement.addEventListener("change", retourPage1);
filtreStatut.addEventListener("change", retourPage1);
filtreDate.addEventListener("change", retourPage1);
choixParPage.addEventListener("change", retourPage1);
document.getElementById("reinitialiser").addEventListener("click", () => {
  champRecherche.value = "";
  filtreEvenement.value = "";
  filtreStatut.value = "";
  filtreDate.value = "";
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

function valider(ins) {
  effacerErreurs();
  const etudiant = etudiants.find((e) => e.id === ins.etudiantId);
  const ev = evenements.find((e) => e.id === ins.evenementId);
  if (!etudiant) afficherErreur("etudiant", "Étudiant introuvable");
  if (!ev) afficherErreur("evenement", "Événement introuvable");
  if (!ins.dateInscription) afficherErreur("dateInscription", "Champ obligatoire");
  const doublon = inscriptions.find((i) => i.id !== ins.id && i.etudiantId === ins.etudiantId &&
    i.evenementId === ins.evenementId && estActive(i));
  if (doublon) afficherErreur("etudiant", "Déjà inscrit à cet événement");
  if (ev && ev.statut === "Terminé") afficherErreur("evenement", "Cet événement est terminé");
  if (!estActive(ins) && ins.presence !== "—") afficherErreur("presence", "Une inscription annulée ne peut pas avoir de présence");

  // En modification, on libère l'ancienne place avant de vérifier la capacité.
  const ancienne = inscriptions.find((i) => i.id === ins.id);
  let delta = estActive(ins) ? 1 : 0;
  if (ancienne && ancienne.evenementId === ins.evenementId && estActive(ancienne)) delta--;
  if (ev && ev.inscrits + delta > ev.capacite) afficherErreur("evenement", "Événement complet");
  return formulaire.querySelectorAll(".erreur").length === 0;
}

function nouvelId() {
  const max = inscriptions.reduce((m, i) => Math.max(m, Number(i.id.slice(3))), 0);
  return "INS" + String(max + 1).padStart(3, "0");
}

formulaire.addEventListener("submit", (event) => {
  event.preventDefault();
  const ins = { id: idEnModification || nouvelId(), etudiantId: document.getElementById("etudiant").value,
    evenementId: document.getElementById("evenement").value };
  champs.forEach((champ) => { ins[champ] = document.getElementById(champ).value; });
  if (!valider(ins)) return;
  ins.etudiant = etudiants.find((e) => e.id === ins.etudiantId).prenom + " " + etudiants.find((e) => e.id === ins.etudiantId).nom;
  ins.evenement = evenements.find((e) => e.id === ins.evenementId).titre;
  if (idEnModification) {
    const index = inscriptions.findIndex((i) => i.id === idEnModification);
    ajusterCompteur(inscriptions[index], -1);
    inscriptions[index] = ins;
  } else inscriptions.push(ins);
  ajusterCompteur(ins, 1);
  enregistrer();
  alert(idEnModification ? "Inscription modifiée." : "Inscription ajoutée.");
  formulaire.reset();
  idEnModification = null;
  location.hash = "";
  retourPage1();
});

document.getElementById("btn-ajouter").addEventListener("click", () => {
  idEnModification = null;
  formulaire.reset();
  effacerErreurs();
  titreModal.textContent = "Ajouter une inscription";
});

/* ---------- 5. Actions des lignes ---------- */
function voirDetails(id) {
  const i = inscriptions.find((ins) => ins.id === id);
  if (!i) return;
  alert(`${i.id}\nÉtudiant : ${i.etudiant}\nÉvénement : ${i.evenement}\nDate : ${formaterDate(i.dateInscription)}\nStatut : ${i.statut}\nPrésence : ${i.presence}`);
}

function preparerModification(id) {
  const ins = inscriptions.find((i) => i.id === id);
  if (!ins) return;
  idEnModification = id;
  effacerErreurs();
  titreModal.textContent = "Modifier une inscription";
  document.getElementById("etudiant").value = ins.etudiantId;
  document.getElementById("evenement").value = ins.evenementId;
  champs.forEach((champ) => { document.getElementById(champ).value = ins[champ]; });
}

function supprimerInscription(id) {
  const index = inscriptions.findIndex((i) => i.id === id);
  if (index === -1 || !confirm("Supprimer cette inscription ?")) return;
  ajusterCompteur(inscriptions[index], -1);
  inscriptions.splice(index, 1);
  enregistrer();
  filtrerInscriptions();
  alert("Inscription supprimée.");
}

tbody.addEventListener("click", (event) => {
  const bouton = event.target.closest("[data-action]");
  if (!bouton) return;
  const id = bouton.closest("tr").getAttribute("data-id");
  const action = bouton.getAttribute("data-action");
  if (action === "voir") voirDetails(id);
  else if (action === "modifier") preparerModification(id);
  else if (action === "supprimer") supprimerInscription(id);
});

/* ---------- 6. Export CSV ---------- */
document.getElementById("btn-export").addEventListener("click", () => {
  const colonnes = ["id", "etudiantId", "etudiant", "evenementId", "evenement", ...champs];
  const lignes = inscriptions.map((i) =>
    colonnes.map((col) => `"${String(i[col]).replaceAll('"', '""')}"`).join(";"),
  );
  const lien = document.createElement("a");
  const contenu = "\uFEFF" + [colonnes.join(";"), ...lignes].join("\n");
  lien.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }));
  lien.download = "inscriptions.csv";
  lien.click();
});

/* ---------- Démarrage ---------- */
async function demarrer() {
  try {
    inscriptions = await chargerDonnees(CLE, "../data/inscriptions.json");
    etudiants = await chargerDonnees("students", "../data/students.json");
    evenements = await chargerDonnees("evenements", "../data/evenement.json");
    remplirListes();
    filtrerInscriptions();
  } catch (error) {
    console.error("Chargement impossible :", error.message);
    formulaire.querySelector('[type="submit"]').disabled = true;
    alert("Chargement impossible. Vérifiez les données et ouvrez le projet avec Live Server.");
  }
}

demarrer();
