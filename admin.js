function show(session) {
  $("loginPanel").classList.toggle("hidden", !!session);
  $("adminPanel").classList.toggle("hidden", !session);
  if (session) { loadRows(); loadBooks(); }
}

async function loadRows() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("form_submissions").select("*")
      .order("id", { ascending: false }).range(from, from + 999);
    if (error) return alert(error.message);
    all.push(...data);
    if (data.length < 1000) break;
  }
  $("registrations").replaceChildren(...all.map((r, i) => {
    const tr = document.createElement("tr");
    const time = new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    [i + 1, r.name, r.school, r.district, r.place, time]
      .forEach(v => tr.insertCell().textContent = v);
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.onclick = () => deleteRow(r);
    tr.insertCell().append(del);
    return tr;
  }));
}

async function deleteRow(r) {
  if (!confirm("Delete the registration of " + r.name + "?")) return;
  const { data, error } = await db.from("form_submissions").delete().eq("id", r.id).select();
  if (error || !data.length) return alert("Not deleted: " + (error ? error.message : "no permission or already deleted"));
  loadRows();
}

async function loadBooks() {
  const { data, error } = await db.from("library_books").select("*")
    .order("id", { ascending: false });
  if (error) return void ($("adminBooks").textContent = error.message);
  $("adminBooks").replaceChildren(...data.map(b => {
    const a = document.createElement("a");
    a.href = db.storage.from("books").getPublicUrl(b.path).data.publicUrl;
    a.target = "_blank";
    a.textContent = b.title;
    const p = document.createElement("p");
    const del = document.createElement("button");
    del.textContent = "Remove";
    del.style.marginLeft = "12px";
    del.onclick = () => deleteBook(b);
    p.append(a, del);
    return p;
  }));
}

async function deleteBook(b) {
  if (!confirm("Remove the book " + b.title + "?")) return;
  const file = await db.storage.from("books").remove([b.path]);
  if (file.error) return alert("Not removed: " + file.error.message);
  const { data, error } = await db.from("library_books").delete().eq("id", b.id).select();
  if (error || !data.length) return alert("Not removed: " + (error ? error.message : "no permission or already removed"));
  loadBooks();
}

$("loginForm").onsubmit = async (e) => {
  e.preventDefault();
  $("loginMessage").textContent = "Signing in…";
  const { data, error } = await db.auth.signInWithPassword({
    email: $("email").value.trim(), password: $("password").value
  });
  $("loginMessage").textContent = error ? error.message : "";
  if (!error) show(data.session);
};

$("logoutBtn").onclick = async () => { await db.auth.signOut(); show(null); };

$("uploadForm").onsubmit = async (e) => {
  e.preventDefault();
  const button = e.target.querySelector("button");
  const file = $("bookFile").files[0];
  const path = crypto.randomUUID() + ".pdf";
  button.disabled = true;
  $("uploadMessage").textContent = "Uploading…";
  let { error } = await db.storage.from("books").upload(path, file, { contentType: "application/pdf" });
  if (!error) ({ error } = await db.from("library_books").insert({ title: $("bookTitle").value.trim(), path }));
  button.disabled = false;
  $("uploadMessage").textContent = error ? "Upload failed: " + error.message : "Book added.";
  if (!error) { $("uploadForm").reset(); loadBooks(); }
};

db.auth.getSession().then(({ data }) => show(data.session));
