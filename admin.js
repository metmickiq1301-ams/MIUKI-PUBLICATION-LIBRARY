async function show(session) {
  $("login").hidden = !!session;
  $("dash").hidden = !session;
  if (session) await loadRows();
}

async function loadRows() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("form_submissions").select("*").order("id").range(from, from + 999);
    if (error) return void ($("msg").textContent = error.message);
    all.push(...data);
    if (data.length < 1000) break;
  }
  $("count").textContent = all.length;
  $("rows").replaceChildren(...all.map((r, i) => {
    const tr = document.createElement("tr");
    const time = new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    [i + 1, time, r.name, r.school, r.district, r.place].forEach(v => tr.insertCell().textContent = v);
    return tr;
  }));
}

$("login").onsubmit = async (e) => {
  e.preventDefault();
  const { data, error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  $("msg").textContent = error ? error.message : "";
  if (!error) show(data.session);
};

$("logout").onclick = async () => { await db.auth.signOut(); show(null); };

$("upload").onsubmit = async (e) => {
  e.preventDefault();
  const file = $("pdf").files[0];
  const path = crypto.randomUUID() + ".pdf";
  $("add").disabled = true;
  $("msg").textContent = "Uploading…";
  let { error } = await db.storage.from("books").upload(path, file, { contentType: "application/pdf" });
  if (!error) ({ error } = await db.from("library_books").insert({ title: $("title").value.trim(), path }));
  $("add").disabled = false;
  $("msg").textContent = error ? "Upload failed: " + error.message : "Book added.";
  if (!error) $("upload").reset();
};

db.auth.getSession().then(({ data }) => show(data.session));
