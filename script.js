var CLOUD_NAME = "kjsiwngr";
var UPLOAD_PRESET = "eh5cyoyv";
var SUPABASE_URL = "https://gusqsajahmybtxtkdlwh.supabase.co";
var SUPABASE_KEY = "sb_publishable_cHBkPwRmKbsWitl-jhiDdA__hyF6Bxs";

var filePicker = document.getElementById("filePicker");
var cameraInput = document.getElementById("cameraInput");
var chooseBtn = document.getElementById("chooseBtn");
var cameraBtn = document.getElementById("cameraBtn");
var downloadAllBtn = document.getElementById("downloadAllBtn");
var gallery = document.getElementById("gallery");
var errorEl = document.getElementById("error");
var folder = document.getElementById("folder");
var folderInfo = document.getElementById("folderInfo");
var uploadStatus = document.getElementById("uploadStatus");

chooseBtn.addEventListener("click", function () { filePicker.click(); });
cameraBtn.addEventListener("click", function () { cameraInput.click(); });
filePicker.addEventListener("change", function (e) { handleFiles(e.target.files); });
cameraInput.addEventListener("change", function (e) { handleFiles(e.target.files); });

function supabaseHeaders() {
  return {
    "apikey": SUPABASE_KEY,
    "Authorization": "Bearer " + SUPABASE_KEY,
    "Content-Type": "application/json"
  };
}

async function loadPhotos() {
  try {
    var res = await fetch(
      SUPABASE_URL + "/rest/v1/photos?select=*&order=created_at.desc",
      { headers: supabaseHeaders() }
    );
    if (!res.ok) throw new Error("Load failed");
    return await res.json();
  } catch (err) {
    errorEl.textContent = "Failed to load photos.";
    return [];
  }
}

async function savePhotoToDb(name, url) {
  try {
    await fetch(SUPABASE_URL + "/rest/v1/photos", {
      method: "POST",
      headers: Object.assign({}, supabaseHeaders(), { "Prefer": "return=minimal" }),
      body: JSON.stringify({ name: name, url: url })
    });
  } catch (err) {
    errorEl.textContent = "Failed to save photo record.";
  }
}

async function deletePhotoFromDb(id) {
  try {
    await fetch(SUPABASE_URL + "/rest/v1/photos?id=eq." + id, {
      method: "DELETE",
      headers: Object.assign({}, supabaseHeaders(), { "Prefer": "return=minimal" })
    });
  } catch (err) {
    errorEl.textContent = "Failed to delete photo.";
  }
}

async function handleFiles(files) {
  errorEl.textContent = "";
  for (var i = 0; i < files.length; i++) {
    var file = files[i];
    if (!file.type.startsWith("image/")) {
      errorEl.textContent = "Only image files are allowed.";
      continue;
    }
    if (file.size > 10 * 1024 * 1024) {
      errorEl.textContent = "File too large. Max size is 10MB.";
      continue;
    }
    await uploadToCloudinary(file);
  }
  filePicker.value = "";
  cameraInput.value = "";
  await renderGallery();
}

async function uploadToCloudinary(file) {
  uploadStatus.textContent = "Uploading " + file.name + "...";
  uploadStatus.hidden = false;

  var formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  formData.append("folder", "birthday-photos");

  try {
    var res = await fetch(
      "https://api.cloudinary.com/v1_1/" + CLOUD_NAME + "/image/upload",
      { method: "POST", body: formData }
    );
    if (!res.ok) throw new Error("Upload failed");
    var data = await res.json();

    await savePhotoToDb(file.name, data.secure_url);
    downloadFromUrl(data.secure_url, file.name);
  } catch (err) {
    errorEl.textContent = "Failed to upload " + file.name;
  }
  uploadStatus.hidden = true;
}

async function renderGallery() {
  var photos = await loadPhotos();
  gallery.innerHTML = "";
  downloadAllBtn.hidden = photos.length === 0;
  folder.hidden = photos.length === 0;
  folderInfo.textContent = photos.length === 1 ? "1 photo" : photos.length + " photos";

  photos.forEach(function (photo) {
    var card = document.createElement("div");
    card.className = "photo-card";
    card.innerHTML =
      '<img src="' + photo.url + '" alt="' + photo.name + '" loading="lazy" />' +
      '<div class="photo-info">' +
      '<span class="photo-name">' + photo.name + '</span>' +
      '<div class="photo-actions">' +
      '<button class="btn-small" data-action="download" data-url="' + photo.url + '" data-name="' + photo.name + '">Download</button>' +
      '<button class="btn-small btn-danger" data-action="delete" data-id="' + photo.id + '">Remove</button>' +
      '</div></div>';
    gallery.appendChild(card);
  });

  gallery.querySelectorAll("button").forEach(function (btn) {
    btn.addEventListener("click", async function (e) {
      var action = e.target.dataset.action;
      if (action === "download") {
        downloadFromUrl(e.target.dataset.url, e.target.dataset.name);
      }
      if (action === "delete") {
        await deletePhotoFromDb(e.target.dataset.id);
        await renderGallery();
      }
    });
  });
}

function downloadFromUrl(url, name) {
  var a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.target = "_blank";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

downloadAllBtn.addEventListener("click", async function () {
  var photos = await loadPhotos();
  photos.forEach(function (photo, i) {
    setTimeout(function () {
      downloadFromUrl(photo.url, photo.name);
    }, i * 500);
  });
});

renderGallery();
