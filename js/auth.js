const session = JSON.parse(localStorage.getItem("session"));

if (!session) {
  // pas connecté : retour au Login
  window.location.replace("../index.html");
} else {
  // afficher le bon nom et le bon rôle dans le header
  const estAdmin = session.role === "admin";
  document.querySelector(".avatar").textContent = estAdmin ? "A" : "U";
  document.querySelector(".user-info strong").textContent = estAdmin ? "Admin" : "Utilisateur";
  document.querySelector(".user-info small").textContent = estAdmin ? "Administrateur" : "Étudiant";
  if (!estAdmin) {
    document.body.classList.add("role-user");

    // le nom du fichier actuel, par exemple "etudiants.html"
    const page = window.location.pathname.split("/").pop();
    if (["dashboard.html", "etudiants.html"].includes(page)) {
      window.location.replace("clubs.html");
    }
  }
}

document.querySelector('[aria-label="Déconnexion"]').addEventListener("click", () => {
  localStorage.removeItem("session");
  window.location.replace("../index.html");
});
