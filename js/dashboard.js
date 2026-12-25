// Lit LocalStorage, sinon le fichier JSON
async function charger(cle) {
  const sauvegarde = localStorage.getItem(cle);
  if (sauvegarde) return JSON.parse(sauvegarde);

  try {
    const response = await fetch(`../data/${cle}.json`);
    if (!response.ok) throw new Error("Erreur HTTP : " + response.status);
    const donnees = await response.json();
    localStorage.setItem(cle, JSON.stringify(donnees));
    return donnees;
  } catch (error) {
    console.error(`Chargement de ${cle} impossible :`, error.message);
    return [];
  }
}

async function demarrer() {
  const students = await charger("students");
  const clubs = await charger("clubs");

  const cartes = document.querySelectorAll(".kpi strong");
  cartes[0].textContent = students.length;
  cartes[1].textContent = clubs.filter((c) => c.statut === "Actif").length;
}

demarrer();
