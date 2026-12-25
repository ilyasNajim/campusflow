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
      plugins: { legend: { position: "right", labels: { color: "#8a97b5" } } },
    },
  });
}

async function demarrer() {
  const students = await charger("students");
  const clubs = await charger("clubs");
  const evenements = await charger("evenements", "evenement");

  const cartes = document.querySelectorAll(".kpi strong");
  cartes[0].textContent = students.length;
  cartes[1].textContent = clubs.filter((c) => c.statut === "Actif").length;
  cartes[2].textContent = evenements.length;
  cartes[3].textContent = evenements.reduce((somme, e) => somme + e.inscrits, 0);
  cartes[5].textContent = evenements.filter((e) => e.statut === "À venir").length;

  graphiqueCategories(evenements);
}

demarrer();
