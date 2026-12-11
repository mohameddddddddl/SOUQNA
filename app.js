import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, sendPasswordResetEmail, updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const modal = $("authModal");
const form = $("authForm");
const message = $("formMessage");
let mode = "login";
let requestedRole = null;
let auth, db;

const configReady = Object.values(firebaseConfig).every(v => v && !String(v).includes("ضع_"));
if (configReady) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} else {
  console.warn("Firebase غير مضبوط بعد. راجع ملف firebase-config.js.");
}

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `form-message ${type}`;
}
function openModal(nextMode = "login", role = null) {
  requestedRole = role;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  setMode(nextMode);
}
function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  showMessage("");
}
function setMode(nextMode) {
  mode = nextMode;
  document.querySelectorAll(".auth-tabs button").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  $("nameLabel").classList.toggle("hidden", mode !== "register");
  $("roleLabel").classList.toggle("hidden", mode !== "register");
  $("resetPassword").classList.toggle("hidden", mode !== "login");
  $("authTitle").textContent = mode === "login" ? "أهلاً بعودتك" : "أنشئ حسابك على SOUQNA";
  $("authSubtitle").textContent = mode === "login" ? "سجّل دخولك للمتابعة" : "املأ البيانات التالية لإنشاء حساب جديد";
  $("submitAuth").textContent = mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  if (mode === "register" && requestedRole) $("accountType").value = requestedRole;
  showMessage("");
}
function friendlyError(error) {
  const map = {
    "auth/email-already-in-use": "البريد الإلكتروني مستخدم بالفعل.",
    "auth/invalid-email": "البريد الإلكتروني غير صحيح.",
    "auth/weak-password": "كلمة المرور ضعيفة. استخدم 6 أحرف على الأقل.",
    "auth/invalid-credential": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    "auth/user-not-found": "لا يوجد حساب بهذا البريد.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/too-many-requests": "محاولات كثيرة. حاول مرة أخرى لاحقًا.",
    "auth/network-request-failed": "تحقق من اتصال الإنترنت وحاول مرة أخرى."
  };
  return map[error.code] || "حصلت مشكلة. راجع إعدادات Firebase وحاول مرة أخرى.";
}

$("accountBtn").addEventListener("click", () => {
  if (auth?.currentUser) {
    getDoc(doc(db, "users", auth.currentUser.uid)).then(snap => {
      const profile = snap.exists() ? snap.data() : {};
      const roleText = profile.role === "seller" ? "بائع" : "مشتري";
      if (confirm(`أنت مسجل الدخول باسم ${profile.fullName || auth.currentUser.email} (${roleText}). هل تريد تسجيل الخروج؟`)) {
        signOut(auth).then(() => alert("تم تسجيل الخروج."));
      }
    }).catch(() => openModal("login"));
  } else openModal("login");
});
["sellerBtn","heroSellBtn","bannerSellBtn"].forEach(id => $(id).addEventListener("click", () => openModal("register", "seller")));
$("closeModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.querySelectorAll(".auth-tabs button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
$("resetPassword").addEventListener("click", async () => {
  if (!auth) return showMessage("أكمل إعداد Firebase أولًا.", "error");
  const email = $("email").value.trim();
  if (!email) return showMessage("اكتب بريدك الإلكتروني أولًا.", "error");
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("تم إرسال رابط استعادة كلمة المرور إلى بريدك.", "success");
  } catch (e) { showMessage(friendlyError(e), "error"); }
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!auth || !db) return showMessage("الموقع جاهز، لكن يلزم إعداد Firebase أولًا. اتبع ملف README.", "error");
  const email = $("email").value.trim();
  const password = $("password").value;
  const button = $("submitAuth");
  button.disabled = true;
  button.textContent = "لحظة من فضلك...";
  try {
    if (mode === "register") {
      const fullName = $("fullName").value.trim();
      const role = $("accountType").value;
      if (fullName.length < 3) throw new Error("اكتب اسمك بشكل صحيح.");
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: fullName });
      await setDoc(doc(db, "users", credential.user.uid), {
        uid: credential.user.uid, fullName, email, role,
        createdAt: serverTimestamp()
      });
      showMessage("تم إنشاء حسابك بنجاح!", "success");
      setTimeout(() => {
        closeModal();
        alert(role === "seller" ? "حساب البائع اتعمل. لوحة إضافة المنتجات هتكون في المرحلة التالية." : "حساب المشتري اتعمل بنجاح.");
      }, 650);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showMessage("تم تسجيل الدخول بنجاح.", "success");
      setTimeout(closeModal, 500);
    }
  } catch (error) {
    showMessage(error.message && !error.code ? error.message : friendlyError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب";
  }
});

onAuthStateChanged(auth || getAuth(initializeApp({apiKey:"demo",authDomain:"demo.firebaseapp.com",projectId:"demo"})), user => {
  const btn = $("accountBtn");
  btn.textContent = user ? "حسابي ✓" : "حسابي";
});

$("menuBtn").addEventListener("click", () => document.querySelector(".topbar nav").classList.toggle("show"));
$("year").textContent = new Date().getFullYear();

let activeCategory = "";
function filterProducts() {
  const term = $("searchInput").value.trim().toLowerCase();
  let count = 0;
  document.querySelectorAll(".product").forEach(card => {
    const matchesTerm = card.dataset.name.toLowerCase().includes(term);
    const matchesCategory = !activeCategory || card.dataset.category === activeCategory;
    card.style.display = matchesTerm && matchesCategory ? "" : "none";
    if (matchesTerm && matchesCategory) count++;
  });
  $("resultCount").textContent = `${count} منتج`;
}
$("searchBtn").addEventListener("click", filterProducts);
$("searchInput").addEventListener("input", filterProducts);
document.querySelectorAll(".category").forEach(btn => btn.addEventListener("click", () => {
  const chosen = btn.dataset.category;
  activeCategory = activeCategory === chosen ? "" : chosen;
  document.querySelectorAll(".category").forEach(x => x.classList.toggle("selected", x.dataset.category === activeCategory));
  filterProducts();
}));
filterProducts();
