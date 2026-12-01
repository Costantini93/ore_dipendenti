// Sedi disponibili
const LOCATIONS = {
    skalette_bistro: 'Skalette Bistrò',
    ammiraglio_caffe: 'Ammiraglio Caffè',
    cucina: 'Cucina'
};

// Database simulato (in produzione usare un database reale)
const DB = {
    users: {
        'denise_raimondi': {
            username: 'denise_raimondi',
            password: null,
            name: 'Denise Raimondi',
            role: 'employee',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'maria_costandache': {
            username: 'maria_costandache',
            password: null,
            name: 'Maria Costandache',
            role: 'employee',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'jonathan_gabrieli': {
            username: 'jonathan_gabrieli',
            password: null,
            name: 'Jonathan Gabrieli',
            role: 'admin',
            contractType: 'none',
            location: 'ammiraglio_caffe'
        },
        'sofia_bilianska': {
            username: 'sofia_bilianska',
            password: null,
            name: 'Sofia Bilianska',
            role: 'employee',
            contractType: 'none',
            location: 'skalette_bistro'
        },
        'gessica_basov': {
            username: 'gessica_basov',
            password: null,
            name: 'Gessica Basov',
            role: 'employee',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'silvia_pinali': {
            username: 'silvia_pinali',
            password: null,
            name: 'Silvia Pinali',
            role: 'admin',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'andrea_atzeri': {
            username: 'andrea_atzeri',
            password: null,
            name: 'Andrea Atzeri',
            role: 'employee',
            contractType: 'fulltime',
            location: 'ammiraglio_caffe'
        },
        'federico_pinfari': {
            username: 'federico_pinfari',
            password: null,
            name: 'Federico Pinfari',
            role: 'employee',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'pietro_salvagno': {
            username: 'pietro_salvagno',
            password: null,
            name: 'Pietro Salvagno',
            role: 'employee',
            contractType: 'fulltime',
            location: 'ammiraglio_caffe'
        },
        'alice_oliboni': {
            username: 'alice_oliboni',
            password: null,
            name: 'Alice Oliboni',
            role: 'employee',
            contractType: 'fulltime',
            location: 'ammiraglio_caffe'
        },
        'natalia_guk': {
            username: 'natalia_guk',
            password: null,
            name: 'Natalia Guk',
            role: 'employee',
            contractType: 'fulltime',
            location: 'ammiraglio_caffe'
        },
        'silvia_amuganu': {
            username: 'silvia_amuganu',
            password: null,
            name: 'Silvia Amuganu',
            role: 'employee',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'andrea_pelagatti': {
            username: 'andrea_pelagatti',
            password: null,
            name: 'Andrea Pelagatti',
            role: 'employee',
            contractType: 'fulltime',
            location: 'skalette_bistro'
        },
        'michael_carlotto': {
            username: 'michael_carlotto',
            password: null,
            name: 'Michael Carlotto',
            role: 'employee',
            contractType: 'fulltime',
            location: 'ammiraglio_caffe'
        },
        'umesh': {
            username: 'umesh',
            password: null,
            name: 'Umesh',
            role: 'admin',
            adminScope: 'cucina', // Admin limitato: vede/gestisce solo i dipendenti della sua sede
            contractType: 'fulltime',
            location: 'cucina'
        },
        'tharindu': {
            username: 'tharindu',
            password: null,
            name: 'Tharindu',
            role: 'employee',
            contractType: 'fulltime',
            location: 'cucina'
        },
        'sahas': {
            username: 'sahas',
            password: null,
            name: 'Sahas',
            role: 'employee',
            contractType: 'fulltime',
            location: 'cucina'
        },
        'asanka': {
            username: 'asanka',
            password: null,
            name: 'Asanka',
            role: 'employee',
            contractType: 'fulltime',
            location: 'cucina'
        }
    },
    timeEntries: {}, // Formato: { username: { 'YYYY-MM-DD': { type, startTime, endTime, hours } } }
    notifications: {} // Formato: { notificationId: { userId, type, title, message, timestamp, read, data } }
};

// Stato dell'applicazione
let currentUser = null;
let currentDate = new Date();
let selectedUser = null; // Per l'admin
let currentView = 'calendar'; // 'calendar' o 'table'
let currentTableLocation = 'all'; // 'all' oppure una chiave di LOCATIONS, filtro per la vista tabella admin

// Inizializzazione
document.addEventListener('DOMContentLoaded', async () => {
    await loadDataFromStorage();

    // Carica preferenza dark mode
    const darkMode = localStorage.getItem('darkMode') === 'true';
    if (darkMode) {
        document.body.classList.add('dark-mode');
        updateDarkModeIcon(true);
    }
    
    // Controlla se c'è un utente salvato (auto-login)
    const savedUsername = localStorage.getItem('loggedUser');
    if (savedUsername && DB.users[savedUsername]) {
        currentUser = DB.users[savedUsername];
        selectedUser = savedUsername;
        showPage('appPage');
        initializeApp();
    }
    
    initLoginForm();
    initApp();
});

// Cleanup one-shot: rimuove utenti eliminati da tutto il database Firebase
async function cleanupRemovedUsers() {
    const REMOVED_USERS = ['sandy_oduro', 'prova'];
    const FLAG_KEY = 'cleanup_removed_users_v2';
    if (localStorage.getItem(FLAG_KEY) === 'done') return;
    if (typeof firebase === 'undefined' || !dbRef) return;
    try {
        for (const u of REMOVED_USERS) {
            // users
            await dbRef.users.child(u).remove();
            // timeEntries (chiavi = username)
            await dbRef.timeEntries.child(u).remove();
            // notifications (oggetti con userId)
            const nSnap = await dbRef.notifications.once('value');
            const ns = nSnap.val() || {};
            for (const id of Object.keys(ns)) {
                if (ns[id] && ns[id].userId === u) {
                    await dbRef.notifications.child(id).remove();
                }
            }
        }
        localStorage.setItem(FLAG_KEY, 'done');
        console.log('🧹 Cleanup utenti rimossi completato:', REMOVED_USERS);
    } catch (err) {
        console.error('❌ Errore cleanup utenti rimossi:', err);
    }
}

// Import one-shot: orari di Umesh per novembre 2026 da foglio cartaceo
async function seedUmeshNovember2026() {
    const FLAG_KEY = 'seed_umesh_nov2026_v1';
    if (localStorage.getItem(FLAG_KEY) === 'done') return;
    if (typeof firebase === 'undefined' || !dbRef) return;

    const newEntries = {
        '2026-11-01': { type: 'work', startTime: '12:00', endTime: '22:00' },
        '2026-11-02': { type: 'work', startTime: '12:00', endTime: '23:00' },
        '2026-11-04': { type: 'work', startTime: '11:30', endTime: '22:30' },
        '2026-11-05': { type: 'work', startTime: '10:00', endTime: '22:00' },
        '2026-11-06': { type: 'work', startTime: '12:00', endTime: '22:30' },
        '2026-11-07': { type: 'work', startTime: '12:00', endTime: '21:30' },
        '2026-11-08': { type: 'work', startTime: '12:00', endTime: '22:00' },
        '2026-11-10': { type: 'work', startTime: '12:00', endTime: '22:00' },
        '2026-11-11': { type: 'work', startTime: '12:30', endTime: '22:00' },
        '2026-11-12': { type: 'work', startTime: '12:00', endTime: '22:00' },
        '2026-11-13': { type: 'work', startTime: '12:30', endTime: '22:30' },
        '2026-11-14': { type: 'work', startTime: '12:30', endTime: '22:30' },
        '2026-11-15': { type: 'work', startTime: '13:00', endTime: '22:00' },
        '2026-11-17': { type: 'work', startTime: '10:30', endTime: '18:30' },
        '2026-11-18': { type: 'work', startTime: '11:00', endTime: '22:00' },
        '2026-11-19': { type: 'work', startTime: '13:30', endTime: '22:00' },
        '2026-11-20': { type: 'work', startTime: '13:00', endTime: '22:30' },
        '2026-11-21': { type: 'work', startTime: '11:00', endTime: '19:00' },
        '2026-11-22': { type: 'work', startTime: '13:30', endTime: '22:00' },
        '2026-11-24': { type: 'work', startTime: '13:00', endTime: '22:00' },
        '2026-11-25': { type: 'work', startTime: '11:00', endTime: '22:00' },
        '2026-11-26': { type: 'work', startTime: '12:00', endTime: '22:00' },
        '2026-11-27': { type: 'work', startTime: '12:30', endTime: '22:30' },
        '2026-11-28': { type: 'work', startTime: '12:00', endTime: '22:00' }
    };

    Object.keys(newEntries).forEach(date => {
        const e = newEntries[date];
        e.hours = hoursBetween(e.startTime, e.endTime);
    });

    try {
        // Non sovrascrive giorni già presenti (es. se Umesh li avesse già inseriti lui stesso)
        const snap = await dbRef.timeEntries.child('umesh').once('value');
        const existing = snap.val() || {};

        const toWrite = {};
        Object.keys(newEntries).forEach(date => {
            if (!existing[date]) {
                toWrite[date] = newEntries[date];
            }
        });

        if (Object.keys(toWrite).length > 0) {
            await dbRef.timeEntries.child('umesh').update(toWrite);
            console.log('✅ Import orari Umesh novembre completato, giorni scritti:', Object.keys(toWrite));
            alert(`Import ore Umesh (novembre): scritti ${Object.keys(toWrite).length} giorni su Firebase.`);
        } else {
            console.log('ℹ️ Import orari Umesh novembre: nessun giorno da scrivere (già presenti)');
            alert('Import ore Umesh (novembre): nessun giorno scritto, risultavano già tutti presenti.');
        }

        localStorage.setItem(FLAG_KEY, 'done');
    } catch (err) {
        console.error('❌ Errore import orari Umesh novembre:', err);
        alert('Import ore Umesh (novembre) FALLITO: ' + (err && err.message ? err.message : err));
    }
}

// Import one-shot: orari di Sahas per novembre 2026 da foglio cartaceo
// NB: righe 19 e 20 mostrano un totale di 10h sul foglio ma gli orari scritti sommano 9h
// (verificato con Sahas se necessario); importati così come scritti sugli orari.
async function seedSahasNovember2026() {
    const FLAG_KEY = 'seed_sahas_nov2026_v1';
    if (localStorage.getItem(FLAG_KEY) === 'done') return;
    if (typeof firebase === 'undefined' || !dbRef) return;

    const newEntries = {
        '2026-11-01': { type: 'work', startTime: '09:30', endTime: '17:30' },
        '2026-11-02': { type: 'work', startTime: '09:30', endTime: '17:00' },
        '2026-11-03': { type: 'work', startTime: '09:30', endTime: '22:30' },
        '2026-11-04': { type: 'work', startTime: '09:30', endTime: '17:30' },
        '2026-11-05': { type: 'off' },
        '2026-11-06': { type: 'work', startTime: '09:30', endTime: '17:00' },
        '2026-11-07': { type: 'work', startTime: '09:30', endTime: '17:00' },
        '2026-11-08': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-09': { type: 'off' },
        '2026-11-10': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-11': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-12': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-13': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-14': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-15': { type: 'work', startTime: '10:00', endTime: '17:00' },
        '2026-11-16': { type: 'work', startTime: '11:00', endTime: '22:00' },
        '2026-11-17': { type: 'work', startTime: '16:00', endTime: '22:00' },
        '2026-11-18': { type: 'off' },
        '2026-11-19': { type: 'work', startTime: '09:30', endTime: '15:30', startTime2: '19:00', endTime2: '22:00' },
        '2026-11-20': { type: 'work', startTime: '09:30', endTime: '15:00', startTime2: '18:30', endTime2: '22:00' },
        '2026-11-21': { type: 'work', startTime: '15:00', endTime: '22:00' },
        '2026-11-22': { type: 'work', startTime: '09:30', endTime: '16:00' },
        '2026-11-23': { type: 'work', startTime: '11:30', endTime: '22:00' },
        '2026-11-24': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-25': { type: 'off' },
        '2026-11-26': { type: 'work', startTime: '09:30', endTime: '15:30', startTime2: '19:00', endTime2: '22:00' },
        '2026-11-27': { type: 'work', startTime: '09:30', endTime: '16:30' },
        '2026-11-28': { type: 'off' },
        '2026-11-29': { type: 'off' }
    };

    Object.keys(newEntries).forEach(date => {
        const e = newEntries[date];
        if (e.type === 'work') {
            e.hours = hoursBetween(e.startTime, e.endTime);
            if (e.startTime2 && e.endTime2) {
                e.hours += hoursBetween(e.startTime2, e.endTime2);
            }
        } else {
            e.hours = 0;
        }
    });

    try {
        const snap = await dbRef.timeEntries.child('sahas').once('value');
        const existing = snap.val() || {};

        const toWrite = {};
        Object.keys(newEntries).forEach(date => {
            if (!existing[date]) {
                toWrite[date] = newEntries[date];
            }
        });

        if (Object.keys(toWrite).length > 0) {
            await dbRef.timeEntries.child('sahas').update(toWrite);
            console.log('✅ Import orari Sahas novembre completato, giorni scritti:', Object.keys(toWrite));
            alert(`Import ore Sahas (novembre): scritti ${Object.keys(toWrite).length} giorni su Firebase.`);
        } else {
            console.log('ℹ️ Import orari Sahas novembre: nessun giorno da scrivere (già presenti)');
            alert('Import ore Sahas (novembre): nessun giorno scritto, risultavano già tutti presenti.');
        }

        localStorage.setItem(FLAG_KEY, 'done');
    } catch (err) {
        console.error('❌ Errore import orari Sahas novembre:', err);
        alert('Import ore Sahas (novembre) FALLITO: ' + (err && err.message ? err.message : err));
    }
}

// Import one-shot: orari di Tharindu per novembre 2026 da foglio cartaceo
// (letture incrociate con i subtotali scritti a margine: 59 per i giorni 1-9, 38 per i giorni 10-17)
async function seedTharinduNovember2026() {
    const FLAG_KEY = 'seed_tharindu_nov2026_v1';
    if (localStorage.getItem(FLAG_KEY) === 'done') return;
    if (typeof firebase === 'undefined' || !dbRef) return;

    const newEntries = {
        '2026-11-01': { type: 'work', startTime: '11:30', endTime: '15:00' },
        '2026-11-02': { type: 'work', startTime: '09:30', endTime: '11:00', startTime2: '19:00', endTime2: '23:00' },
        '2026-11-03': { type: 'work', startTime: '09:30', endTime: '15:00', startTime2: '18:30', endTime2: '22:30' },
        '2026-11-04': { type: 'work', startTime: '15:00', endTime: '22:30' },
        '2026-11-05': { type: 'work', startTime: '09:00', endTime: '15:00', startTime2: '19:00', endTime2: '22:00' },
        '2026-11-06': { type: 'work', startTime: '09:30', endTime: '12:30', startTime2: '17:00', endTime2: '22:30' },
        '2026-11-07': { type: 'work', startTime: '09:30', endTime: '14:00', startTime2: '18:00', endTime2: '22:30' },
        '2026-11-08': { type: 'work', startTime: '09:30', endTime: '12:00', startTime2: '17:30', endTime2: '22:00' },
        '2026-11-09': { type: 'off' },
        '2026-11-10': { type: 'work', startTime: '09:30', endTime: '12:30', startTime2: '18:00', endTime2: '22:30' },
        '2026-11-11': { type: 'work', startTime: '15:00', endTime: '22:30' },
        '2026-11-12': { type: 'work', startTime: '15:00', endTime: '22:00' },
        '2026-11-13': { type: 'work', startTime: '17:00', endTime: '22:00' },
        '2026-11-14': { type: 'work', startTime: '17:00', endTime: '22:30' },
        '2026-11-15': { type: 'work', startTime: '15:00', endTime: '22:30' },
        '2026-11-16': { type: 'work', startTime: '16:00', endTime: '22:00' },
        '2026-11-17': { type: 'work', startTime: '09:30', endTime: '15:00', startTime2: '18:30', endTime2: '22:00' },
        '2026-11-18': { type: 'work', startTime: '09:30', endTime: '14:30', startTime2: '19:00', endTime2: '22:30' },
        '2026-11-19': { type: 'off' },
        '2026-11-20': { type: 'work', startTime: '09:30', endTime: '12:00', startTime2: '18:00', endTime2: '20:00' },
        '2026-11-21': { type: 'work', startTime: '09:30', endTime: '15:00', startTime2: '19:00', endTime2: '22:30' },
        '2026-11-22': { type: 'work', startTime: '18:00', endTime: '22:00' },
        '2026-11-23': { type: 'work', startTime: '09:30', endTime: '15:30', startTime2: '19:00', endTime2: '22:00' },
        '2026-11-24': { type: 'work', startTime: '16:30', endTime: '22:00' },
        '2026-11-25': { type: 'work', startTime: '09:00', endTime: '14:30' },
        '2026-11-26': { type: 'off' },
        '2026-11-27': { type: 'off' },
        '2026-11-28': { type: 'work', startTime: '18:00', endTime: '22:30' },
        '2026-11-29': { type: 'work', startTime: '17:00', endTime: '22:30' }
    };

    Object.keys(newEntries).forEach(date => {
        const e = newEntries[date];
        if (e.type === 'work') {
            e.hours = hoursBetween(e.startTime, e.endTime);
            if (e.startTime2 && e.endTime2) {
                e.hours += hoursBetween(e.startTime2, e.endTime2);
            }
        } else {
            e.hours = 0;
        }
    });

    try {
        const snap = await dbRef.timeEntries.child('tharindu').once('value');
        const existing = snap.val() || {};

        const toWrite = {};
        Object.keys(newEntries).forEach(date => {
            if (!existing[date]) {
                toWrite[date] = newEntries[date];
            }
        });

        if (Object.keys(toWrite).length > 0) {
            await dbRef.timeEntries.child('tharindu').update(toWrite);
            console.log('✅ Import orari Tharindu novembre completato, giorni scritti:', Object.keys(toWrite));
            alert(`Import ore Tharindu (novembre): scritti ${Object.keys(toWrite).length} giorni su Firebase.`);
        } else {
            console.log('ℹ️ Import orari Tharindu novembre: nessun giorno da scrivere (già presenti)');
            alert('Import ore Tharindu (novembre): nessun giorno scritto, risultavano già tutti presenti.');
        }

        localStorage.setItem(FLAG_KEY, 'done');
    } catch (err) {
        console.error('❌ Errore import orari Tharindu novembre:', err);
        alert('Import ore Tharindu (novembre) FALLITO: ' + (err && err.message ? err.message : err));
    }
}

// Import one-shot: orari di Asanka per novembre 2026 da foglio cartaceo
async function seedAsankaNovember2026() {
    const FLAG_KEY = 'seed_asanka_nov2026_v1';
    if (localStorage.getItem(FLAG_KEY) === 'done') return;
    if (typeof firebase === 'undefined' || !dbRef) return;

    const newEntries = {
        '2026-11-01': { type: 'off' },
        '2026-11-02': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-03': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-04': { type: 'work', startTime: '07:00', endTime: '15:30', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-05': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-06': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-07': { type: 'work', startTime: '08:30', endTime: '15:30', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-08': { type: 'off' },
        '2026-11-09': { type: 'off' },
        '2026-11-10': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-11': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-12': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '22:30' },
        '2026-11-13': { type: 'work', startTime: '07:00', endTime: '15:30', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-14': { type: 'work', startTime: '08:30', endTime: '15:30', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-15': { type: 'work', startTime: '08:30', endTime: '16:00' },
        '2026-11-16': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-17': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-18': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-19': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-20': { type: 'work', startTime: '07:00', endTime: '16:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-21': { type: 'work', startTime: '08:30', endTime: '15:00', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-22': { type: 'off' },
        '2026-11-23': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-24': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-25': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-26': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-27': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' },
        '2026-11-28': { type: 'work', startTime: '08:30', endTime: '15:00', startTime2: '18:30', endTime2: '21:30' },
        '2026-11-29': { type: 'off' },
        '2026-11-30': { type: 'work', startTime: '07:00', endTime: '15:00', startTime2: '18:30', endTime2: '21:00' }
    };

    Object.keys(newEntries).forEach(date => {
        const e = newEntries[date];
        if (e.type === 'work') {
            e.hours = hoursBetween(e.startTime, e.endTime);
            if (e.startTime2 && e.endTime2) {
                e.hours += hoursBetween(e.startTime2, e.endTime2);
            }
        } else {
            e.hours = 0;
        }
    });

    try {
        const snap = await dbRef.timeEntries.child('asanka').once('value');
        const existing = snap.val() || {};

        const toWrite = {};
        Object.keys(newEntries).forEach(date => {
            if (!existing[date]) {
                toWrite[date] = newEntries[date];
            }
        });

        if (Object.keys(toWrite).length > 0) {
            await dbRef.timeEntries.child('asanka').update(toWrite);
            console.log('✅ Import orari Asanka novembre completato, giorni scritti:', Object.keys(toWrite));
            alert(`Import ore Asanka (novembre): scritti ${Object.keys(toWrite).length} giorni su Firebase.`);
        } else {
            console.log('ℹ️ Import orari Asanka novembre: nessun giorno da scrivere (già presenti)');
            alert('Import ore Asanka (novembre): nessun giorno scritto, risultavano già tutti presenti.');
        }

        localStorage.setItem(FLAG_KEY, 'done');
    } catch (err) {
        console.error('❌ Errore import orari Asanka novembre:', err);
        alert('Import ore Asanka (novembre) FALLITO: ' + (err && err.message ? err.message : err));
    }
}

// Carica dati da Firebase
async function loadDataFromStorage() {
    // Esegui cleanup utenti rimossi prima di caricare i dati
    await cleanupRemovedUsers();
    // Import one-shot orari Umesh novembre 2026
    await seedUmeshNovember2026();
    // Import one-shot orari Sahas novembre 2026
    await seedSahasNovember2026();
    // Import one-shot orari Tharindu novembre 2026
    await seedTharinduNovember2026();
    // Import one-shot orari Asanka novembre 2026
    await seedAsankaNovember2026();
    // Carica password da Firebase
    if (typeof firebase !== 'undefined') {
        try {
            const snapshot = await dbRef.users.once('value');
            const data = snapshot.val();
            if (data) {
                Object.keys(data).forEach(username => {
                    if (DB.users[username]) {
                        if (data[username].password !== undefined) {
                            DB.users[username].password = data[username].password;
                        }
                    }
                });
            }
            console.log('✅ Password caricate da Firebase');
        } catch (error) {
            console.error('❌ Errore caricamento password:', error);
        }

        // Carica timeEntries da Firebase con listener real-time
        dbRef.timeEntries.on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) {
                DB.timeEntries = data;
                // Aggiorna UI se necessario
                if (currentUser && currentView === 'calendar') {
                    renderCalendar();
                    updateMonthlySummary();
                } else if (currentUser && currentView === 'table') {
                    renderEmployeeTable();
                }
            }
        });
    }
}

// Salva dati in Firebase
function saveDataToStorage() {
    // Salva password su Firebase
    if (typeof firebase !== 'undefined' && dbRef) {
        const usersToSave = {};
        Object.keys(DB.users).forEach(username => {
            usersToSave[username] = {
                password: DB.users[username].password
            };
        });
        
        console.log('💾 Salvataggio users su Firebase:', usersToSave);
        dbRef.users.set(usersToSave).then(() => {
            console.log('✅ Users salvati correttamente su Firebase');
        }).catch((error) => {
            console.error('❌ Errore salvataggio password Firebase:', error);
        });
        
        // Salva timeEntries su Firebase e ritorna una Promise
        return dbRef.timeEntries.set(DB.timeEntries).catch((error) => {
            console.error('Errore salvataggio Firebase:', error);
            alert('Errore nel salvare i dati. Controlla la connessione internet.');
        });
    }
    
    return Promise.resolve();
}

// Login Form
function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const loginFooter = document.getElementById('loginFooter');

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.toLowerCase().trim();
        const password = document.getElementById('password').value;

        const user = DB.users[username];
        
        if (!user) {
            loginError.textContent = 'Username non trovato';
            loginError.classList.add('show');
            // Mostra il footer solo se l'utente non esiste (possibile primo accesso)
            loginFooter.style.display = 'block';
            return;
        }

        // Primo accesso - nessuna password impostata
        if (user.password === null) {
            currentUser = user;
            showFirstTimeModal();
            loginError.classList.remove('show');
            loginFooter.style.display = 'none'; // Nascondi il footer
            return;
        }

        // Login normale con password
        if (user.password === password) {
            currentUser = user;
            selectedUser = username; // Tutti partono visualizzando se stessi
            localStorage.setItem('loggedUser', username); // Salva per auto-login
            showPage('appPage');
            initializeApp();
            loginError.classList.remove('show');
            loginFooter.style.display = 'none'; // Nascondi il footer
        } else {
            loginError.textContent = 'Password errata';
            loginError.classList.add('show');
            loginFooter.style.display = 'none'; // Nascondi il footer se la password è errata
        }
    });

    // First time password form
    const firstTimeForm = document.getElementById('firstTimeForm');
    const passwordError = document.getElementById('passwordError');

    firstTimeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPassword = document.getElementById('firstTimeNewPassword').value;
        const confirmPassword = document.getElementById('firstTimeConfirmPassword').value;

        if (newPassword !== confirmPassword) {
            passwordError.textContent = 'Le password non coincidono';
            passwordError.classList.add('show');
            return;
        }

        if (newPassword.length < 4) {
            passwordError.textContent = 'La password deve essere di almeno 4 caratteri';
            passwordError.classList.add('show');
            return;
        }

        // Salva la nuova password
        DB.users[currentUser.username].password = newPassword;
        localStorage.setItem('loggedUser', currentUser.username); // Salva per auto-login
        saveDataToStorage().then(() => {
            // Chiudi modal e vai all'app
            closeFirstTimeModal();
            selectedUser = currentUser.username; // Tutti partono visualizzando se stessi
            showPage('appPage');
            initializeApp();
            passwordError.classList.remove('show');
        });
    });
}

// Mostra/nascondi pagine
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

// Modal primo accesso
function showFirstTimeModal() {
    const modal = document.getElementById('firstTimeModal');
    modal.classList.add('show');
    document.getElementById('firstTimeForm').reset();
    document.getElementById('passwordError').classList.remove('show');
}

function closeFirstTimeModal() {
    document.getElementById('firstTimeModal').classList.remove('show');
}

// Inizializza l'app principale
function initApp() {
    console.log('🚀 initApp() chiamato');
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        currentUser = null;
        selectedUser = null;
        localStorage.removeItem('loggedUser'); // Rimuovi auto-login
        document.getElementById('appFooter').style.display = 'none'; // Nascondi footer
        showPage('loginPage');
        document.getElementById('loginForm').reset();
    });

    // Change Password
    const changePasswordBtn = document.getElementById('changePasswordBtn');
    const changePasswordModal = document.getElementById('changePasswordModal');
    const closePasswordModal = document.getElementById('closePasswordModal');
    const cancelPasswordBtn = document.getElementById('cancelPasswordBtn');
    const changePasswordForm = document.getElementById('changePasswordForm');

    changePasswordBtn.addEventListener('click', () => {
        changePasswordModal.style.display = 'flex';
        changePasswordForm.reset();
    });

    closePasswordModal.addEventListener('click', () => {
        changePasswordModal.style.display = 'none';
    });

    cancelPasswordBtn.addEventListener('click', () => {
        changePasswordModal.style.display = 'none';
    });

    // Users Management Modal
    const usersManagementBtn = document.getElementById('usersManagementBtn');
    const adminUserManagement = document.getElementById('adminUserManagement');
    const closeUsersModal = document.getElementById('closeUsersModal');

    if (usersManagementBtn) {
        usersManagementBtn.addEventListener('click', () => {
            renderUsersList();
            adminUserManagement.style.display = 'flex';
        });
    }

    if (closeUsersModal) {
        closeUsersModal.addEventListener('click', () => {
            adminUserManagement.style.display = 'none';
        });
    }

    // Chiudi modal cliccando fuori
    window.addEventListener('click', (e) => {
        if (e.target === adminUserManagement) {
            adminUserManagement.style.display = 'none';
        }
    });

    // Holidays Modal
    const holidaysBtn = document.getElementById('holidaysBtn');
    const holidaysModal = document.getElementById('holidaysModal');
    const closeHolidaysModal = document.getElementById('closeHolidaysModal');
    const holidayYearSelect = document.getElementById('holidayYearSelect');

    if (holidaysBtn) {
        holidaysBtn.addEventListener('click', () => {
            const currentYear = new Date().getFullYear();
            holidayYearSelect.value = currentYear;
            renderHolidaysList(currentYear);
            holidaysModal.style.display = 'flex';
        });
    }

    if (closeHolidaysModal) {
        closeHolidaysModal.addEventListener('click', () => {
            holidaysModal.style.display = 'none';
        });
    }

    if (holidayYearSelect) {
        holidayYearSelect.addEventListener('change', (e) => {
            renderHolidaysList(parseInt(e.target.value));
        });
    }

    // Chiudi holidays modal cliccando fuori
    window.addEventListener('click', (e) => {
        if (e.target === holidaysModal) {
            holidaysModal.style.display = 'none';
        }
    });

    changePasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // Validazione
        if (newPassword.length < 4) {
            alert('La nuova password deve contenere almeno 4 caratteri');
            return;
        }

        if (newPassword !== confirmPassword) {
            alert('Le password non coincidono');
            return;
        }

        // Verifica password attuale
        if (DB.users[currentUser.username].password !== currentPassword) {
            alert('Password attuale errata');
            return;
        }

        // Aggiorna password in Firebase
        try {
            await database.ref(`users/${currentUser.username}`).update({
                password: newPassword
            });

            DB.users[currentUser.username].password = newPassword;
            alert('Password cambiata con successo!');
            changePasswordModal.style.display = 'none';
            changePasswordForm.reset();
        } catch (error) {
            console.error('Errore cambio password:', error);
            alert('Errore durante il cambio password');
        }
    });

    // User Management (Admin only)
    const addUserBtn = document.getElementById('addUserBtn');
    const userModal = document.getElementById('userModal');
    const closeUserModal = document.getElementById('closeUserModal');
    const cancelUserBtn = document.getElementById('cancelUserBtn');
    const userForm = document.getElementById('userForm');

    if (addUserBtn) {
        addUserBtn.addEventListener('click', () => {
            document.getElementById('userModalTitle').textContent = 'Aggiungi Utente';
            document.getElementById('editUserId').value = '';
            
            // Reset form prima di impostare i valori di default
            const usernameInput = document.getElementById('userUsername');
            usernameInput.disabled = false;
            usernameInput.readOnly = false;
            usernameInput.removeAttribute('required');
            usernameInput.style.backgroundColor = '#f8f9fa';
            
            // Svuota i campi manualmente senza usare reset()
            document.getElementById('userName').value = '';
            document.getElementById('userUsername').value = '';
            document.getElementById('userPassword').value = '1234';
            document.getElementById('userRole').value = 'employee';
            document.getElementById('userContractType').value = 'fulltime';
            document.getElementById('userLocation').value = 'skalette_bistro';

            // Admin con sede limitata: può creare solo dipendenti nella propria sede
            const roleSelect = document.getElementById('userRole');
            const locationSelect = document.getElementById('userLocation');
            if (currentUser.adminScope) {
                roleSelect.value = 'employee';
                roleSelect.disabled = true;
                locationSelect.value = currentUser.adminScope;
                locationSelect.disabled = true;
            } else {
                roleSelect.disabled = false;
                locationSelect.disabled = false;
            }

            document.getElementById('userPassword').required = true;
            document.getElementById('userPassword').placeholder = '';
            userModal.style.display = 'flex';
            console.log('✅ Modal aperto, username field pronto per auto-generazione');
        });
    }

    if (closeUserModal) {
        closeUserModal.addEventListener('click', () => {
            userModal.style.display = 'none';
        });
    }

    if (cancelUserBtn) {
        cancelUserBtn.addEventListener('click', () => {
            userModal.style.display = 'none';
        });
    }

    // Auto-genera username dal nome completo
    const userNameInput = document.getElementById('userName');
    const userUsernameInput = document.getElementById('userUsername');
    
    if (userNameInput && userUsernameInput) {
        console.log('✅ Event listener per auto-generazione username installato');
        userNameInput.addEventListener('input', (e) => {
            // Genera username solo se non è in modalità modifica
            const editUserId = document.getElementById('editUserId').value;
            if (!editUserId) {
                const fullName = e.target.value.trim();
                // Converti in lowercase, sostituisci spazi con underscore, rimuovi caratteri speciali
                const username = fullName
                    .toLowerCase()
                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Rimuove accenti
                    .replace(/[^a-z0-9\s]/g, '') // Rimuove caratteri speciali
                    .replace(/\s+/g, '_'); // Sostituisce spazi con underscore
                userUsernameInput.value = username;
                console.log('🔄 Username generato:', username);
            }
        });
    } else {
        console.error('⚠️ Elementi userName o userUsername non trovati!');
    }

    if (userForm) {
        userForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const editUserId = document.getElementById('editUserId').value;
            // Normalizza username: lowercase, trim e sostituisci spazi con underscore
            const username = document.getElementById('userUsername').value.toLowerCase().trim().replace(/\s+/g, '_');
            const name = document.getElementById('userName').value.trim();
            const password = document.getElementById('userPassword').value;
            const role = document.getElementById('userRole').value;
            const contractType = document.getElementById('userContractType').value;
            const location = document.getElementById('userLocation').value;

            // Validazione username non vuoto
            if (!username) {
                alert('Username non può essere vuoto. Inserisci un nome completo.');
                return;
            }

            // Validazione username univoco (solo per nuovi utenti)
            if (!editUserId && DB.users[username]) {
                alert('Username già esistente. Scegli un altro username.');
                return;
            }

            const userData = {
                name,
                role,
                contractType,
                location
            };

            // Aggiungi password solo se è un nuovo utente o se è stata cambiata
            if (!editUserId) {
                // Nuovo utente - password obbligatoria
                if (!password) {
                    alert('La password è obbligatoria per i nuovi utenti');
                    return;
                }
                userData.password = password;
            } else if (password) {
                // Utente esistente - password opzionale
                userData.password = password;
            }

            try {
                const targetUsername = editUserId || username;
                
                // Per utenti esistenti, mantieni la password corrente se non è stata modificata
                if (editUserId && !password && DB.users[targetUsername]) {
                    userData.password = DB.users[targetUsername].password;
                }
                
                console.log('Tentativo di salvataggio:', targetUsername, userData);
                
                // Usa .set() per nuovi utenti e .update() per utenti esistenti
                if (!editUserId) {
                    // Nuovo utente - usa .set() per creare il nodo
                    await database.ref(`users/${targetUsername}`).set(userData);
                } else {
                    // Utente esistente - usa .update() per modificare
                    await database.ref(`users/${targetUsername}`).update(userData);
                }
                
                console.log('Salvataggio completato con successo');
                
                // Aggiorna DB locale
                if (!DB.users[targetUsername]) {
                    DB.users[targetUsername] = {
                        username: targetUsername
                    };
                }
                Object.assign(DB.users[targetUsername], userData);

                // Aggiorna lista utenti se admin
                if (currentUser.role === 'admin') {
                    renderUsersList();
                    populateUserSelect(); // Aggiorna anche il menu a tendina
                }

                alert(editUserId ? 'Utente aggiornato con successo!' : 'Utente creato con successo!');
                userModal.style.display = 'none';
                userForm.reset();
            } catch (error) {
                console.error('Errore salvataggio utente:', error);
                console.error('Dettagli errore:', error.message, error.code);
                alert('Errore durante il salvataggio: ' + error.message);
            }
        });
    }

    // Navigazione mesi
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        if (currentView === 'calendar') {
            renderCalendar();
        } else {
            renderEmployeeTable();
        }
        updateMonthDisplay();
    });

    document.getElementById('nextMonth').addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        if (currentView === 'calendar') {
            renderCalendar();
        } else {
            renderEmployeeTable();
        }
        updateMonthDisplay();
    });

    // Dark Mode Toggle
    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);
    // Selezione utente per admin
    document.getElementById('userSelect').addEventListener('change', (e) => {
        selectedUser = e.target.value;
        renderCalendar();
        updateMonthlySummary();
    });

    // View Toggle
    document.getElementById('calendarViewBtn').addEventListener('click', () => {
        switchView('calendar');
    });

    document.getElementById('tableViewBtn').addEventListener('click', () => {
        switchView('table');
    });

    // Filtro sede per la vista tabella (admin)
    const tableLocationSelect = document.getElementById('tableLocationSelect');
    if (tableLocationSelect) {
        tableLocationSelect.addEventListener('change', (e) => {
            currentTableLocation = e.target.value;
            renderEmployeeTable();
        });
    }

    // Export Excel
    document.getElementById('exportExcelBtn').addEventListener('click', exportToExcel);

    // Modal
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    document.getElementById('timeModal').addEventListener('click', (e) => {
        if (e.target.id === 'timeModal') closeModal();
    });

    // Time Form
    initTimeForm();
}

function initializeApp() {
    // Mostra nome utente
    document.getElementById('userDisplay').textContent = currentUser.name;

    // Mostra footer
    document.getElementById('appFooter').style.display = 'block';

    // Mostra/nascondi selezione admin e toggle vista
    if (currentUser.role === 'admin') {
        document.getElementById('adminUserSelection').style.display = 'flex';
        document.getElementById('viewToggle').style.display = 'flex';
        document.getElementById('exportExcelBtn').style.display = 'inline-flex';
        document.getElementById('usersManagementBtn').style.display = 'inline-flex';
        renderUsersList();
        populateUserSelect(); // Popola il menu a tendina
        // Admin parte visualizzando se stesso
        selectedUser = currentUser.username;
        document.getElementById('userSelect').value = currentUser.username;
    } else {
        document.getElementById('adminUserSelection').style.display = 'none';
        document.getElementById('viewToggle').style.display = 'none';
        document.getElementById('usersManagementBtn').style.display = 'none';
    }

    // Inizializza notifiche
    initNotifications();

    // Inizializza centro notifiche
    initNotificationCenter();

    // Programma controlli automatici timbrature
    scheduleLeaveChecks();

    switchView('calendar');
}

// Render users list for admin
function renderUsersList() {
    const usersList = document.getElementById('usersList');
    if (!usersList) return;

    usersList.innerHTML = '';

    // Admin con sede limitata: vede solo i dipendenti della propria sede
    const visibleUsernames = currentUser.adminScope
        ? Object.keys(DB.users).filter(username => DB.users[username].location === currentUser.adminScope)
        : Object.keys(DB.users);

    visibleUsernames.forEach(username => {
        const user = DB.users[username];
        const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();

        const userItem = document.createElement('div');
        userItem.className = 'user-item';
        userItem.innerHTML = `
            <div class="user-info">
                <div class="user-avatar">${initials}</div>
                <div class="user-details">
                    <div class="user-name">
                        ${user.name}
                        <span class="user-badge badge-${user.role}">${user.role === 'admin' ? 'Admin' : 'Dipendente'}</span>
                    </div>
                    <div class="user-meta">
                        @${username} · ${LOCATIONS[user.location] || 'Senza sede'}
                    </div>
                </div>
            </div>
            <div class="user-actions">
                <button class="btn-icon-small edit" onclick="editUser('${username}')" title="Modifica">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
                <button class="btn-icon-small reset" onclick="resetUserPassword('${username}')" title="Reset Password">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM8.9 6c0-1.71 1.39-3.1 3.1-3.1s3.1 1.39 3.1 3.1v2H8.9V6z" fill="currentColor"/>
                    </svg>
                </button>
                <button class="btn-icon-small delete" onclick="deleteUser('${username}')" title="Elimina">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
            </div>
        `;
        usersList.appendChild(userItem);
    });
}

// Popola il menu a tendina per la selezione utente
function populateUserSelect() {
    const userSelect = document.getElementById('userSelect');
    if (!userSelect) {
        console.log('⚠️ userSelect non trovato');
        return;
    }
    
    console.log('🔄 Aggiornamento menu utenti, utenti nel DB:', Object.keys(DB.users));
    userSelect.innerHTML = '';

    // Admin con sede limitata: vede solo i dipendenti della propria sede
    const visibleUsernames = currentUser.adminScope
        ? Object.keys(DB.users).filter(username => DB.users[username].location === currentUser.adminScope)
        : Object.keys(DB.users);

    // Raggruppa gli utenti per sede
    Object.keys(LOCATIONS).forEach(locationKey => {
        const usersInLocation = visibleUsernames.filter(username => DB.users[username].location === locationKey);
        if (usersInLocation.length === 0) return;

        const optgroup = document.createElement('optgroup');
        optgroup.label = LOCATIONS[locationKey];

        usersInLocation.forEach(username => {
            const user = DB.users[username];
            const option = document.createElement('option');
            option.value = username;
            option.textContent = user.name + (username === currentUser.username ? ' (Tu)' : '');
            optgroup.appendChild(option);
        });

        userSelect.appendChild(optgroup);
    });

    // Utenti senza sede assegnata (fallback di sicurezza)
    const usersWithoutLocation = visibleUsernames.filter(username => !LOCATIONS[DB.users[username].location]);
    usersWithoutLocation.forEach(username => {
        const user = DB.users[username];
        const option = document.createElement('option');
        option.value = username;
        option.textContent = user.name + (username === currentUser.username ? ' (Tu)' : '');
        userSelect.appendChild(option);
    });

    // Seleziona l'utente corrente se esiste
    if (selectedUser && DB.users[selectedUser]) {
        userSelect.value = selectedUser;
    }
    
    console.log('✅ Menu utenti aggiornato con', userSelect.options.length, 'opzioni');
}

// Edit user
async function editUser(username) {
    const user = DB.users[username];
    document.getElementById('userModalTitle').textContent = 'Modifica Utente';
    document.getElementById('editUserId').value = username;
    document.getElementById('userName').value = user.name;
    document.getElementById('userUsername').value = username;
    document.getElementById('userUsername').disabled = true;
    document.getElementById('userUsername').readOnly = true;
    document.getElementById('userUsername').style.backgroundColor = '#e9ecef';
    document.getElementById('userPassword').value = '';
    document.getElementById('userPassword').disabled = false;
    document.getElementById('userPassword').required = false;
    document.getElementById('userPassword').placeholder = 'Lascia vuoto per mantenere';
    document.getElementById('userRole').value = user.role;
    document.getElementById('userContractType').value = user.contractType || 'none';
    document.getElementById('userLocation').value = user.location || 'skalette_bistro';
    // Admin con sede limitata: non può cambiare ruolo o sede di un dipendente
    document.getElementById('userRole').disabled = !!currentUser.adminScope;
    document.getElementById('userLocation').disabled = !!currentUser.adminScope;
    document.getElementById('userModal').style.display = 'flex';
}

// Delete user
async function deleteUser(username) {
    if (username === currentUser.username) {
        alert('Non puoi eliminare il tuo account mentre sei loggato!');
        return;
    }

    if (!DB.users[username]) {
        alert('Utente non trovato!');
        return;
    }

    if (!confirm(`Sei sicuro di voler eliminare l'utente ${DB.users[username].name}?\nQuesta azione è irreversibile!`)) {
        return;
    }

    try {
        console.log('Eliminazione utente:', username);
        await database.ref(`users/${username}`).remove();
        await database.ref(`timeEntries/${username}`).remove();
        delete DB.users[username];
        delete DB.timeEntries[username];
        
        // Se l'utente eliminato era quello selezionato, torna all'utente corrente
        if (selectedUser === username) {
            selectedUser = currentUser.username;
        }
        
        populateUserSelect();
        renderUsersList();
        renderCalendar();
        updateMonthlySummary();

        alert('Utente eliminato con successo!');
    } catch (error) {
        console.error('Errore eliminazione utente:', error);
        const errorMsg = error && error.message ? error.message : 'Errore sconosciuto';
        alert('Errore durante l\'eliminazione: ' + errorMsg);
    }
}

// Reset user password
async function resetUserPassword(username) {
    const newPassword = prompt(`Inserisci la nuova password per ${DB.users[username].name}:`);
    if (!newPassword) return;

    if (newPassword.length < 4) {
        alert('La password deve contenere almeno 4 caratteri');
        return;
    }

    try {
        await database.ref(`users/${username}`).update({
            password: newPassword
        });
        DB.users[username].password = newPassword;
        alert('Password resettata con successo!');
    } catch (error) {
        console.error('Errore reset password:', error);
        alert('Errore durante il reset password');
    }
}

// Aggiorna display del mese
function updateMonthDisplay() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthNames = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
                        'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
    document.getElementById('currentMonth').textContent = `${monthNames[month]} ${year}`;
}

// Cambia vista
function switchView(view) {
    currentView = view;
    
    const calendarView = document.getElementById('calendarView');
    const tableView = document.getElementById('tableView');
    const calendarBtn = document.getElementById('calendarViewBtn');
    const tableBtn = document.getElementById('tableViewBtn');
    const adminSection = document.getElementById('adminUserSelection');
    const monthlySummary = document.querySelector('.monthly-summary');
    const tableLocationFilter = document.getElementById('tableLocationFilter');

    if (view === 'calendar') {
        calendarView.classList.add('active');
        tableView.classList.remove('active');
        calendarBtn.classList.add('active');
        tableBtn.classList.remove('active');
        // Mostra dropdown solo se admin
        adminSection.style.display = currentUser.role === 'admin' ? 'flex' : 'none';
        if (tableLocationFilter) tableLocationFilter.style.display = 'none';
        monthlySummary.style.display = 'grid';
        renderCalendar();
    } else {
        calendarView.classList.remove('active');
        tableView.classList.add('active');
        calendarBtn.classList.remove('active');
        tableBtn.classList.add('active');
        adminSection.style.display = 'none';
        if (tableLocationFilter) tableLocationFilter.style.display = (currentUser.role === 'admin' && !currentUser.adminScope) ? 'flex' : 'none';
        monthlySummary.style.display = 'none';
        renderEmployeeTable();
    }
}

// Render calendario
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Aggiorna titolo
    updateMonthDisplay();

    // Calcola giorni del mese
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Lunedì = 0

    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';

    // Header giorni della settimana
    const dayNames = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
    dayNames.forEach(day => {
        const header = document.createElement('div');
        header.className = 'day-header';
        header.style.cssText = 'font-weight: 700; text-align: center; padding: 0.5rem; color: var(--text-secondary);';
        header.textContent = day;
        grid.appendChild(header);
    });

    // Giorni vuoti prima del primo giorno
    for (let i = 0; i < startDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'day-cell other-month';
        grid.appendChild(emptyCell);
    }

    // Giorni del mese
    const viewingUser = currentUser.role === 'admin' ? selectedUser : currentUser.username;
    const userEntries = DB.timeEntries[viewingUser] || {};

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const entry = userEntries[dateStr];

        const cell = document.createElement('div');
        cell.className = 'day-cell';
        cell.dataset.date = dateStr;

        // Aggiungi classe se ha dati
        if (entry) {
            if (entry.type === 'work') cell.classList.add('has-work');
            if (entry.type === 'off') cell.classList.add('has-off');
            if (entry.type === 'ferie') cell.classList.add('has-holiday');
            if (entry.type === 'rol') cell.classList.add('has-rol');
            if (entry.type === 'malattia') cell.classList.add('has-malattia');
        }

        // Numero giorno
        const dayNumber = document.createElement('div');
        dayNumber.className = 'day-number';
        dayNumber.textContent = day;
        cell.appendChild(dayNumber);

        // Info giorno
        const dayInfo = document.createElement('div');
        dayInfo.className = 'day-info';

        if (entry) {
            if (entry.type === 'work') {
                const hours = document.createElement('div');
                hours.className = 'day-hours';
                hours.textContent = `${entry.hours.toFixed(2)}h`;
                dayInfo.appendChild(hours);

                const time = document.createElement('div');
                time.className = 'day-time';
                time.innerHTML = getShiftSegments(entry).map(s => `${s.start}-${s.end}`).join('<br>');
                dayInfo.appendChild(time);
            } else {
                const type = document.createElement('div');
                type.className = `day-type ${entry.type}`;
                type.textContent = entry.type.toUpperCase();
                dayInfo.appendChild(type);
            }
        }

        cell.appendChild(dayInfo);

        // Click handler
        cell.addEventListener('click', () => openTimeModal(dateStr, entry));

        grid.appendChild(cell);
    }

    updateMonthlySummary();
}

// Apri modal per inserimento ore
function openTimeModal(dateStr, existingEntry) {
    // Controlla permessi
    const viewingUser = currentUser.role === 'admin' ? selectedUser : currentUser.username;
    
    // Se non è admin e sta cercando di vedere/modificare ore di altri
    if (currentUser.role !== 'admin' && viewingUser !== currentUser.username) {
        alert('Non hai i permessi per modificare le ore di altri dipendenti.');
        return;
    }
    
    // Se non è admin e ci sono già dati, mostra messaggio
    if (currentUser.role !== 'admin' && existingEntry) {
        alert('Non puoi modificare ore già inserite. Contatta l\'amministratore per le modifiche.');
        return;
    }

    const modal = document.getElementById('timeModal');
    const form = document.getElementById('timeForm');
    
    document.getElementById('selectedDate').value = dateStr;
    
    const date = new Date(dateStr + 'T12:00:00');
    const dayNames = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
    const monthNames = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
                        'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    
    document.getElementById('modalTitle').textContent = 
        `${dayNames[date.getDay()]} ${date.getDate()} ${monthNames[date.getMonth()]}`;

    // Popola form se esiste entry
    if (existingEntry) {
        document.querySelector(`input[name="dayType"][value="${existingEntry.type}"]`).checked = true;
        if (existingEntry.type === 'work') {
            setTimeSelectValue('startTime', existingEntry.startTime);
            setTimeSelectValue('endTime', existingEntry.endTime);

            const isSplit = !!(existingEntry.startTime2 && existingEntry.endTime2);
            document.getElementById('splitShiftToggle').checked = isSplit;
            setTimeSelectValue('startTime2', existingEntry.startTime2 || '');
            setTimeSelectValue('endTime2', existingEntry.endTime2 || '');
            document.getElementById('splitShiftInputs').style.display = isSplit ? 'flex' : 'none';

            updateCalculatedHours();
        }
        // Mostra pulsante elimina solo per admin
        if (currentUser.role === 'admin') {
            document.getElementById('deleteEntryBtn').style.display = 'block';
        }
    } else {
        form.reset();
        document.querySelector('input[name="dayType"][value="work"]').checked = true;
        document.getElementById('deleteEntryBtn').style.display = 'none';
        document.getElementById('splitShiftInputs').style.display = 'none';
    }

    toggleTimeInputs();
    modal.style.display = 'flex';
    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('timeModal');
    modal.classList.remove('show');
    modal.style.display = 'none';
    document.getElementById('timeForm').reset();
    document.getElementById('deleteEntryBtn').style.display = 'none';
    
    // Ripristina il tipo default a "work"
    document.querySelector('input[name="dayType"][value="work"]').checked = true;
    toggleTimeInputs();
}

// Elimina entry (solo admin)
function deleteTimeEntry() {
    if (currentUser.role !== 'admin') {
        alert('Solo l\'admin può eliminare i giorni.');
        return;
    }

    const dateStr = document.getElementById('selectedDate').value;
    const viewingUser = selectedUser;

    if (!confirm(`Sei sicuro di voler eliminare completamente questo giorno?`)) {
        return;
    }

    // Rimuovi da DB
    if (DB.timeEntries[viewingUser] && DB.timeEntries[viewingUser][dateStr]) {
        delete DB.timeEntries[viewingUser][dateStr];
        
        // Salva su Firebase
        saveDataToStorage().then(() => {
            closeModal();
            
            // Aggiorna vista corrente
            if (currentView === 'calendar') {
                renderCalendar();
                updateMonthlySummary();
            } else {
                renderEmployeeTable();
            }

            alert('Giorno eliminato con successo');
        }).catch((error) => {
            console.error('Errore eliminazione:', error);
            alert('Errore durante l\'eliminazione. Riprova.');
        });
    } else {
        closeModal();
        alert('Nessun dato da eliminare');
    }
}

// Gestione form inserimento ore
function initTimeForm() {
    const form = document.getElementById('timeForm');
    const dayTypeRadios = document.querySelectorAll('input[name="dayType"]');
    const deleteBtn = document.getElementById('deleteEntryBtn');

    dayTypeRadios.forEach(radio => {
        radio.addEventListener('change', toggleTimeInputs);
    });

    // Select ora/minuti: aggiornano il campo nascosto HH:MM e ricalcolano le ore
    ['startTime', 'endTime', 'startTime2', 'endTime2'].forEach(prefix => {
        document.getElementById(`${prefix}Hour`).addEventListener('change', () => syncTimeSelect(prefix));
        document.getElementById(`${prefix}Minute`).addEventListener('change', () => syncTimeSelect(prefix));
    });

    document.getElementById('splitShiftToggle').addEventListener('change', toggleSplitShiftInputs);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveTimeEntry();
    });

    deleteBtn.addEventListener('click', deleteTimeEntry);
}

function toggleTimeInputs() {
    const dayType = document.querySelector('input[name="dayType"]:checked').value;
    const timeInputs = document.getElementById('timeInputs');

    if (dayType === 'work') {
        timeInputs.style.display = 'flex';
    } else {
        timeInputs.style.display = 'none';
    }
}

// Mostra/nasconde i campi del secondo turno (spezzato) e azzera quelli nascosti
function toggleSplitShiftInputs() {
    const isSplit = document.getElementById('splitShiftToggle').checked;
    document.getElementById('splitShiftInputs').style.display = isSplit ? 'flex' : 'none';

    if (!isSplit) {
        setTimeSelectValue('startTime2', '');
        setTimeSelectValue('endTime2', '');
    }

    updateCalculatedHours();
}

// Combina i select ora/minuti (es. 'startTime') nel campo nascosto HH:MM e ricalcola le ore
function syncTimeSelect(prefix) {
    const hour = document.getElementById(`${prefix}Hour`).value;
    const minute = document.getElementById(`${prefix}Minute`).value;
    document.getElementById(prefix).value = (hour && minute) ? `${hour}:${minute}` : '';
    updateCalculatedHours();
}

// Imposta i select ora/minuti a partire da un valore HH:MM salvato
function setTimeSelectValue(prefix, value) {
    const [hour, minute] = (value || '').split(':');
    document.getElementById(`${prefix}Hour`).value = hour || '';
    document.getElementById(`${prefix}Minute`).value = minute || '';
    document.getElementById(prefix).value = value || '';
}

function updateCalculatedHours() {
    const startTime = document.getElementById('startTime').value;
    const endTime = document.getElementById('endTime').value;

    let hours = 0;
    if (startTime && endTime) {
        hours += hoursBetween(startTime, endTime);
    }

    if (document.getElementById('splitShiftToggle').checked) {
        const startTime2 = document.getElementById('startTime2').value;
        const endTime2 = document.getElementById('endTime2').value;
        if (startTime2 && endTime2) {
            hours += hoursBetween(startTime2, endTime2);
        }
    }

    document.getElementById('calculatedHours').textContent = hours.toFixed(2);
}

function parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours + minutes / 60;
}

// Calcola le ore tra due orari HH:MM, gestendo i turni notturni (fine prima dell'inizio)
function hoursBetween(startTime, endTime) {
    const start = parseTime(startTime);
    const end = parseTime(endTime);
    let hours = end - start;
    if (hours < 0) hours += 24;
    return hours;
}

// Restituisce i turni di un giorno 'work' come array di { start, end } (uno o due se spezzato)
function getShiftSegments(entry) {
    const segments = [{ start: entry.startTime, end: entry.endTime }];
    if (entry.startTime2 && entry.endTime2) {
        segments.push({ start: entry.startTime2, end: entry.endTime2 });
    }
    return segments;
}

function saveTimeEntry() {
    const dateStr = document.getElementById('selectedDate').value;
    const dayType = document.querySelector('input[name="dayType"]:checked').value;
    const viewingUser = currentUser.role === 'admin' ? selectedUser : currentUser.username;
    
    // Controllo sicurezza: dipendenti possono modificare solo le proprie ore
    if (currentUser.role !== 'admin' && viewingUser !== currentUser.username) {
        alert('Non hai i permessi per modificare le ore di altri dipendenti.');
        closeModal();
        return;
    }

    if (!DB.timeEntries[viewingUser]) {
        DB.timeEntries[viewingUser] = {};
    }

    const entry = { type: dayType };

    if (dayType === 'work') {
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;

        if (!startTime || !endTime) {
            alert('Inserisci orario di inizio e fine');
            return;
        }

        entry.startTime = startTime;
        entry.endTime = endTime;
        entry.hours = hoursBetween(startTime, endTime);

        if (document.getElementById('splitShiftToggle').checked) {
            const startTime2 = document.getElementById('startTime2').value;
            const endTime2 = document.getElementById('endTime2').value;

            if (!startTime2 || !endTime2) {
                alert('Inserisci orario di inizio e fine del secondo turno, oppure disattiva "Turno spezzato"');
                return;
            }

            entry.startTime2 = startTime2;
            entry.endTime2 = endTime2;
            entry.hours += hoursBetween(startTime2, endTime2);
        }
    } else {
        entry.hours = 0;
    }

    DB.timeEntries[viewingUser][dateStr] = entry;

    // Salva e poi aggiorna l'interfaccia
    saveDataToStorage().then(() => {
        closeModal();

        // Aggiorna vista in base alla modalità corrente
        if (currentView === 'calendar') {
            renderCalendar();
            updateMonthlySummary();
        } else {
            renderEmployeeTable();
        }
    });
}

// Aggiorna riepilogo mensile
function updateMonthlySummary() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const viewingUser = currentUser.role === 'admin' ? selectedUser : currentUser.username;
    const userEntries = DB.timeEntries[viewingUser] || {};

    let totalHours = 0;
    let workDays = 0;
    let holidayDays = 0;
    let rolDays = 0;
    let malattiaDays = 0;

    Object.keys(userEntries).forEach(dateStr => {
        const entryDate = new Date(dateStr + 'T12:00:00');
        if (entryDate.getFullYear() === year && entryDate.getMonth() === month) {
            const entry = userEntries[dateStr];
            
            if (entry.type === 'work') {
                totalHours += entry.hours;
                workDays++;
            } else if (entry.type === 'ferie') {
                holidayDays++;
            } else if (entry.type === 'rol') {
                rolDays++;
            } else if (entry.type === 'malattia') {
                malattiaDays++;
            }
        }
    });

    document.getElementById('totalHours').textContent = totalHours.toFixed(2);
    document.getElementById('workDays').textContent = workDays;
    document.getElementById('holidayDays').textContent = holidayDays;
    document.getElementById('rolDays').textContent = rolDays;
    document.getElementById('malattiaDays').textContent = malattiaDays;
}

// Render tabella dipendenti (solo admin)
function renderEmployeeTable() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Aggiorna titolo mese
    updateMonthDisplay();
    
    // Ottieni tutti gli utenti (admin + dipendenti), filtrati per sede se selezionato
    // Un admin con sede limitata (adminScope) vede sempre e solo la propria sede
    const effectiveLocation = currentUser.adminScope || currentTableLocation;
    const employees = Object.values(DB.users)
        .filter(user => effectiveLocation === 'all' || user.location === effectiveLocation)
        .sort((a, b) => {
            // Admin per primo
            if (a.role === 'admin') return -1;
            if (b.role === 'admin') return 1;
            return a.name.localeCompare(b.name);
        });

    // Numero di giorni nel mese
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Crea header con nomi dipendenti
    const thead = document.getElementById('tableHeader');
    thead.innerHTML = '<th class="sticky-col day-col">#</th>';
    employees.forEach(employee => {
        const th = document.createElement('th');
        th.className = 'employee-col';
        
        // Ottieni iniziali Nome.Cognome
        const nameParts = employee.name.split(' ');
        const initials = nameParts.map(part => part.charAt(0).toUpperCase()).join('.');
        
        th.textContent = initials;
        th.title = employee.name + (employee.role === 'admin' ? ' (Admin)' : ''); // Tooltip con nome completo
        
        thead.appendChild(th);
    });
    
    // Crea righe per ogni giorno
    const tbody = document.getElementById('employeeTableBody');
    tbody.innerHTML = '';
    
    for (let day = 1; day <= daysInMonth; day++) {
        const row = document.createElement('tr');
        
        // Colonna giorno
        const dayCell = document.createElement('td');
        dayCell.className = 'sticky-col day-col';
        dayCell.textContent = day;
        row.appendChild(dayCell);
        
        // Celle per ogni dipendente
        employees.forEach(employee => {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const userEntries = DB.timeEntries[employee.username] || {};
            const entry = userEntries[dateStr];
            
            const cell = document.createElement('td');
            cell.className = 'data-cell';
            cell.dataset.username = employee.username;
            cell.dataset.date = dateStr;
            
            if (entry) {
                if (entry.type === 'work') {
                    cell.classList.add('work-cell');

                    // Formato compatto su mobile
                    const isMobile = window.innerWidth <= 480;
                    const timeDisplay = getShiftSegments(entry)
                        .map(s => isMobile ? `${s.start.substring(0,5)}-${s.end.substring(0,5)}` : `${s.start}-${s.end}`)
                        .join(isMobile ? ' / ' : '<br>');

                    cell.innerHTML = `
                        <div class="cell-content">
                            <div class="cell-time">${timeDisplay}</div>
                            <div class="cell-hours">${entry.hours.toFixed(1)}h</div>
                        </div>
                    `;
                } else if (entry.type === 'off') {
                    cell.classList.add('off-cell');
                    cell.innerHTML = '<div class="cell-content"><div class="cell-label">OFF</div></div>';
                } else if (entry.type === 'ferie') {
                    cell.classList.add('holiday-cell');
                    cell.innerHTML = '<div class="cell-content"><div class="cell-label">FERIE</div></div>';
                } else if (entry.type === 'rol') {
                    cell.classList.add('rol-cell');
                    cell.innerHTML = '<div class="cell-content"><div class="cell-label">ROL</div></div>';
                } else if (entry.type === 'malattia') {
                    cell.classList.add('malattia-cell');
                    cell.innerHTML = '<div class="cell-content"><div class="cell-label">MALATTIA</div></div>';
                }
            } else {
                cell.innerHTML = '<div class="cell-content"></div>';
            }
            
            // Click per modificare
            cell.addEventListener('click', () => {
                // Solo l'admin può cliccare sulle celle della tabella
                if (currentUser.role === 'admin') {
                    selectedUser = employee.username;
                    openTimeModal(dateStr, entry);
                }
            });
            
            row.appendChild(cell);
        });
        
        tbody.appendChild(row);
    }
    
    // Riga totali
    const totalsRow = document.getElementById('tableTotals');
    totalsRow.innerHTML = '<td class="sticky-col day-col"><strong class="vertical-text">TOT</strong></td>';
    
    employees.forEach(employee => {
        const userEntries = DB.timeEntries[employee.username] || {};
        let totalHours = 0;
        let ferieDays = 0;
        let rolDays = 0;
        let malattiaDays = 0;
        
        Object.keys(userEntries).forEach(dateStr => {
            const entryDate = new Date(dateStr + 'T12:00:00');
            if (entryDate.getFullYear() === year && entryDate.getMonth() === month) {
                const entry = userEntries[dateStr];
                if (entry.type === 'work') {
                    totalHours += entry.hours;
                } else if (entry.type === 'ferie') {
                    ferieDays++;
                } else if (entry.type === 'rol') {
                    rolDays++;
                } else if (entry.type === 'malattia') {
                    malattiaDays++;
                }
            }
        });
        
        const totalCell = document.createElement('td');
        totalCell.className = 'total-cell';
        totalCell.innerHTML = `
            <div class="total-details">
                <div class="total-hours"><strong>${totalHours.toFixed(1)}h</strong></div>
                <div class="total-info">F: ${ferieDays} | R: ${rolDays} | M: ${malattiaDays}</div>
            </div>
        `;
        totalsRow.appendChild(totalCell);
    });
}

// Registra Service Worker per PWA (path relativo per supportare GitHub Pages project pages)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then((registration) => {
                console.log('✅ Service Worker registrato:', registration.scope);
            })
            .catch((error) => {
                console.log('❌ Errore registrazione Service Worker:', error);
            });
    });
}

// Export Excel
function exportToExcel() {
    const month = currentDate.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
    const isAdmin = currentUser.role === 'admin';
    
    if (isAdmin && currentView === 'table') {
        // Export tabella completa di tutti i dipendenti
        exportTableViewToExcel(month);
    } else {
        // Export calendario singolo utente
        exportCalendarToExcel(selectedUser, month);
    }
}

async function exportTableViewToExcel(month) {
    // Include admin + employees, filtrati per sede se selezionato nella vista tabella
    // Un admin con sede limitata (adminScope) esporta sempre e solo la propria sede
    const effectiveLocation = currentUser.adminScope || currentTableLocation;
    const allUsers = Object.keys(DB.users)
        .filter(username => effectiveLocation === 'all' || DB.users[username].location === effectiveLocation);
    const year = currentDate.getFullYear();
    const monthIndex = currentDate.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    
    // Crea workbook con ExcelJS
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Resoconto');
    
    // Header row
    const headerRow = ['Giorno'];
    allUsers.forEach(username => {
        headerRow.push(DB.users[username].name);
    });
    const header = worksheet.addRow(headerRow);
    
    // Stile header - grigio
    header.eachCell((cell) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };
        cell.font = { bold: true };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    // Righe giorni
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const date = new Date(year, monthIndex, day);
        const dayName = date.toLocaleDateString('it-IT', { weekday: 'short' });
        
        const rowData = [`${dayName} ${day}`];
        
        allUsers.forEach(username => {
            const entry = DB.timeEntries[username]?.[dateStr];
            
            if (entry) {
                if (entry.type === 'work' && entry.hours) {
                    const orari = getShiftSegments(entry).map(s => `${s.start}-${s.end}`).join(', ');
                    rowData.push(`${entry.hours.toFixed(1)}h (${orari})`);
                } else if (entry.type === 'ferie') {
                    rowData.push('FERIE');
                } else if (entry.type === 'rol') {
                    rowData.push('ROL');
                } else if (entry.type === 'malattia') {
                    rowData.push('MALATTIA');
                } else if (entry.type === 'off') {
                    rowData.push('OFF');
                }
            } else {
                rowData.push('');
            }
        });
        
        const row = worksheet.addRow(rowData);
        
        // Stile prima colonna (giorni) - grigio
        row.getCell(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };
        row.getCell(1).font = { bold: true };
        row.getCell(1).alignment = { horizontal: 'center' };
        row.getCell(1).border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
        
        // Stile celle dati
        for (let col = 2; col <= allUsers.length + 1; col++) {
            const cell = row.getCell(col);
            const value = cell.value?.toString().toUpperCase() || '';
            
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
            
            if (value === 'FERIE') {
                // Giallo
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFFFF00' }
                };
                cell.font = { bold: true };
            } else if (value === 'ROL') {
                // Verde chiaro
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF90EE90' }
                };
                cell.font = { bold: true };
            } else if (value === 'OFF') {
                // Rosso
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFF6B6B' }
                };
                cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
            } else if (value === 'MALATTIA') {
                // Rosa/Arancione chiaro
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFFB3BA' }
                };
                cell.font = { bold: true };
            }
        }
    }
    
    // Riga vuota
    worksheet.addRow([]);
    
    // Riga TOTALE ORE
    const totalData = ['TOT ORE'];
    allUsers.forEach(username => {
        let totalHours = 0;
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const entry = DB.timeEntries[username]?.[dateStr];
            if (entry && entry.type === 'work' && entry.hours) {
                totalHours += entry.hours;
            }
        }
        totalData.push(totalHours.toFixed(1));
    });
    const totalRow = worksheet.addRow(totalData);
    totalRow.eachCell((cell, colNum) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: colNum === 1 ? 'FF808080' : 'FFD3D3D3' }
        };
        cell.font = { bold: true, color: { argb: colNum === 1 ? 'FFFFFFFF' : 'FF000000' } };
        cell.alignment = { horizontal: 'center' };
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    // Riga FERIE
    const ferieData = ['FERIE'];
    allUsers.forEach(username => {
        let ferieDays = 0;
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const entry = DB.timeEntries[username]?.[dateStr];
            if (entry && entry.type === 'ferie') ferieDays++;
        }
        ferieData.push(ferieDays);
    });
    const ferieRow = worksheet.addRow(ferieData);
    ferieRow.eachCell((cell, colNum) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: colNum === 1 ? 'FF808080' : 'FFD3D3D3' }
        };
        cell.font = { bold: true, color: { argb: colNum === 1 ? 'FFFFFFFF' : 'FF000000' } };
        cell.alignment = { horizontal: 'center' };
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    // Riga ROL
    const rolData = ['ROL'];
    allUsers.forEach(username => {
        let rolDays = 0;
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const entry = DB.timeEntries[username]?.[dateStr];
            if (entry && entry.type === 'rol') rolDays++;
        }
        rolData.push(rolDays);
    });
    const rolRow = worksheet.addRow(rolData);
    rolRow.eachCell((cell, colNum) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: colNum === 1 ? 'FF808080' : 'FFD3D3D3' }
        };
        cell.font = { bold: true, color: { argb: colNum === 1 ? 'FFFFFFFF' : 'FF000000' } };
        cell.alignment = { horizontal: 'center' };
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    // Riga MALATTIA
    const malattiaData = ['MALATTIA'];
    allUsers.forEach(username => {
        let malattiaDays = 0;
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const entry = DB.timeEntries[username]?.[dateStr];
            if (entry && entry.type === 'malattia') malattiaDays++;
        }
        malattiaData.push(malattiaDays);
    });
    const malattiaRow = worksheet.addRow(malattiaData);
    malattiaRow.eachCell((cell, colNum) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: colNum === 1 ? 'FF808080' : 'FFD3D3D3' }
        };
        cell.font = { bold: true, color: { argb: colNum === 1 ? 'FFFFFFFF' : 'FF000000' } };
        cell.alignment = { horizontal: 'center' };
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    // Larghezza colonne
    worksheet.getColumn(1).width = 12;
    for (let col = 2; col <= allUsers.length + 1; col++) {
        worksheet.getColumn(col).width = 22;
    }
    
    // Download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Resoconto_${month.replace(' ', '_')}.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
}

async function exportCalendarToExcel(username, month) {
    const user = DB.users[username];
    const year = currentDate.getFullYear();
    const monthIndex = currentDate.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    
    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(user.name.split(' ')[0]);
    
    // Column widths
    worksheet.columns = [
        { width: 15 },
        { width: 15 },
        { width: 15 },
        { width: 10 }
    ];
    
    // Title row
    const titleRow = worksheet.addRow([`Resoconto Ore - ${user.name}`, '', '', '']);
    titleRow.font = { bold: true, size: 14 };
    titleRow.alignment = { horizontal: 'left' };
    
    // Month row
    const monthRow = worksheet.addRow([`Mese: ${month}`, '', '', '']);
    monthRow.font = { bold: true };
    
    // Empty row
    worksheet.addRow([]);
    
    // Header row
    const headerRow = worksheet.addRow(['Data', 'Tipo', 'Orario', 'Ore']);
    headerRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }
        };
        cell.font = { bold: true };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    let totalHours = 0;
    let ferieDays = 0;
    let rolDays = 0;
    
    // Data rows
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const entry = DB.timeEntries[username]?.[dateStr];
        const date = new Date(year, monthIndex, day);
        const dayName = date.toLocaleDateString('it-IT', { weekday: 'short' });
        const dateFormatted = `${dayName} ${day}`;
        
        if (entry) {
            let row;
            if (entry.type === 'work' && entry.hours) {
                const orario = getShiftSegments(entry).map(s => `${s.start} - ${s.end}`).join(' / ');
                row = worksheet.addRow([dateFormatted, 'Lavoro', orario, entry.hours.toFixed(1)]);
                totalHours += entry.hours;
                row.alignment = { horizontal: 'center', vertical: 'middle' };
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            } else if (entry.type === 'ferie') {
                row = worksheet.addRow([dateFormatted, 'FERIE', '-', '-']);
                ferieDays++;
                row.getCell(2).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFFFF00' }
                };
                row.getCell(2).font = { bold: true };
                row.alignment = { horizontal: 'center', vertical: 'middle' };
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            } else if (entry.type === 'rol') {
                row = worksheet.addRow([dateFormatted, 'ROL', '-', '-']);
                rolDays++;
                row.getCell(2).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF90EE90' }
                };
                row.getCell(2).font = { bold: true };
                row.alignment = { horizontal: 'center', vertical: 'middle' };
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            } else if (entry.type === 'malattia') {
                row = worksheet.addRow([dateFormatted, 'MALATTIA', '-', '-']);
                row.getCell(2).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFFB3BA' }
                };
                row.getCell(2).font = { bold: true };
                row.alignment = { horizontal: 'center', vertical: 'middle' };
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            } else if (entry.type === 'off') {
                row = worksheet.addRow([dateFormatted, 'OFF', '-', '-']);
                row.getCell(2).fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFF6B6B' }
                };
                row.getCell(2).font = { bold: true, color: { argb: 'FFFFFFFF' } };
                row.alignment = { horizontal: 'center', vertical: 'middle' };
                row.eachCell((cell) => {
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            }
        }
    }
    
    // Empty row
    worksheet.addRow([]);
    
    // Total rows
    const totalRow = worksheet.addRow(['TOTALE ORE', '', '', totalHours.toFixed(1)]);
    totalRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF808080' }
    };
    totalRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    totalRow.getCell(4).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
    };
    totalRow.getCell(4).font = { bold: true };
    totalRow.alignment = { horizontal: 'center', vertical: 'middle' };
    totalRow.eachCell((cell) => {
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    const ferieRow = worksheet.addRow(['Giorni Ferie', '', '', ferieDays]);
    ferieRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF808080' }
    };
    ferieRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ferieRow.getCell(4).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFFF00' }
    };
    ferieRow.getCell(4).font = { bold: true };
    ferieRow.alignment = { horizontal: 'center', vertical: 'middle' };
    ferieRow.eachCell((cell) => {
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    
    const rolRow = worksheet.addRow(['Giorni ROL', '', '', rolDays]);
    rolRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF808080' }
    };
    rolRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    rolRow.getCell(4).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF90EE90' }
    };
    rolRow.getCell(4).font = { bold: true };
    rolRow.alignment = { horizontal: 'center', vertical: 'middle' };
    rolRow.eachCell((cell) => {
        cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        };
    });
    rolRow.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF808080' }
    };
    rolRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    rolRow.getCell(4).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF90EE90' }
    };
    rolRow.getCell(4).font = { bold: true };
    rolRow.alignment = { horizontal: 'center', vertical: 'middle' };
    
    // Generate Excel file
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ore_${user.name.replace(' ', '_')}_${month.replace(' ', '_')}.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// Italian Holidays Calculator
function calculateEaster(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
}

function getItalianHolidays(year) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const easter = calculateEaster(year);
    const easterMonday = new Date(easter);
    easterMonday.setDate(easter.getDate() + 1);

    const allHolidays = [
        { date: new Date(year, 0, 1), name: 'Capodanno', type: 'nazionale' },
        { date: new Date(year, 0, 6), name: 'Epifania', type: 'nazionale' },
        { date: easter, name: 'Pasqua', type: 'nazionale' },
        { date: easterMonday, name: 'Lunedì dell\'Angelo (Pasquetta)', type: 'nazionale' },
        { date: new Date(year, 3, 25), name: 'Festa della Liberazione', type: 'nazionale' },
        { date: new Date(year, 4, 1), name: 'Festa dei Lavoratori', type: 'nazionale' },
        { date: new Date(year, 5, 2), name: 'Festa della Repubblica', type: 'nazionale' },
        { date: new Date(year, 7, 15), name: 'Assunzione di Maria (Ferragosto)', type: 'nazionale' },
        { date: new Date(year, 10, 1), name: 'Ognissanti', type: 'nazionale' },
        { date: new Date(year, 11, 8), name: 'Immacolata Concezione', type: 'nazionale' },
        { date: new Date(year, 11, 25), name: 'Natale', type: 'nazionale' },
        { date: new Date(year, 11, 26), name: 'Santo Stefano', type: 'nazionale' }
    ];
    
    // Filtra solo festività future o di oggi
    return allHolidays
        .filter(holiday => holiday.date >= today)
        .sort((a, b) => a.date - b.date);
}

function renderHolidaysList(year) {
    const holidays = getItalianHolidays(year);
    const container = document.getElementById('holidaysList');
    
    const monthNames = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
                        'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
    const dayNames = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
    
    let html = '<div style="display: flex; flex-direction: column; gap: 10px;">';
    
    holidays.forEach(holiday => {
        const dayName = dayNames[holiday.date.getDay()];
        const day = holiday.date.getDate();
        const month = monthNames[holiday.date.getMonth()];
        
        html += `
            <div style="padding: 15px; background: var(--bg-secondary); border-radius: 8px; border-left: 4px solid #e74c3c;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <div style="font-weight: 600; font-size: 16px; margin-bottom: 4px; color: var(--text-primary);">${holiday.name}</div>
                        <div style="color: var(--text-secondary); font-size: 14px;">${dayName}, ${day} ${month} ${year}</div>
                    </div>
                    <div style="background: #e74c3c; color: white; padding: 6px 12px; border-radius: 6px; font-weight: 500; font-size: 14px;">
                        ${day} ${month.substring(0, 3)}
                    </div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

// Dark Mode Toggle
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    updateDarkModeIcon(isDark);
}

function updateDarkModeIcon(isDark) {
    const icon = document.getElementById('darkModeIcon');
    if (isDark) {
        // Moon icon (stroke)
        icon.innerHTML = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
    } else {
        // Sun icon
        icon.innerHTML = '<circle cx="12" cy="12" r="5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
    }
}

// Notifications System
async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        alert('Questo browser non supporta le notifiche desktop');
        return;
    }

    if (!('serviceWorker' in navigator)) {
        alert('Questo browser non supporta i Service Workers');
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
            // Registra service worker se non già registrato
            const registration = await navigator.serviceWorker.ready;
            
            // Salva preferenza utente
            localStorage.setItem('notificationsEnabled', 'true');
            localStorage.setItem('notificationUser', currentUser.username);
            
            // Mostra notifica di conferma
            showLocalNotification('Notifiche Attivate', 'Riceverai promemoria per inserire le ore lavorative');
            
            // Programma notifiche giornaliere
            scheduleDailyNotifications();
            
            alert('Notifiche attivate con successo!');
        } else {
            alert('Permesso notifiche negato');
        }
    } catch (error) {
        console.error('Errore richiesta permessi:', error);
        alert('Errore nell\'attivazione delle notifiche');
    }
}

function showLocalNotification(title, body) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: '/ore_dipendenti/icon-192.png',
            badge: '/ore_dipendenti/badge-72.png',
            tag: 'ore-app'
        });
    }
}

function scheduleDailyNotifications() {
    // Controlla se è l'ora di inviare la notifica (es: ogni giorno alle 18:00)
    const checkNotification = () => {
        const now = new Date();
        const hour = now.getHours();
        const minute = now.getMinutes();
        
        // Notifica alle 18:00 se non sono state inserite ore oggi
        if (hour === 18 && minute === 0) {
            const today = new Date();
            const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            const username = localStorage.getItem('notificationUser');
            
            if (username && DB.timeEntries[username]) {
                const entry = DB.timeEntries[username][dateStr];
                
                // Se non ci sono entry per oggi, invia notifica
                if (!entry) {
                    showLocalNotification(
                        'Promemoria Ore',
                        'Non dimenticare di inserire le ore di oggi!'
                    );
                }
            }
        }
    };
    
    // Controlla ogni minuto
    setInterval(checkNotification, 60000);
    
    // Controlla subito
    checkNotification();
}

// Inizializza notifiche se abilitate (per futura app nativa)
function initNotifications() {
    const notificationsEnabled = localStorage.getItem('notificationsEnabled');
    
    // Per app native, le notifiche saranno gestite dal sistema operativo
    // Questo codice rimane per compatibilità con versione web/PWA
    if (notificationsEnabled === 'true' && Notification.permission === 'granted') {
        scheduleDailyNotifications();
    }
}

// Controlla timbrature mancanti
function checkMissingTimeEntries() {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    // Salta weekend
    if (yesterday.getDay() === 0 || yesterday.getDay() === 6) return;
    
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    
    if (currentUser && DB.timeEntries[currentUser.username]) {
        const entry = DB.timeEntries[currentUser.username][yesterdayStr];
        
        if (!entry) {
            showLocalNotification(
                '⚠️ Timbratura Mancante',
                `Non hai inserito le ore per ${formatDate(yesterdayStr)}. Ricordati di aggiungerle!`
            );
        }
    }
}

// Programma controlli automatici
function scheduleLeaveChecks() {
    // Controlla timbrature mancanti ogni giorno alle 20:00
    setInterval(() => {
        const now = new Date();
        if (now.getHours() === 20 && now.getMinutes() === 0) {
            checkMissingTimeEntries();
        }
    }, 60000);
}

// Formatta data per visualizzazione
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
    return date.toLocaleDateString('it-IT', options);
}

// ==================== SISTEMA CENTRO NOTIFICHE ====================

let currentNotificationFilter = 'all';

// Inizializza centro notifiche
function initNotificationCenter() {
    const notificationCenterBtn = document.getElementById('notificationCenterBtn');
    const closeNotificationCenter = document.getElementById('closeNotificationCenter');
    const markAllReadBtn = document.getElementById('markAllReadBtn');
    const clearAllNotificationsBtn = document.getElementById('clearAllNotificationsBtn');
    
    if (notificationCenterBtn) {
        notificationCenterBtn.addEventListener('click', openNotificationCenter);
    }
    
    if (closeNotificationCenter) {
        closeNotificationCenter.addEventListener('click', () => {
            document.getElementById('notificationCenterModal').style.display = 'none';
        });
    }
    
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', markAllNotificationsRead);
    }
    
    if (clearAllNotificationsBtn) {
        clearAllNotificationsBtn.addEventListener('click', clearAllNotifications);
    }
    
    // Filtri notifiche
    document.getElementById('filterAllNotifications')?.addEventListener('click', () => filterNotifications('all'));
    document.getElementById('filterTimeNotifications')?.addEventListener('click', () => filterNotifications('time'));
    document.getElementById('filterSystemNotifications')?.addEventListener('click', () => filterNotifications('system'));
    
    // Carica notifiche da Firebase
    loadNotificationsFromFirebase();
    
    // Aggiorna badge
    updateNotificationBadge();
}

// Carica notifiche da Firebase
function loadNotificationsFromFirebase() {
    if (typeof dbRef !== 'undefined' && dbRef.notifications) {
        dbRef.notifications.on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) {
                DB.notifications = data;
                updateNotificationBadge();
                
                // Se il centro è aperto, aggiorna
                if (document.getElementById('notificationCenterModal').style.display === 'flex') {
                    renderNotifications();
                }
            } else {
                DB.notifications = {};
            }
        });
    }
}

// Crea nuova notifica
async function createNotification(userId, type, title, message, data = {}) {
    const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const notification = {
        userId,
        type, // 'leave', 'time', 'system'
        title,
        message,
        timestamp: new Date().toISOString(),
        read: false,
        data
    };
    
    if (!DB.notifications) {
        DB.notifications = {};
    }
    
    DB.notifications[notificationId] = notification;
    
    // Salva su Firebase
    if (typeof dbRef !== 'undefined') {
        await dbRef.notifications.child(notificationId).set(notification);
    }
    
    // Aggiorna badge
    updateNotificationBadge();
    
    // Invia notifica push se disponibile
    if (Notification.permission === 'granted' && userId === currentUser?.username) {
        showLocalNotification(title, message);
    }
}

// Apri centro notifiche
function openNotificationCenter() {
    const modal = document.getElementById('notificationCenterModal');
    modal.style.display = 'flex';
    currentNotificationFilter = 'all';
    renderNotifications();
}

// Renderizza notifiche
function renderNotifications() {
    if (!currentUser) return;
    
    const container = document.getElementById('notificationsList');
    const emptyState = document.getElementById('emptyNotifications');
    
    // Filtra notifiche per utente corrente
    const userNotifications = Object.keys(DB.notifications || {})
        .map(id => ({ id, ...DB.notifications[id] }))
        .filter(notif => notif.userId === currentUser.username)
        .filter(notif => {
            if (currentNotificationFilter === 'all') return true;
            return notif.type === currentNotificationFilter;
        })
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (userNotifications.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    container.style.display = 'flex';
    emptyState.style.display = 'none';
    
    let html = '';
    
    userNotifications.forEach(notif => {
        const typeIcon = notif.type === 'leave' ? '🏖️' : notif.type === 'time' ? '⏰' : '⚙️';
        const typeColor = notif.type === 'leave' ? '#FF9800' : notif.type === 'time' ? '#2196F3' : '#9C27B0';
        const readClass = notif.read ? 'read' : 'unread';
        const readBadge = notif.read ? '' : '<span style="width: 8px; height: 8px; background: #2196F3; border-radius: 50%; display: inline-block;"></span>';
        
        const time = formatNotificationTime(notif.timestamp);
        
        html += `
            <div class="notification-card ${readClass}" style="padding: 15px; background: ${notif.read ? '#f8fafc' : 'white'}; border-radius: 8px; border-left: 4px solid ${typeColor}; cursor: pointer; transition: all 0.2s ease;" 
                 onclick="markNotificationRead('${notif.id}')">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 20px;">${typeIcon}</span>
                        <strong style="color: var(--text-primary);">${notif.title}</strong>
                        ${readBadge}
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 12px; color: #999;">${time}</span>
                        <button onclick="event.stopPropagation(); deleteNotification('${notif.id}')" style="background: none; border: none; color: #999; cursor: pointer; padding: 4px;" title="Elimina">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <p style="margin: 0; font-size: 14px; color: #666; line-height: 1.5;">${notif.message}</p>
            </div>
        `;
    });
    
    container.innerHTML = html;
    
    // Aggiorna stato filtri
    document.querySelectorAll('[id^="filter"]').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`filter${currentNotificationFilter.charAt(0).toUpperCase() + currentNotificationFilter.slice(1)}Notifications`)?.classList.add('active');
}

// Filtra notifiche
function filterNotifications(type) {
    currentNotificationFilter = type;
    renderNotifications();
}

// Segna notifica come letta
async function markNotificationRead(notificationId) {
    if (!DB.notifications[notificationId]) return;
    
    DB.notifications[notificationId].read = true;
    
    // Salva su Firebase
    if (typeof dbRef !== 'undefined') {
        await dbRef.notifications.child(notificationId).child('read').set(true);
    }
    
    renderNotifications();
    updateNotificationBadge();
}

// Segna tutte come lette
async function markAllNotificationsRead() {
    if (!currentUser) return;
    
    const userNotifications = Object.keys(DB.notifications || {})
        .filter(id => DB.notifications[id].userId === currentUser.username);
    
    for (const notifId of userNotifications) {
        DB.notifications[notifId].read = true;
        
        if (typeof dbRef !== 'undefined') {
            await dbRef.notifications.child(notifId).child('read').set(true);
        }
    }
    
    renderNotifications();
    updateNotificationBadge();
}

// Cancella notifica
async function deleteNotification(notificationId) {
    if (!DB.notifications[notificationId]) return;
    
    delete DB.notifications[notificationId];
    
    // Cancella da Firebase
    if (typeof dbRef !== 'undefined') {
        await dbRef.notifications.child(notificationId).remove();
    }
    
    renderNotifications();
    updateNotificationBadge();
}

// Cancella tutte le notifiche
async function clearAllNotifications() {
    if (!currentUser) return;
    
    if (!confirm('Sei sicuro di voler cancellare tutte le notifiche?')) return;
    
    const userNotifications = Object.keys(DB.notifications || {})
        .filter(id => DB.notifications[id].userId === currentUser.username);
    
    for (const notifId of userNotifications) {
        delete DB.notifications[notifId];
        
        if (typeof dbRef !== 'undefined') {
            await dbRef.notifications.child(notifId).remove();
        }
    }
    
    renderNotifications();
    updateNotificationBadge();
}

// Aggiorna badge notifiche
function updateNotificationBadge() {
    if (!currentUser) return;
    
    const badge = document.getElementById('notificationBadge');
    if (!badge) return;
    
    const unreadCount = Object.keys(DB.notifications || {})
        .filter(id => DB.notifications[id].userId === currentUser.username && !DB.notifications[id].read)
        .length;
    
    if (unreadCount > 0) {
        badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

// Formatta tempo notifica (es: "5 minuti fa", "2 ore fa", "3 giorni fa")
function formatNotificationTime(timestamp) {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now - time;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Ora';
    if (diffMins < 60) return `${diffMins} min fa`;
    if (diffHours < 24) return `${diffHours}h fa`;
    if (diffDays < 7) return `${diffDays}g fa`;
    
    return time.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

