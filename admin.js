const cfg = window.APP_CONFIG || {};

const ready =
  typeof cfg.SUPABASE_URL === "string" &&
  cfg.SUPABASE_URL.startsWith("https://") &&
  typeof cfg.SUPABASE_ANON_KEY === "string" &&
  cfg.SUPABASE_ANON_KEY.length > 10;

const db = ready
  ? supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);

async function start() {
  if (!db) {
    $("loginMessage").textContent =
      "Supabase configuration is missing. Check config.js.";
    return;
  }

  $("loginForm").addEventListener("submit", login);
  $("logoutBtn").addEventListener("click", logout);
  $("uploadForm").addEventListener("submit", upload);

  const { data, error } = await db.auth.getSession();

  if (error) {
    $("loginMessage").textContent = error.message;
    return;
  }

  if (data.session) {
    await showAdmin();
  }
}

async function login(e) {
  e.preventDefault();

  $("loginMessage").textContent = "Signing in...";

  const email = $("email").value.trim();
  const password = $("password").value;

  const { error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    $("loginMessage").textContent =
      "Login failed: " + error.message;
    return;
  }

  $("password").value = "";
  $("loginMessage").textContent = "";

  await showAdmin();
}

async function logout() {
  await db.auth.signOut();

  $("adminPanel").classList.add("hidden");
  $("loginPanel").classList.remove("hidden");
  $("loginMessage").textContent = "Signed out.";
}

async function showAdmin() {
  $("loginPanel").classList.add("hidden");
  $("adminPanel").classList.remove("hidden");

  await Promise.all([
    loadRegistrations(),
    loadAdminBooks()
  ]);
}

async function loadRegistrations() {
  const body = $("registrations");
  body.innerHTML = "";

  const { data, error } = await db
    .from("registrations")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = "Registration error: " + error.message;
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }

  (data || []).forEach((r, i) => {
    const tr = document.createElement("tr");

    const values = [
      i + 1,
      r.full_name,
      r.institution,
      r.district,
      r.locality,
      r.created_at
        ? new Date(r.created_at).toLocaleString()
        : ""
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = String(value ?? "");
      tr.appendChild(td);
    });

    body.appendChild(tr);
  });
}

async function upload(e) {
  e.preventDefault();

  const file = $("bookFile").files[0];
  const title = $("bookTitle").value.trim();
  const description = $("bookDescription").value.trim();

  if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
    $("uploadMessage").textContent = "Please select a PDF file.";
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    $("uploadMessage").textContent =
      "Please select a PDF smaller than 20 MB.";
    return;
  }

  if (!title) {
    $("uploadMessage").textContent = "Enter the book title.";
    return;
  }

  const uniqueId = crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = Date.now() + "-" + uniqueId + "-" + safeName;

  $("uploadMessage").textContent = "Uploading PDF...";

  try {
    const { error: uploadError } = await db.storage
      .from("books")
      .upload(path, file, {
        contentType: "application/pdf",
        upsert: false
      });

    if (uploadError) {
      $("uploadMessage").textContent =
        "STORAGE ERROR: " + uploadError.message;
      return;
    }

    const { error: dbError } = await db
      .from("books")
      .insert({
        title: title,
        description: description,
        file_path: path,
        published: true
      });

    if (dbError) {
      await db.storage.from("books").remove([path]);

      $("uploadMessage").textContent =
        "DATABASE ERROR: " + dbError.message +
        " | CODE: " + dbError.code;

      return;
    }

    $("uploadForm").reset();

    $("uploadMessage").textContent =
      "SUCCESS! Book published successfully.";

    await loadAdminBooks();

  } catch (err) {
    $("uploadMessage").textContent =
      "ERROR: " + err.message;
  }
}

async function loadAdminBooks() {
  const root = $("adminBooks");
  root.innerHTML = "";

  const { data, error } = await db
    .from("books")
    .select("id,title,file_path")
    .order("created_at", { ascending: false });

  if (error) {
    root.textContent = "Book database error: " + error.message;
    return;
  }

  (data || []).forEach(book => {
    const card = document.createElement("div");
    card.className = "book";

    const heading = document.createElement("h3");
    heading.textContent = book.title;

    const button = document.createElement("button");
    button.className = "secondary";
    button.textContent = "Delete book";

    button.onclick = async () => {
      if (!confirm("Delete " + book.title + "?")) return;

      const { error: deleteError } = await db
        .from("books")
        .delete()
        .eq("id", book.id);

      if (deleteError) {
        alert("Delete failed: " + deleteError.message);
        return;
      }

      const { error: storageError } = await db.storage
        .from("books")
        .remove([book.file_path]);

      if (storageError) {
        alert("Book record deleted, but file cleanup failed: " +
          storageError.message);
      }

      await loadAdminBooks();
    };

    card.appendChild(heading);
    card.appendChild(button);
    root.appendChild(card);
  });
}

start();
