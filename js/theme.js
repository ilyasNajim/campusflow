const boutonTheme = document.querySelector('[aria-label="Mode sombre"]');
const icone = boutonTheme.querySelector("i");

function appliquerTheme(theme) {
  // <html data-theme="dark"> active les couleurs de dark.css
  document.documentElement.setAttribute("data-theme", theme);

  // lune en mode clair, soleil en mode sombre
  icone.classList.toggle("fa-moon", theme !== "dark");
  icone.classList.toggle("fa-sun", theme === "dark");
}

// Au chargement : reprendre le choix enregistré
appliquerTheme(localStorage.getItem("theme") || "light");

boutonTheme.addEventListener("click", () => {
  const actuel = document.documentElement.getAttribute("data-theme");
  const nouveau = actuel === "dark" ? "light" : "dark";

  localStorage.setItem("theme", nouveau);
  appliquerTheme(nouveau);
});
