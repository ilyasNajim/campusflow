const comptes = [
  { email: "admin@app.com", password: "admin123", role: "admin" },
  { email: "user@app.com", password: "user123", role: "user" },
];

const formulaire = document.getElementById("login-form");
const zoneErreur = document.getElementById("error");

formulaire.addEventListener("submit", (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;

  if (email === "" || password === "") {
    zoneErreur.textContent = "Remplissez tous les champs.";
    return;
  }

  const compte = comptes.find((c) => c.email === email && c.password === password);
  if (!compte) {
    zoneErreur.textContent = "E-mail ou mot de passe incorrect.";
    return;
  }

  // on n'enregistre jamais le mot de passe dans la session
  localStorage.setItem("session", JSON.stringify({ email: compte.email, role: compte.role }));
  window.location.href = "pages/dashboard.html";
});
