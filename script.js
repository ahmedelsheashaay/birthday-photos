const CLOUD_NAME = "kjsiwngr";
const UPLOAD_PRESET = "eh5cyoyv";

const filePicker = document.getElementById("filePicker");
const cameraInput = document.getElementById("cameraInput");
const chooseBtn = document.getElementById("chooseBtn");
const cameraBtn = document.getElementById("cameraBtn");
const downloadAllBtn = document.getElementById("downloadAllBtn");
const gallery = document.getElementById("gallery");
const errorEl = document.getElementById("error");
const folder = document.getElementById("folder");
const folderInfo = document.getElementById("folderInfo");
const uploadStatus = document.getElementById("uploadStatus");

chooseBtn.addEventListener("click", () => filePicker.click());
cameraBtn.addEventListener("click", () => cameraInput.click());

filePicker.addEventListener("change", (e) => handleFiles(e.target.files));
cameraInput.addEventListener("change", (e) => handleFiles(e.target.files));

function getPhotos() {
  return JSON.parse(localStorage.getItem("birthday_photos") || "[]");
}

function savePhotos(photos) {
  localStorage.setItem("birthday_photos", JSON.stringify(photos));
}

async function handleFiles(files) {
  errorEl.textContent = "";

  for (const file of files) {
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
  renderGallery();
}

async function uploadToCloudinary(file) {
  uploadStatus.textContent = "Uploading " + file.name + "...";
  uploadStatus.hidden = false;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  formData.append("folder", "birthday-photos");

  try {
    const res = await fetch(
      "https://api.cloudinary.com/v1_1/" + CLOUD_NAME + "/image/upload",
      { method: "POST", body: formData }
    );

    if (!res.ok) throw new Error("Upload failed");

    const data = await res.json();

    const photos = getPhotos();
    photos.unshift({
      id: data.public_id,
      name: file.name,
      url: data.secure_url,
      uploadedAt: new Date().toISOString(),
    });
    savePhotos(photos);

    downloadFromUrl(data.secure_url, file.name);
  } catch (err) {
    errorEl.textContent = "Failed to upload " + file.name;
  }

  uploadStatus.hidden = true;
}

function renderGallery() {
  const photos = getPhotos();
  gallery.innerHTML = "";
  downloadAllBtn.hidden = photos.length === 0;
  folder.hidden = photos.length === 0;
  folderInfo.textContent =
    photos.length === 1 ? "1 photo" : photos.length + " photos";

  photos.forEach((photo) => {
    const card = document.createElement("div");
    card.className = "photo-card";
    card.innerHTML =
      '<img src="' +
      photo.url +
      '" alt="' +
      photo.name +
      '" loading="lazy" />' +
      '<div class="photo-info">' +
      '<span class="photo-name">' +
      photo.name +
      "</span>" +
      '<div class="photo-actions">' +
      '<button class="btn-small" data-action="download" data-url="' +
      photo.url +
      '" data-name="' +
      photo.name +
      '">Download</button>' +
      '<button class="btn-small btn-danger" data-action="delete" data-id="' +
      photo.id +
      '">Remove</button>' +
      "</div>" +
      "</div>";
    gallery.appendChild(card);
  });

  gallery.querySelectorAll("button").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      var action = e.target.dataset.action;
      if (action === "download") {
        downloadFromUrl(e.target.dataset.url, e.target.dataset.name);
      }
      if (action === "delete") {
        deletePhoto(e.target.dataset.id);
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

function deletePhoto(id) {
  var photos = getPhotos().filter(function (p) {
    return p.id !== id;
  });
  savePhotos(photos);
  renderGallery();
}

downloadAllBtn.addEventListener("click", function () {
  var photos = getPhotos();
  photos.forEach(function (photo, i) {
    setTimeout(function () {
      downloadFromUrl(photo.url, photo.name);
    }, i * 500);
  });
});

renderGallery();
