let data = [];
const option = (text, value = text) => new Option(text, value);

function init() {
  data = [...LOCATIONS].sort((a, b) => a.district.localeCompare(b.district));
  $("district").append(option("Select district", ""), ...data.map(d => option(d.district)));
  if (localStorage.getItem("registered")) showLibrary();
}

$("district").onchange = () => {
  const d = data.find(x => x.district === $("district").value);
  const list = d ? [...d.locations].sort() : [];
  $("place").replaceChildren(option("Select city / town / village", ""), ...list.map(p => option(p)));
  if (d) $("place").append(option("Other (not listed)", "other"));
  $("place").disabled = !d;
  $("place").onchange();
};

$("place").onchange = () => {
  const other = $("place").value === "other";
  $("otherWrap").hidden = !other;
  $("other").required = other;
};

$("form").onsubmit = async (e) => {
  e.preventDefault();
  const place = $("place").value === "other" ? $("other").value.trim() : $("place").value;
  const row = { name: $("name").value.trim(), school: $("school").value.trim(), district: $("district").value, place };
  if (!row.name || !row.school || !row.place) return void ($("msg").textContent = "Fill in every field.");
  $("submit").disabled = true;
  const { error } = await db.from("form_submissions").insert(row);
  $("submit").disabled = false;
  if (error) return void ($("msg").textContent = "Not saved: " + error.message);
  localStorage.setItem("registered", "1");
  showLibrary();
};

async function showLibrary() {
  $("form").hidden = true;
  $("library").hidden = false;
  const { data: books, error } = await db.from("library_books").select("*").order("created_at", { ascending: false });
  if (error) return void ($("msg").textContent = "Could not load books: " + error.message);
  $("msg").textContent = books.length ? "" : "No books added yet.";
  $("books").replaceChildren(...books.map(b => {
    const li = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = b.title;
    const store = db.storage.from("books");
    const link = (text, url) => Object.assign(document.createElement("a"), { textContent: text, href: url, target: "_blank", rel: "noopener" });
    li.append(title,
      link("Open", store.getPublicUrl(b.path).data.publicUrl),
      link("Download", store.getPublicUrl(b.path, { download: b.title + ".pdf" }).data.publicUrl));
    return li;
  }));
}
init();
