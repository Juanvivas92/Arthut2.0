import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, deleteDoc, doc, updateDoc, onSnapshot, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyARew18ZU5Vig-eHnj3cuISD717uDIjpE4",
    authDomain: "repuestoselchato-ea145.firebaseapp.com",
    projectId: "repuestoselchato-ea145",
    storageBucket: "repuestoselchato-ea145.firebasestorage.app",
    messagingSenderId: "164447282698",
    appId: "1:164447282698:web:df53f2baee7361e77ca1f3",
    measurementId: "G-S4B37PKZ9Q"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Exportar base de datos y funciones clave al objeto global window
window.db = db;
window.doc = doc;
window.updateDoc = updateDoc;

window.colInventario = collection(db, "inventario_arthur_v12");
window.colVentas = collection(db, "ventas_arthur_v12");
window.colProveedores = collection(db, "proveedores_arthur_v12");
window.colClientes = collection(db, "clientes_arthur_v12");
window.colCotizaciones = collection(db, "cotizaciones_arthur_v12");
window.colDevoluciones = collection(db, "devoluciones_arthur_v12");
window.colNotas = collection(db, "notas_entrega_arthur_v12");
window.colAbonos = collection(db, "abonos_arthur_v12");
window.colCompras = collection(db, "compras_arthur_v12");
window.colUsuarios = collection(db, "usuarios_arthur_v12");

window.initCloudSync = function() {
    onSnapshot(window.colInventario, (snapshot) => {
        window.inventory = []; snapshot.forEach((d) => window.inventory.push({ id: d.id, ...d.data() }));
        renderInventory(); updateDashboard(); renderInventarioSelects();
    });
    onSnapshot(window.colVentas, (snapshot) => {
        window.sales = []; snapshot.forEach((d) => window.sales.push({ id: d.id, ...d.data() }));
        renderSales(); updateDashboard(); renderCierreCaja();
    });
    onSnapshot(window.colProveedores, (snapshot) => {
        window.providers = []; snapshot.forEach((d) => window.providers.push({ id: d.id, ...d.data() }));
        renderProviders(); updateProviderSelect(); renderCreditos();
    });
    onSnapshot(window.colClientes, (snapshot) => {
        window.clients = []; snapshot.forEach((d) => window.clients.push({ id: d.id, ...d.data() }));
        renderClients(); updateClientSelect(); renderCreditos();
    });
    onSnapshot(window.colCotizaciones, (snapshot) => {
        window.quotes = []; snapshot.forEach((d) => window.quotes.push({ id: d.id, ...d.data() }));
        renderQuotes();
    });
    onSnapshot(window.colDevoluciones, (snapshot) => {
        window.devoluciones = []; snapshot.forEach((d) => window.devoluciones.push({ id: d.id, ...d.data() }));
        renderDevoluciones();
    });
    onSnapshot(window.colNotas, (snapshot) => {
        window.notas = []; snapshot.forEach((d) => window.notas.push({ id: d.id, ...d.data() }));
        renderNotas();
    });
    onSnapshot(window.colAbonos, (snapshot) => {
        window.abonos = []; snapshot.forEach((d) => window.abonos.push({ id: d.id, ...d.data() }));
        renderAbonos(); renderCreditos();
    });
    onSnapshot(window.colCompras, (snapshot) => {
        window.compras = []; snapshot.forEach((d) => window.compras.push({ id: d.id, ...d.data() }));
        renderCompras(); renderCreditos();
    });
};

window.cloudAdd = async (col, data) => await addDoc(col, data);
window.cloudDelete = async (name, id) => await deleteDoc(doc(db, name, id));
window.cloudUpdateStock = async (id, newStock) => await updateDoc(doc(db, "inventario_arthur_v12", id), { stock: newStock });
window.cloudUpdateCost = async (id, newCost) => await updateDoc(doc(db, "inventario_arthur_v12", id), { cost: newCost });

window.verificarLogin = async function(e) {
    e.preventDefault();
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    if(user === "admin" && pass === "1234") {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app-screen').classList.remove('hidden');
        window.initCloudSync();
        return;
    }
    const snapshot = await getDocs(window.colUsuarios);
    let encontrado = false;
    snapshot.forEach((doc) => { if(doc.data().user === user && doc.data().pass === pass) encontrado = true; });
    if(encontrado) {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app-screen').classList.remove('hidden');
        window.initCloudSync();
    } else { alert("Usuario o contraseña incorrectos."); }
};

window.registrarUsuario = async function(e) {
    e.preventDefault();
    await window.cloudAdd(window.colUsuarios, { user: document.getElementById('reg-user').value.trim(), pass: document.getElementById('reg-pass').value.trim() });
    document.getElementById('form-reg').reset();
    alert("¡Usuario registrado con éxito!");
};